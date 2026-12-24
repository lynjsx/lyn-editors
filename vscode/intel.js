'use strict';

// Code intelligence for every Lyn language without a compiler: a scanner that tells code, strings, comments and
// markup apart, and an index of the declarations in a project's files. It answers "what is this name?", "what can
// I type here?" and "which tag was never closed?" from the text alone, so it also works while a file doesn't compile.
// No `vscode` import: test/intel_test.mjs runs it in plain Node.

const fs = require('fs');
const path = require('path');
const mojo = require('./mojo');

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param',
  'source', 'track', 'wbr']);

const HTML_TAGS = ['a', 'article', 'aside', 'button', 'code', 'details', 'dialog', 'div', 'em', 'fieldset', 'footer',
  'form', 'h1', 'h2', 'h3', 'h4', 'header', 'hr', 'img', 'input', 'label', 'legend', 'li', 'main', 'nav', 'ol',
  'optgroup', 'option', 'p', 'pre', 'progress', 'section', 'select', 'small', 'span', 'strong', 'summary', 'svg',
  'table', 'tbody', 'td', 'textarea', 'tfoot', 'th', 'thead', 'tr', 'ul', 'video'];

const C_TYPE = String.raw`(?:(?:var|int|long|short|byte|char|bool|boolean|double|float|decimal|string|object|dynamic|(?:[a-z_]\w*\.)*[A-Z][\w.]*)(?:<[^;=(){}]*>)?(?:\[\]|\?)*)`;
const C_MODS = String.raw`(?:(?:public|private|protected|internal|static|final|synchronized|abstract|sealed|override|virtual|async|readonly|partial|default|const|volatile|new)\s+)`;

/**
 * Per language: file extensions, comment syntax, how a body ends ('brace' or 'indent'), and the declarations.
 * `functions`: groups `name` and, when present, `params`, `type`, `owner`. The match ends at or before the body.
 * `vars`: groups `names` (one or more, comma separated) and maybe `type`; `first`: only the first one in a function
 * declares the name (languages without a declaration keyword). `inner`: parameters of lambdas and blocks.
 * `find`: a function that finds the matches where a regular expression would take too long.
 */
const SPECS = {
  lyn: {
    exts: ['.lyn', '.lphp', '.php'], line: ['//', '#'], block: ['/*', '*/'], body: 'brace', sigil: true, params: 'php', longStrings: true,
    functions: [/\bfunction\s+&?(?<name>\w+)\s*\(/g],
    classes: [/\b(?:class|interface|trait|enum)\s+(?<name>[A-Z]\w*)/g],
    fields: [/\b(?:public|private|protected)\s+(?:static\s+)?(?:readonly\s+)?(?<type>\??[\w\\|]+\s+)?(?<name>\$\w+)/g, /\bconst\s+(?:\w+\s+)?(?<name>[A-Z_]\w*)\s*=/g],
    vars: [{ re: /(?<names>\$\w+)\s*(?:\?\?)?=(?![=>])/g, first: true }, { re: /\bas\s+(?:\$\w+\s*=>\s*)?(?<names>&?\$\w+)/g },
      { re: /\bas\s+(?<names>\$\w+)\s*=>/g },
      { re: /(?:\blist\s*\(|(?<![\w\])}$>])\[)(?<names>\s*&?\$\w+(?:\s*,\s*&?\$\w+)*\s*)[\])]\s*=(?![=>])/g, first: true },
      { re: /\bglobal\s+(?<names>\$\w+(?:\s*,\s*\$\w+)*)/g },
      { re: /\bpreg_match(?:_all)?\s*\((?:[^,()]|\([^()]*\))*,(?:[^,()]|\([^()]*\))*,\s*(?<names>\$\w+)/g, first: true }],
    inner: [/\b(?:fn|function)\s*\((?<names>[^()]*)\)/g, /(?<=[{(=,]\s*)\((?<names>\$?\w+(?:\s*,\s*\$?\w+)*)\)\s*=>/g, /\bcatch\s*\([\w\\| ]+(?<names>\$\w+)\)/g],
  },
  lyng: {
    exts: ['.lyng', '.lgo', '.go'], line: ['//'], block: ['/*', '*/'], rawQuote: '`', body: 'brace', params: 'go',
    functions: [/^func\s+(?:\(\s*(?:(?<self>\w+)\s+)?\*?\s*(?<owner>\w+)(?:\[[^\]]*\])?\s*\)\s*)?(?<name>\w+)(?:\[(?:[^[\]]|\[[^[\]]*\])*\])?\s*\(/gm],
    classes: [/^type\s+(?<name>\w+)(?:\[(?:[^[\]]|\[[^[\]]*\])*\])?\s+(?=\S)/gm, { find: (code) => goBlocks(code, 'type') }],
    consts: [{ find: (code) => eachName(code, /(?<=^(?:var|const)[ \t]+)[A-Za-z_]\w*(?:[ \t]*,[ \t]*[A-Za-z_]\w*)*/gm) }, { find: (code) => goBlocks(code, 'var|const') }],
    vars: [{ re: /(?<!\w\s*,[ \t]*)(?<names>\b[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*:=/g }, { re: /^[ \t]+var[ \t]+(?<names>[A-Za-z_]\w*(?:[ \t]*,[ \t]*[A-Za-z_]\w*)*)(?:[ \t]+(?<type>[^\s=]+))?/gm },
      { find: goVarBlocks }],
    inner: [/\bfunc\s*\((?<names>[^()]*)\)/g, /\((?<names>\w+(?:\s*,\s*\w+)*)\)\s*=>/g],
  },
  lynr: {
    exts: ['.lynr', '.lrb', '.rb'], line: ['#'], longStrings: true, body: 'indent', params: 'plain', interpolate: '#{',
    functions: [/^[ \t]*def\s+(?:self\.)?(?<name>[A-Za-z_]\w*[?!]?)/gm],
    classes: [/^[ \t]*(?:class|module)\s+(?<name>[A-Z][\w:]*)/gm],
    consts: [/^[ \t]*(?<name>[A-Z][A-Z0-9_]*)\s*=(?!=)/gm],
    vars: [{ re: /(?:^|[;{]|\bthen\b|\bdo\b)[ \t]*(?<names>[a-z_]\w*(?:\s*,\s*[a-z_]\w*)*)\s*(?:\|\|)?=(?![=~>])/gm, first: true }, { re: /\bfor\s+(?<names>[a-z_]\w*)\s+in\b/g }, { re: /\brescue\b[^\n]*=>\s*(?<names>\w+)/g }],
    inner: [/(?:\{|\bdo)\s*\|(?<names>[^|\n]*)\|/g, /->\s*\((?<names>[^()]*)\)/g],
  },
  lynp: {
    exts: ['.lynp', '.lpl', '.pm', '.pl'], line: ['#'], longStrings: true, body: 'brace', sigil: true, params: 'plain',
    functions: [/\bsub\s+(?<name>\w+)/g],
    classes: [/^[ \t]*package\s+(?<name>[\w:]+)/gm],
    vars: [{ re: /\b(?:my|our|state)\s+(?<names>[$@%]\w+|\([^()]*\))/g }],
    inner: [/\bsub\s*\((?<names>[^()]*)\)/g],
  },
  lynpy: {
    exts: ['.lynpy', '.lpy', '.py'], line: ['#'], triple: ['"""', "'''"], body: 'indent', params: 'plain', fstring: true,
    functions: [/^[ \t]*(?:async\s+)?def\s+(?<name>\w+)\s*(?:\[[^\n]*?\]\s*)?\(/gm],
    classes: [/^[ \t]*class\s+(?<name>\w+)/gm],
    consts: [/^(?<name>[A-Za-z_]\w*)\s*(?::[^=\n]+)?=(?!=)/gm, { find: (code) => eachName(code, /^(?:[A-Za-z_]\w*[ \t]*[,=][ \t]*)*[A-Za-z_]\w*[ \t]*(?==(?!=))/gm) }],
    vars: [
      { re: /^[ \t]+(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*(?::\s*(?<type>[^=\n]+?)\s*)?=(?!=)/gm, first: true },
      { re: /\bfor\s+\(?(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)?\s+in\b/g },
      { re: /\b(?:with|except)\b[^\n:]*\bas\s+(?<names>\w+)/g }, { re: /(?<names>\b[A-Za-z_]\w*)\s*:=/g, first: true }],
    inner: [/\blambda\s+(?<names>[\w\s,*=]+?)\s*:/g],
  },
  lynj: {
    exts: ['.lynj', '.ljava', '.java'], line: ['//'], block: ['/*', '*/'], triple: ['"""'], body: 'brace', params: 'typed',
    functions: [new RegExp(String.raw`^[ \t]*${C_MODS}+(?:<[^>()]*>\s*)?(?<type>[\w.]+(?:<[^;=(){}]*>)?(?:\[\])*)\s+(?<name>\w+)\s*\(`, 'gm')],
    classes: [/\b(?:class|interface|enum|record)\s+(?<name>[A-Z]\w*)/g],
    fields: [new RegExp(String.raw`^[ \t]*${C_MODS}+(?<type>[\w.]+(?:<[^;=(){}]*>)?(?:\[\])*)\s+(?<name>\w+)\s*(?=[=;])`, 'gm')],
    vars: [{ re: new RegExp(String.raw`(?:^|[;{(])[ \t]*(?:final\s+)?(?<type>${C_TYPE})\s+(?<names>[A-Za-z_]\w*)\s*(?=[;:,]|=(?!=))`, 'gm'), multi: true }],
    inner: [/(?<names>\b\w+)\s*->/g, /\((?<names>\w+(?:\s*,\s*\w+)*)\)\s*->/g, /\bcatch\s*\(\s*(?:final\s+)?[\w.| ]+\s(?<names>\w+)\)/g],
  },
  lyncs: {
    exts: ['.lyncs', '.lcs', '.cs'], line: ['//'], block: ['/*', '*/'], triple: ['"""'], body: 'brace', params: 'typed', dollar: true,
    functions: [new RegExp(String.raw`^[ \t]*${C_MODS}+(?<type>[\w.]+(?:<[^;=(){}]*>)?(?:\[\]|\?)*)\s+(?<name>\w+)(?:<[^>()]*>)?\s*\(`, 'gm')],
    classes: [/\b(?:class|interface|enum|record|struct)\s+(?<name>[A-Z]\w*)/g],
    fields: [new RegExp(String.raw`^[ \t]*${C_MODS}+(?<type>[\w.]+(?:<[^;=(){}]*>)?(?:\[\]|\?)*)\s+(?<name>\w+)\s*(?=[=;{])`, 'gm')],
    vars: [
      { re: new RegExp(String.raw`(?:^|[;{(])[ \t]*(?:const\s+)?(?<type>${C_TYPE})\s+(?<names>[A-Za-z_]\w*)\s*(?=[;,]|=(?![=>]))`, 'gm'), multi: true },
      { re: /\bvar\s*(?<names>\([^)\n]*\))\s*=(?![=>])/g, style: 'pattern' },
      { re: /\bis\s+(?!not\b|null\b)[A-Za-z_][\w.<>?]*\s+(?<names>[a-z_]\w*)\b/g },
      { re: new RegExp(String.raw`\bforeach\s*\(\s*(?<type>${C_TYPE})\s+(?<names>\w+)\s+in\b`, 'g') },
      { re: new RegExp(String.raw`\bout\s+(?<type>${C_TYPE})\s+(?<names>\w+)`, 'g') }],
    inner: [/(?<names>\b\w+)\s*=>/g, /\((?<names>\w+(?:\s*,\s*\w+)*)\)\s*=>/g, /\bcatch\s*\(\s*[\w.]+\s+(?<names>\w+)\s*\)/g],
  },
  lynl: {
    exts: ['.lynl', '.llua', '.lua'], line: ['--'], block: ['--[[', ']]'], body: 'indent', params: 'plain',
    functions: [/^[ \t]*(?:local\s+)?function\s+(?:(?<owner>\w+)[.:])?(?<name>\w+)\s*\(/gm],
    consts: [/^local\s+(?<name>[A-Za-z_]\w*)\s*=/gm],
    vars: [{ re: /^[ \t]+local\s+(?!function\b)(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)/gm }, { re: /\bfor\s+(?<names>\w+(?:\s*,\s*\w+)*)\s*(?:=|in\b)/g }],
    inner: [/\bfunction\s*\((?<names>[^()]*)\)/g],
  },
  lynz: {
    exts: ['.lynz', '.lzig', '.zig'], line: ['//'], lineString: '\\\\', body: 'brace', params: 'plain',
    functions: [/\bfn\s+(?<name>\w+)\s*\(/g],
    classes: [/\bconst\s+(?<name>[A-Z]\w*)\s*=\s*(?:packed\s+|extern\s+)?(?:struct|enum|union)\b/g],
    consts: [/^(?:pub\s+)?(?:const|var)\s+(?<name>\w+)\s*(?::[^=]+)?=/gm],
    vars: [{ re: /^[ \t]+(?:const|var)\s+(?<names>\w+)(?:\s*:\s*(?<type>[^=\n]+?))?\s*=/gm }],
    inner: [/(?:\)|\bcatch|\belse)\s*\|(?<names>[^|\n]*)\|/g, /\((?<names>\w+(?:\s*,\s*\w+)*)\)\s*=>/g],
  },
  lynrs: {
    exts: ['.lynrs', '.lrs', '.rs'], line: ['//'], block: ['/*', '*/'], charQuote: true, body: 'brace', params: 'plain',
    functions: [{ find: rustFunctions }],
    classes: [/\b(?:pub(?:\([^)]*\))?\s+)?(?:struct|enum|trait|union)\s+(?<name>[A-Za-z_]\w*)/g, /(?:^|\bpub(?:\([^)]*\))?[ \t]+)type\s+(?<name>[A-Za-z_]\w*)/gm],
    consts: [/^[ \t]*(?:pub(?:\([^)]*\))?\s+)?(?:const|static)\s+(?<name>\w+)\s*(?::[^=]+)?=/gm],
    vars: [
      { re: /\blet\s+(?:mut\s+)?(?<names>[A-Za-z_]\w*)(?:\s*:\s*(?<type>[^=\n;]+?))?\s*=/g },
      { re: /\bfor\s+(?<names>[A-Za-z_]\w*|\([^)\n]*\))\s+in\b/g, style: 'pattern' },
      { re: /\blet\s+(?<names>[(\[A-Z][^=;\n]*?[)\]}]|[A-Z][\w:]*)\s*(?::\s*[^=;\n]+?)?\s*=(?![=>])/g, style: 'pattern' },
      // match arms: `Ok((id, at)) =>`, `Err(err) if ... =>`, `Point { x, .. } =>`, `Some(a) | None =>`
      { re: /(?:^|[{,])[ \t]*(?<names>(?:[A-Z][\w:]*\s*(?:\([^\n]*?\)|\{[^\n]*?\})|\([^\n]*?\)|[a-z_]\w*)(?:\s*\|\s*[^\n=]*?)?)\s*(?:\bif\b[^\n]*?)?=>/gm, style: 'pattern' },
    ],
    inner: [/(?<!\|)\|(?!\|)\s*(?<names>[A-Za-z_]\w*(?:\s*:\s*[^,|;{}\n]+)?(?:\s*,\s*[A-Za-z_]\w*(?:\s*:\s*[^,|;{}\n]+)?)*)\s*\|(?!\|)/g],
  },
  lynd: {
    exts: ['.lynd', '.ldart', '.dart'], line: ['//'], block: ['/*', '*/'], triple: ['"""', "'''"], body: 'brace', params: 'typed', interpolate: '${',
    functions: [new RegExp(String.raw`^[ \t]*(?:(?:static|external|abstract|async)\s+)*(?<type>(?:void|${C_TYPE})(?:\s+Function\([^()\n]*\)\??)?)\s+(?<name>(?!Function\b)[A-Za-z_]\w*)(?:<[^>()]*>)?\s*\(`, 'gm')],
    classes: [/\b(?:abstract\s+|sealed\s+|base\s+|final\s+|mixin\s+)?(?:class|mixin|enum|extension)\s+(?<name>[A-Z]\w*)/g],
    consts: [/^(?:final|const|var|late)\s+(?:[A-Z][\w<>?,\s]*?\s+)?(?<name>[A-Za-z_]\w*)\s*=/gm],
    vars: [
      { re: /\b(?:final|var|const|late)\s+(?:final\s+)?(?:(?<type>[A-Za-z_][\w.]*(?:<[^;=()]*>)?\??)\s+)?(?<names>[A-Za-z_]\w*)\s*(?=[=;]|in\b)/g },
      { re: /\b(?:final|var)\s*(?<names>\([^)\n]*\))\s*=(?!=)/g, style: 'pattern' },
      { re: new RegExp(String.raw`(?:^|[;{(])[ \t]*(?<type>${C_TYPE})\s+(?<names>[A-Za-z_]\w*)\s*(?=;|=(?![=>]))`, 'gm') },
    ],
    inner: [/(?<names>\b[A-Za-z_]\w*)\s*=>/g, /\((?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)\s*=>/g, /\(\s*(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*\)\s*\{/g],
  },
  lynx: {
    exts: ['.lynx', '.lex', '.ex', '.exs'], line: ['#'], triple: ['"""'], charMark: '?', longStrings: true, body: 'indent', params: 'plain', interpolate: '#{',
    functions: [/^[ \t]*(?:defcomponent|defp?)\s+(?<name>[A-Za-z_]\w*[?!]?)/gm],
    classes: [/^[ \t]*defmodule\s+(?<name>[A-Z][\w.]*)/gm],
    vars: [
      { re: /(?:^|[;(]|\bdo\b)[ \t]*(?<names>[a-z_]\w*(?:\s*,\s*[a-z_]\w*)*)\s*=(?![=>~])/gm, first: true },
      { re: /(?:^|[;(]|\bdo\b)[ \t]*(?<names>[{%\[](?:[^\n=]|=>)*?[}\]])\s*=(?![=>~])/gm, first: true, style: 'pattern' },
      { re: /(?<names>[{%\[][^\n<]*?[}\]]|\b[a-z_]\w*)\s*<-/g, style: 'pattern' },
    ],
    inner: [{ re: /\bfn\s+(?<names>[^\n]*?)\s*->/g, style: 'pattern' },
      // the clauses of case, receive, cond and with ... else: `{:ok, value} ->`, `fv ->`, `x when x > 1 ->`
      { find: (code) => beforeArrows('lynx', code), style: 'pattern' }],
  },
  lyne: {
    exts: ['.lyne', '.lerl', '.erl'], line: ['%'], triple: ['"""'], charMark: '$', longStrings: true, body: 'dot', params: 'plain',
    functions: [{ find: erlangHeads }],
    classes: [/^-module\(\s*(?<name>[a-z_]\w*)\s*\)/gm],
    vars: [{ re: /(?:^|[;,(\[]|->|\bof\b)[ \t]*(?<names>[A-Z][A-Za-z0-9_]*)\s*=(?![=>/:<])/gm, first: true },
      { re: /(?:^|[;,(]|->|\bof\b)[ \t]*(?<names>[{\[#](?:[^\n=]|:=|=>)*?[}\]])\s*=(?![=>/:<])/gm, first: true, style: 'pattern' }],
    inner: [{ re: /\bfun\s*\((?<names>[^\n]*?)\)\s*(?:when\b[^\n]*?)?->/g, style: 'pattern' },
      { re: /(?<names>[{\[][^\n<]*?[}\]]|\b[A-Z][A-Za-z0-9_]*)\s*<-/g, style: 'pattern' },
      // case, receive and try clauses: `{ok, Value} ->`, `[H | T] when ... ->`
      { find: (code) => beforeArrows('lyne', code), style: 'pattern' }],
  },
  lyno: {
    exts: ['.lyno', '.lml', '.ml'], line: [], block: ['(*', '*)'], charQuote: true, longStrings: true, body: 'ocaml', params: 'ocaml',
    functions: [{ find: (code) => ocamlLets(code, false) }],
    classes: [{ find: ocamlTypes }],
    consts: [{ find: (code) => ocamlLets(code, true) }],
    vars: [{ re: /(?<=[^\n])\blet\s+(?:rec\s+)?(?<names>[a-z_]\w*(?:\s*,\s*[a-z_]\w*)*)\s*(?::(?<type>[^=\n]+))?=(?![=>])/g },
      { re: /(?<=[^\n])\blet\s+(?:rec\s+)?(?<names>[a-z_]\w*)(?=[ \t]+[~?(a-z_])/g },
      { re: /(?<=[^\n])\blet\s+(?<names>\([^\n=]*\))\s*=(?!=)/g, style: 'pattern' }],
    inner: [{ re: /\bfun\s+(?<names>[^\n]*?)\s*->/g, style: 'pattern' },
      { find: ocamlArguments, style: 'ocaml' },
      // match, function and try ... with arms: `| Some found ->`, `with Failure why ->`
      { find: (code) => beforeArrows('lyno', code), style: 'pattern' }],
  },
  lyncb: {
    exts: ['.lyncb', '.lcob', '.cob', '.cbl'], line: ['*>'], body: 'cobol', params: 'plain',
    functions: [/\bPROGRAM-ID\.\s+(?<name>[A-Za-z][A-Za-z0-9_-]*)\b/gi],
    vars: [{ re: /^[ \t]*\d{2}\s+(?<names>[A-Z][A-Z0-9-]*)\b/gm }],
    inner: [/\((?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)\s*=>/g, /(?<names>\b[A-Za-z_]\w*)\s*=>/g],
  },
  lyns: {
    exts: ['.lyns', '.lswift', '.swift'], line: ['//'], block: ['/*', '*/'], triple: ['"""'], body: 'brace', params: 'swift', swiftInterp: true,
    functions: [/\b(?:(?:public|private|internal|fileprivate|open|static|override)\s+)*func\s+(?<name>\w+)(?:<[^>()]*>)?\s*\(/g],
    classes: [/\b(?:(?:public|private|internal|fileprivate|open|final)\s+)?(?:struct|class|enum|protocol|actor)\s+(?<name>[A-Z]\w*)/g],
    consts: [/^(?:public\s+|private\s+|internal\s+)?(?:let|var)\s+(?<name>\w+)\s*(?::[^=\n]+)?=/gm],
    vars: [
      { re: /\b(?:let|var)\s+(?<names>[A-Za-z_]\w*)(?:\s*:\s*(?<type>[^=\n]+?))?\s*=(?![=>])/g },
      { re: /\bfor\s+(?:case\s+)?(?<names>[A-Za-z_]\w*|\([^)\n]*\))\s+in\b/g, style: 'pattern' },
      { re: /\b(?:let|var)\s+(?<names>\([^)=\n]*\))\s*(?::[^=\n]+)?=(?!=)/g, style: 'pattern' },
      { re: /\bcase\s+(?<names>[^\n:=]*\b(?:let|var)\b[^\n:=]*?)\s*[:=]/g, style: 'pattern' },
    ],
    implicit: [{ re: /\bcatch\s*\{/g, name: 'error', type: 'Error' }], // a catch without a pattern has `error`
    inner: [/\{\s*(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s+in\b/g, /\((?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)\s*=>/g, /(?<names>\b[A-Za-z_]\w*)\s*=>/g],
  },
  lynt: {
    exts: ['.lynt', '.ltcl', '.tcl'], line: ['#'], body: 'brace', params: 'tcl', tclSigil: true,
    functions: [{ find: tclProcs }],
    vars: [
      { re: /\bset\s+(?<names>[A-Za-z_]\w*)\b/g, first: true },
      { re: /\b(?:foreach|lmap)\s+(?<names>[A-Za-z_]\w*|\{[^}\n]*\})\s/g, style: 'space' },
      { find: tclResults, style: 'space' },
      { re: /\bdict\s+(?:for|map)\s+\{(?<names>[^}\n]*)\}/g, style: 'space' },
      { re: /\b(?:on\s+(?:error|ok|return|\d+)|trap\s+(?:\{[^{}\n]*\}|\w+))\s+\{(?<names>[^{}\n]*)\}\s*[{-]/g, style: 'space' },
      { re: /(?<=(?:^|[[;{])[ \t]*)(?:append|lappend|incr|dict\s+(?:set|incr|append|lappend))\s+(?<names>[A-Za-z_]\w*)\b/gm, first: true },
      { re: /\b(?:const|let|var)\s+(?<names>[A-Za-z_]\w*)\s*=/g },
    ],
    inner: [/\((?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)\s*=>/g, /(?<names>\b[A-Za-z_]\w*)\s*=>/g],
  },
  lyngl: {
    exts: ['.lyngl', '.lgleam', '.gleam'], line: ['//'], longStrings: true, body: 'brace', params: 'plain',
    functions: [/\b(?:pub\s+)?fn\s+(?<name>[A-Za-z_]\w*)\s*\(/g],
    classes: [/\b(?:pub\s+)?(?:opaque\s+)?type\s+(?<name>[A-Z]\w*)(?!\w|\s*(?:,|\}|as\b))/g], // not `import lyn/json.{type JVal, JArr}`
    consts: [/^(?:pub\s+)?const\s+(?<name>\w+)\s*(?::[^=\n]+)?=/gm],
    vars: [{ re: /\b(?:let|const|var)\s+(?:assert\s+)?(?<names>[A-Za-z_]\w*)(?:\s*:\s*(?<type>[^=\n]+?))?\s*=(?![=>])/g },
      { re: /\blet\s+(?:assert\s+)?(?<names>[#(\[A-Z][^\n=]*?)\s*=(?![=>])/g, style: 'pattern' },
      { re: /\buse\s+(?<names>[^\n<]*?)\s*<-/g, style: 'pattern' },
      { re: /\bcatch\s*\(\s*(?<names>[A-Za-z_]\w*)\s*\)/g }],
    inner: [{ find: (code) => beforeArrows('lyngl', code), style: 'pattern' }, /\bfn\s*\((?<names>[^()]*)\)/g, /\((?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)\s*=>/g, /(?<names>\b[A-Za-z_]\w*)\s*=>/g],
  },
  lync: {
    exts: ['.lync', '.lc', '.c', '.h'], line: ['//'], block: ['/*', '*/'], charQuote: true, body: 'brace', params: 'typed',
    functions: [/^[ \t]*(?:(?:static|inline|extern)\s+)*(?:const\s+)?(?:struct\s+)?(?<type>[A-Za-z_]\w*(?:\s*\*+)?)(?:\s+|\s*\*\s*)(?<name>[A-Za-z_]\w*)\s*\(/gm],
    classes: [/\b(?:typedef\s+)?(?:struct|enum|union)\s+(?<name>[A-Z]\w*)/g],
    consts: [/^[ \t]*#define\s+(?<name>[A-Z_][A-Z0-9_]*)\b/gm],
    vars: [
      { re: /(?:^|[;{(])[ \t]*(?:const\s+|static\s+)?(?:struct\s+)?(?<type>(?:LynVal|LynNode|LynApp|LynReqCtx|char|int|long|short|int64_t|uint64_t|size_t|double|float|bool|[A-Z]\w*)(?:\s*\*+)?)(?:\s+|\s*\*\s*)(?<names>[A-Za-z_]\w*)\s*(?=[;,]|=(?![=>]))/gm, multi: true },
      { re: /\b(?:let|var|const)\s+(?<names>[A-Za-z_]\w*)\s*=(?![=>])/g },
      { re: /\bcatch\s*\(\s*(?<names>[A-Za-z_]\w*)\s*\)/g },
    ],
    inner: [/\((?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)\s*=>/g, /(?<names>\b[A-Za-z_]\w*)\s*=>/g],
  },
  lyncpp: {
    exts: ['.lyncpp', '.lcpp', '.cpp', '.hpp', '.h'], line: ['//'], block: ['/*', '*/'], charQuote: true, body: 'brace', params: 'typed',
    functions: [/^[ \t]*(?:(?:static|inline|constexpr)\s+)*(?:const\s+)?(?<type>[A-Za-z_][\w:]*(?:<[^()]*>)?(?:\s*[&*]+)?)(?:\s+|\s*[&*]+\s*)(?<name>[A-Za-z_]\w*)\s*\(/gm],
    classes: [/\b(?:struct|class|enum(?:\s+class)?)\s+(?:__attribute__\s*\(\([^\n;{}]*?\)\)\s*)?(?:[A-Z][A-Z\d_]*\s+(?=[A-Z]\w*\s*(?:final\b|:(?!:)|\{)))?(?<name>[A-Z]\w*)\b(?!\s*[,>=)])/g], // also `class LYN_API Store {`, but not the T of `template <class T>`
    consts: [/^[ \t]*(?:static\s+)?(?:constexpr|const)\s+[A-Za-z_][\w:<>]*\s*[&*]?\s*(?<name>[A-Za-z_]\w*)\s*=/gm],
    vars: [
      { re: /(?:^|[;{(])[ \t]*(?:const\s+|static\s+|constexpr\s+)?(?<type>(?:auto|std::[\w:<>]+|lyn::[\w:<>]+|char|int|long|short|int64_t|uint64_t|size_t|double|float|bool|[A-Z][\w:<>]*)(?:\s*[&*]+)?)(?:\s+|\s*[&*]+\s*)(?<names>[A-Za-z_]\w*)\s*(?=[;,{]|=(?![=>])|:(?!:))/gm, multi: true },
      { re: /\bauto\s*[&*]*\s*\[(?<names>[^\]\n]*)\]/g },
      { re: /\bcatch\s*\(\s*(?:const\s+)?[\w:<>]+\s*[&*]*\s*(?<names>[A-Za-z_]\w*)\s*\)/g },
    ],
    inner: [/\[[^\]\n]*\]\s*\((?<names>[^()\n]*)\)/g, /\((?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)\s*=>/g],
  },
  lynpa: {
    exts: ['.lynpa', '.lpas', '.pas', '.pp', '.lpr'], line: ['//'], block: ['(*', '*)'], body: 'pascal', params: 'pascal',
    functions: [/^[ \t]*(?:class\s+)?(?:function|procedure|constructor|destructor)\s+(?:(?<owner>[A-Za-z_]\w*)\.)?(?<name>[A-Za-z_]\w*)\s*(?:\(|:|;)/gim],
    classes: [/^[ \t]*(?<name>[A-Z]\w*)\s*=\s*(?:packed\s+)?(?:record|class|interface|object)\b/gm],
    consts: [{ find: pascalNames }],
    vars: [
      { re: /^[ \t]+(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*:\s*(?<type>[A-Za-z_][\w.[\]]*)\s*;/gm },
      { re: /\b(?:let|const|var)\s+(?<names>[A-Za-z_]\w*)\s*(?::=|=)/g },
    ],
    inner: [/\bprocedure\s*\((?<names>[^()]*)\)/gi, /\((?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)\s*=>/g, /(?<names>\b[A-Za-z_]\w*)\s*=>/g],
  },
  lynroc: {
    exts: ['.lynroc', '.lroc', '.roc'], line: ['#'], triple: ['"""'], charQuote: true, interpolate: '${', body: 'roc', params: 'plain',
    functions: [/^[ \t]*(?<name>[A-Za-z_]\w*!?)(?:\s*:[^\n]+\n[ \t]*\k<name>)?\s*=\s*\|(?<rawparams>[^|\n]*)\|/gm],
    classes: [/^[ \t]*(?<name>[A-Z]\w*)\s*:=\s*[^\n{]*(?=\{)/gm],
    fields: [/^[ \t]+(?<name>[a-z_]\w*)\s*=(?!\s*\||[=>])/gm],
    consts: [/^(?<name>[A-Za-z_]\w*)\s*=(?!\s*\||[=>])/gm],
    vars: [
      { re: /\bvar\s+\$?(?<names>[A-Za-z_]\w*)\s*=/g },
      { re: /(?:^|[;{])[ \t]*(?<names>[a-z_]\w*)\s*=(?!\s*[=>])/gm, first: true },
      { re: /\bfor\s+\(?(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)?\s+in\b/g },
    ],
    inner: [
      /(?<!\|)\|(?!\|)\s*\(?(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)?\s*\|(?!\|)/g,
      /\((?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)\s*=>/g,
    ],
  },
  lynmojo: { // the names inside functions: mojo.js
    exts: ['.lynmojo', '.lmojo', '.mojo'], line: ['#'], triple: ['"""', "'''"], body: 'indent', params: 'plain', tstring: true,
    functions: [/^[ \t]*def\s+(?<name>[A-Za-z_]\w*)(?<comptime>\[(?:[^\[\]]|\[(?:[^\[\]]|\[[^\[\]]*\])*\])*\])?\s*\(/gmd],
    classes: [/^[ \t]*(?:struct|trait|enum)\s+(?<name>[A-Za-z_]\w*)/gmd],
    fields: [
      /^[ \t]+(?:var|comptime)\s+(?<name>[A-Za-z_]\w*)\s*(?::\s*(?<type>[^=\n]+?))?(?:\s*=|\s*$)/gmd,
      /^[ \t]+case[ \t]+(?<name>[A-Za-z_]\w*)[ \t]*(?:\(|$)/gmd,
    ],
    consts: [/^(?:comptime|var)\s+(?<name>[A-Za-z_]\w*)\s*(?::\s*(?<type>[^=\n]+?))?\s*=/gmd],
    vars: [], inner: [],
  },
};

/** Whether a file holds Lyn's markup: one of the language's two Lyn extensions, not the language's own. */
const isPage = (langId, file) => SPECS[langId].exts.slice(0, 2).includes(path.extname(file));

/**
 * The framework's own helpers, read from the checkout the language's CLI runs from (first file: unqualified names).
 * `dir/**`: with the folders in it.
 */
const FRAMEWORK_FILES = {
  lyn: ['src', 'src/Db', 'src/Runtime'],
  lyncs: ['src/Lyn.Cs/Runtime'],
  lynj: ['src/main/java/dev/lyn/runtime'],
  lynpy: ['lyn', 'lyn/runtime'],
  lynr: ['lib/lyn/runtime'],
  lynp: ['lib/Lyn/Runtime'],
  lynl: ['lua/lyn/runtime'],
  lyng: ['lyn'],
  lynrs: ['src/**'],
  lynd: ['lib', 'lib/src/**'],
  lynx: ['lib/lyn'],
  lyne: ['src'],
  lyno: ['lib'],
  lyns: ['Sources/LynSwift'],
  lynt: ['lib/lyn'],
  lyngl: ['src/lyn'],
  lync: ['include', 'src'],
  lyncpp: ['include/**', 'src'],
  lynpa: ['src/**'],
  lynroc: ['platform', 'src'],
  lynmojo: ['pkg/lyn'],
};
/** Parts of Lyn that no app names. */
const INTERNAL_DIRS = /^(?:compiler|lsp|cli|tests?|node_modules)$/i;
/** The folder the names of Lyn's own modules start from, when it isn't the checkout itself, and what is in front of them. */
const FRAMEWORK_HOME = { lyno: { dir: 'lib', before: ['Lyn'] }, lynrs: { dir: 'src', before: ['lyn'] }, lyngl: { dir: 'src', before: [] } };
const HELPER_FILE = /^(?:LynBase\.(?:cs|java)|helpers\.(?:py|rb|lua)|Helpers\.pm)$/;

/** Words of JavaScript that also stand in the browser code some ports allow inside a page. */
const JS_WORDS = 'async await break case catch class const continue debugger default delete do else export extends false finally for '
  + 'function if import in instanceof let new null return super switch this throw true try typeof undefined var void while with yield';

/**
 * Each language's reserved words: never a variable, a parameter or a function. A word that is reserved in one language is
 * an ordinary name in another (`actor`, `done`, `type`, `set`, `record`, `default`), so every language has its own list.
 */
const RESERVED = {
  lyn: 'abstract and array as break callable case catch class clone const continue declare default do echo else elseif empty '
    + 'enddeclare endfor endforeach endif endswitch endwhile enum eval exit extends false final finally fn for foreach function global '
    + 'goto if implements include include_once instanceof insteadof interface isset list match namespace new null or print private '
    + 'protected public readonly require require_once return self parent static switch throw trait true try unset use var while xor yield',
  lyng: 'break case chan const continue default defer else fallthrough false for func go goto if import interface iota map nil '
    + 'package range return select struct switch true type var',
  lynr: 'alias and begin break case class def defined? do else elsif end ensure false for if in module next nil not or redo rescue '
    + 'retry return self super then true undef unless until when while yield __method__ __FILE__ __LINE__',
  lynp: 'my our local state sub package use no require if elsif else unless while until for foreach last next redo return do eval '
    + 'and or not xor eq ne lt gt le ge cmp undef qw q qq',
  lynpy: 'False None True and as assert async await break class continue def del elif else except finally for from global if '
    + 'import in is lambda nonlocal not or pass raise return try while with yield',
  lynj: 'abstract assert boolean break byte case catch char class const continue default do double else enum extends false final '
    + 'finally float for goto if implements import instanceof int interface long native new null package private protected public '
    + 'return short static strictfp super switch synchronized this throw throws transient true try var void volatile while',
  lyncs: 'abstract as base bool break byte case catch char checked class const continue decimal default delegate do double else '
    + 'enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long '
    + 'namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof '
    + 'stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using var virtual void '
    + 'volatile while async await',
  lynl: 'and break do else elseif end false for function goto if in local nil not or repeat return then true until while',
  lynz: 'addrspace align allowzero and anyframe anytype asm async await break callconv catch comptime const continue defer else '
    + 'enum errdefer error export extern false fn for if inline noalias noinline nosuspend null opaque or orelse packed pub resume '
    + 'return linksection struct suspend switch test threadlocal true try undefined union unreachable usingnamespace var volatile while',
  lynrs: 'as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub '
    + 'ref return self Self static struct super trait true type unsafe use where while',
  lynd: 'abstract as assert async await break case catch class const continue default do dynamic else enum extends false final '
    + 'finally for if implements import in is late new null required rethrow return super switch this throw true try var void while '
    + 'with yield',
  lynx: 'after alias and case catch cond def defmacro defmodule defp defstruct do else end false fn for if import in nil not or '
    + 'quote raise receive require rescue true try unless unquote use when with',
  lyne: 'after and andalso band begin bnot bor bsl bsr bxor case catch cond div end fun if let not of or orelse receive rem try when xor',
  lyno: 'and as assert begin class constraint do done downto else end exception external false for fun function functor if in '
    + 'include inherit initializer lazy let match method module mutable new nonrec object of open or private rec sig struct then to '
    + 'true try type val virtual when while with',
  lyncb: `FILLER ${JS_WORDS}`,
  lyns: 'associatedtype class deinit enum extension fileprivate func import init inout internal let open operator private protocol '
    + 'public rethrows static struct subscript typealias var break case continue default defer do else fallthrough for guard if in '
    + 'repeat return switch where while as catch false is nil super self Self throw throws true try await async',
  lynt: `proc set if else elseif then for foreach while return expr namespace global variable upvar switch break continue catch try `
    + `finally ${JS_WORDS}`,
  lyngl: `as assert auto case const delegate derive echo else fn if implement import let macro opaque panic pub test todo type use ${JS_WORDS}`,
  lync: `auto break case char const continue default do double else enum extern float for goto if inline int long register restrict `
    + `return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false NULL __attribute__ ${JS_WORDS}`,
  lyncpp: '__attribute__ alignas alignof and asm auto bool break case catch char class const constexpr const_cast continue decltype default '
    + 'delete do double dynamic_cast else enum explicit export extern false float for friend goto if inline int long mutable '
    + 'namespace new noexcept nullptr operator or private protected public register reinterpret_cast return short signed sizeof '
    + 'static static_assert static_cast struct switch template this thread_local throw true try typedef typeid typename union '
    + 'unsigned using virtual void volatile while co_await co_return co_yield concept requires',
  // Pascal ignores case: the words are listed in lower case and keywordsOf adds Begin and BEGIN.
  lynpa: 'and array as asm begin case class const constructor destructor div do downto else end except exports file finalization '
    + 'finally for function goto if implementation in inherited initialization inline interface is label library mod nil not object '
    + 'of on operator or out packed procedure program property raise record repeat resourcestring set shl shr string then threadvar '
    + `to try type unit until uses var while with xor true false ${JS_WORDS}`,
  lynroc: 'if then else when is as match for in var return crash dbg expect import interface app package platform module exposes '
    + `imports provides requires generates where implements Bool ${JS_WORDS}`,
  lynmojo: 'False None True and as assert async await break case class comptime continue def del elif else enum except finally fn '
    + 'for from global if import in is lambda match nonlocal not or pass raise ref return struct trait try var while with yield',
};
const wordSet = (id, words) => new Set(words.split(/\s+/).flatMap((w) => (id === 'lynpa' ? [w, w.slice(0, 1).toUpperCase() + w.slice(1), w.toUpperCase()] : [w])));
const KEYWORDS_OF = Object.fromEntries(Object.entries(RESERVED).map(([id, words]) => [id, wordSet(id, words)]));
/** What a function can't be named: `delete` and `new` are fine where only the browser code reserves them. */
const OWN_WORDS = Object.fromEntries(Object.entries(RESERVED).map(([id, words]) => [id, wordSet(id, words.replace(JS_WORDS, ''))]));
/** The reserved words of a language; a language added later without a list gets those of JavaScript. */
const keywordsOf = (langId) => KEYWORDS_OF[langId] || (KEYWORDS_OF[langId] = new Set(JS_WORDS.split(' ')));
const ownWordsOf = (langId) => OWN_WORDS[langId] || keywordsOf(langId);

/** Types of Dart that are no component's name. */
const DART_TYPES = new Set('int double num bool dynamic void String Object Null Never Function Symbol Type DateTime Duration Uri BigInt RegExp'.split(' '));

const CODE = 0;
const LITERAL = 1; // strings and comments
const TEXT = 2; // words between tags
const TAG = 3; // tag and attribute names

/**
 * Splits a file into code, literals, markup text and tags.
 * @returns {{kinds: Uint8Array, code: string, tags: Array<object>, unclosed: Array<object>, stray: Array<object>, holes: Set<number>}}
 * `code` is the text with everything but code blanked out (same length, newlines kept); `holes`: where code starts in a string.
 * `markup`: false for a file in which `<` never starts a tag.
 */
function scan(langId, text, byIndent = false, markup = true) {
  const spec = SPECS[langId];
  const n = text.length;
  const kinds = new Uint8Array(n);
  const tags = [];
  const unclosed = [];
  const stray = [];
  const stack = []; // open elements, outermost first
  const holes = new Set();
  const lastEnds = new Map();
  let closing = { of: -1, at: -1, last: -1 }; // the next quote after the start of a line in a string, and the last character before it that is no space
  let i = 0;
  let depth = 0;
  let deep = 0; // open { } around the place that is read

  const fill = (from, to, kind) => kinds.fill(kind, from, Math.min(to, n));
  const isName = (c) => c !== undefined && /[\w.:-]/.test(c);
  const indentAt = (at) => {
    const start = text.lastIndexOf('\n', at - 1) + 1;
    const lead = /^[ \t]*/.exec(text.slice(start, at))[0];
    return start + lead.length === at ? lead.length : -1; // -1: something precedes it on its line
  };

  /** Skips a comment or string at `i`. Interpolated code inside strings stays code. */
  function literal() {
    const c = text[i];
    if (spec.block && text.startsWith(spec.block[0], i)) {
      const end = text.indexOf(spec.block[1], i + spec.block[0].length);
      const to = end < 0 ? n : end + spec.block[1].length;
      fill(i, to, LITERAL);
      i = to;
      return true;
    }
    if (c === spec.charMark && !/[\w?]/.test(text[i - 1] || '')) { // one character: Erlang's `$"` and `$%`, Elixir's `?{` and `?#`
      const ch = /^.(?:\\.|["'%#<>(){}[\]])/.exec(text.slice(i, i + 3));
      if (ch) { fill(i, i + ch[0].length, LITERAL); i += ch[0].length; return true; }
    }
    for (const mark of spec.line.concat(spec.lineString || [])) {
      if (!text.startsWith(mark, i)) continue;
      if (mark === '#' && ((langId === 'lyn' && text[i + 1] === '[') || text[i - 1] === '$')) continue;
      if (langId === 'lynt' && !/(?:^|[;\n]|\{\s)\s*$/.test(text.slice(Math.max(0, i - 60), i))) continue; // `uplevel #0 $cmd`: a comment stands where a command can
      let to = text.indexOf('\n', i);
      if (to < 0) to = n;
      fill(i, to, LITERAL);
      i = to;
      return true;
    }
    if (c === '<' && langId === 'lyn' && textBlock()) return true;
    if (c === '~' && spec.charMark && sigil()) return true;
    for (const q of spec.triple || []) {
      if (!text.startsWith(q, i)) continue;
      const end = text.indexOf(q, i + 3);
      const to = end < 0 ? n : end + 3;
      fill(i, to, LITERAL);
      i = to;
      return true;
    }
    if (langId === 'lynt') {
      if (c === '\\' && /[^\n]/.test(text[i + 1] || '\n')) { fill(i, i + 2, LITERAL); i += 2; return true; } // `\{` opens nothing
      if ((c === '"' || c === "'") && !tclString(c)) { i++; return true; }
    }
    const rawEnd = rawString(c);
    if (rawEnd) {
      const end = text.indexOf(rawEnd, i + 1);
      const to = end < 0 ? n : end + rawEnd.length;
      fill(i, to, LITERAL);
      i = to;
      return true;
    }
    if (c !== '"' && c !== "'") return false;
    if (c === "'" && spec.charQuote) {
      const ch = /^'(?:\\.|[^'\\\n])'/.exec(text.slice(i, i + 6));
      if (!ch) return false;
      fill(i, i + ch[0].length, LITERAL);
      i += ch[0].length;
      return true;
    }
    if (c === "'" && langId === 'lynp' && /\w/.test(text[i - 1] || '')) return false;
    const open = spec.interpolate && (c === '"' || spec.interpolate === '${') ? spec.interpolate
      : (spec.dollar && c === '"' && /[$@]/.test(text[i - 1] || '')) || (spec.fstring && /(?:^|\W)(?:f|rf|fr)$/i.test(text.slice(Math.max(0, i - 3), i)))
      || (spec.tstring && /(?:^|\W)(?:t|rt|tr)$/i.test(text.slice(Math.max(0, i - 3), i))) ? '{' : '';
    const opening = i;
    kinds[i++] = LITERAL;
    while (i < n) {
      if (text[i] === '\n' && !(spec.longStrings && closesLater(c, opening))) break;
      if (spec.swiftInterp && c === '"' && text[i] === '\\' && text[i + 1] === '(') {
        fill(i, i + 2, LITERAL);
        i += 2;
        holes.add(i);
        codeUntil('(', ')', true);
        if (text[i - 1] === ')') kinds[i - 1] = LITERAL;
        continue;
      }
      if (text[i] === '\\') { fill(i, i + 2, LITERAL); i += 2; continue; }
      if (text[i] === c) { kinds[i++] = LITERAL; return true; }
      if (langId === 'lynt' && c === '"' && text[i] === '[') { holes.add(++i); codeUntil('[', ']', true); continue; } // a command: "[string length "a b"] characters"
      if (open && text.startsWith(open, i) && !(open === '{' && text[i + 1] === '{')) {
        fill(i, i + open.length, LITERAL);
        i += open.length;
        holes.add(i);
        codeUntilBrace(true);
        if (text[i - 1] === '}') kinds[i - 1] = LITERAL; // its partner is blanked out too, so braces stay balanced
        continue;
      }
      if (open === '{' && text.startsWith('{{', i)) { fill(i, i + 2, LITERAL); i += 2; continue; }
      kinds[i++] = LITERAL;
    }
    return true;
  }

  /** Skips a sigil of Elixir or Erlang: `~r/"[^"]*"/i`, `~s(it's #{name})`, `~w[a b]`, `~S'''...'''`. */
  function sigil() {
    const mark = /^~(?:[a-z]|[A-Z]+)("""|'''|[/|"'([{<])/.exec(text.slice(i, i + 12));
    if (!mark || /\w/.test(text[i - 1] || '')) return false;
    const close = { '(': ')', '[': ']', '{': '}', '<': '>' }[mark[1]] || mark[1];
    const plain = /[A-Z]/.test(mark[0]);
    const first = i + mark[0].length;
    fill(i, first, LITERAL);
    i = first;
    let end = -1;
    const goesOn = () => { // over the end of its line, or does it just lack its end?
      if (close === '"' || close === "'") return closesLater(close, first - 1);
      if (end < i) end = text.indexOf(close, i);
      return end >= 0 && (!'/|'.includes(close) || text[first] === '\n');
    };
    while (i < n) {
      if (text[i] === '\n' && !goesOn()) break;
      if (text.startsWith(close, i)) { fill(i, i + close.length, LITERAL); i += close.length; return true; }
      if (text[i] === '\\') { fill(i, i + 2, LITERAL); i += 2; continue; }
      if (!plain && spec.interpolate && text.startsWith(spec.interpolate, i)) {
        fill(i, i + 2, LITERAL);
        i += 2;
        holes.add(i);
        codeUntilBrace(true);
        if (text[i - 1] === '}') kinds[i - 1] = LITERAL;
        continue;
      }
      kinds[i++] = LITERAL;
    }
    return true;
  }

  /** Skips PHP's `<<<HTML ... HTML`. Variables in it stay code, but not after `<<<'HTML'`. */
  function textBlock() {
    const mark = /^<<<[ \t]*(['"]?)([A-Za-z_]\w*)\1[ \t]*\r?\n/.exec(text.slice(i, i + 120));
    if (!mark) return false;
    const last = new RegExp(`^[ \\t]*${mark[2]}(?!\\w)`, 'gm');
    last.lastIndex = i + mark[0].length;
    const end = last.exec(text);
    const to = end ? end.index + end[0].length : n;
    if (mark[1] !== "'") {
      const variable = /\{(?=\$)|\$[A-Za-z_]\w*/g;
      for (let m; (variable.lastIndex = i) < to && (m = variable.exec(text)) && m.index < to;) {
        fill(i, m.index, LITERAL);
        i = m.index;
        if (m[0] !== '{') { i += m[0].length; continue; }
        kinds[i++] = LITERAL;
        holes.add(i);
        codeUntilBrace(true);
        if (text[i - 1] === '}') kinds[i - 1] = LITERAL;
      }
    }
    if (i < to) fill(i, to, LITERAL);
    i = Math.max(i, to);
    return true;
  }

  /**
   * What ends the string at `i` when a backslash means nothing in it, or '': Go's `...`, Rust's r#"..."#, C++'s
   * R"sql(...)sql", OCaml's {sql|...|sql} and Dart's r'...'.
   */
  function rawString(c) {
    if (c === spec.rawQuote) return c;
    const before = (length) => text.slice(Math.max(0, i - length), i);
    if (langId === 'lynrs' && c === '"') {
      const mark = /\b[bc]?r(#*)$/.exec(before(12));
      return mark ? `"${mark[1]}` : '';
    }
    if (langId === 'lyncpp' && c === '"') {
      const mark = /\b(?:u8|[uUL])?R$/.test(before(4)) && /^"([^\s()\\]{0,16})\(/.exec(text.slice(i, i + 20));
      return mark ? `)${mark[1]}"` : '';
    }
    if (langId === 'lyno' && c === '{') {
      const mark = /^\{([a-z_]*)\|/.exec(text.slice(i, i + 40));
      return mark ? `|${mark[1]}}` : '';
    }
    return langId === 'lynd' && (c === '"' || c === "'") && /\br$/.test(before(2)) ? c : '';
  }

  /**
   * Whether a string that passes the end of its line really goes on there, as PHP, Perl and Ruby allow, or just
   * lacks its quote: the next quote must look like a closing one, not like the start of another string.
   */
  function closesLater(quote, opening) {
    if (closing.of !== opening || closing.at < i) { // looked for once, not on each line of a long string
      let at = i;
      while (at < n && text[at] !== quote) at += text[at] === '\\' ? 2 : 1;
      let last = at - 1;
      while (last > i && /\s/.test(text[last])) last--;
      closing = { of: opening, at, last };
    }
    const { at, last } = closing;
    return at < n && !/\w/.test(text[at + 1] || '') && (/\s/.test(text[opening + 1]) || last < i || !'=(,['.includes(text[last]));
  }

  /** In Tcl a quote starts a string where a word starts. In `{[^"]+}` and in `isn't` it is a character like others. */
  function tclString(quote) {
    const before = text[i - 1] || ' ';
    if (quote === '"' && /\s/.test(before)) return true;
    if (!/[\s[{(;,=:+?!<>|&]/.test(before)) return false;
    let j = i + 1;
    while (j < n && text[j] !== quote && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1;
    return text[j] === quote;
  }

  const startsElement = () => elementCanStart() && !(langId === 'lynd' && dartCollection());

  /** Markup starts at `<` only where an expression can: after `(`, `return`, `=>`, ... and never after a name or `)`. */
  function elementCanStart() {
    if (!markup || !/[A-Za-z>]/.test(text[i + 1] || '')) return false;
    if (langId === 'lynrs' && /^<(?:[^<>\n]|<[^<>\n]*>)*>::/.test(text.slice(i, i + 200))) return false; // `<T as Default>::default()`
    if (text[i - 1] === '<') return false; // Erlang binary literal <<...>> or bitshift <<
    if (langId === 'lyno' && /^<>\s*\)/.test(text.slice(i, i + 12))) return false; // the operator as a function: List.filter ((<>) "")
    let j = i - 1;
    while (j >= 0 && (/\s/.test(text[j]) || (kinds[j] === LITERAL && !/["'`]/.test(text[j])))) j--;
    if (j < 0) return false;
    const before = text.slice(Math.max(0, j - 7), j + 1);
    if (before.endsWith('::')) return false; // Rust turbofish ::<Vec<_>>
    if (/[({[,?:;=]$|&&$|\|\|$|=>$|->$|}$|\|$/.test(before)) return true;
    if (/(?:^|\W)(?:return|else|then|and|or|do|in|of|yield)$/.test(before)) return true;
    if ((langId === 'lynx' || langId === 'lynroc') && text.slice(j + 1, i).includes('\n')) return true; // Elixir/Roc implicit-return JSX line
    return before.endsWith(')') && langId === 'lynz'; // Zig: if (cond) <a/> else <b/>
  }

  /** Where the last closing tag of a name starts, or -1. */
  function lastEnd(name) {
    if (!lastEnds.has(name)) lastEnds.set(name, text.lastIndexOf(`</${name}`));
    return lastEnds.get(name);
  }

  /** Dart's typed lists, sets and maps: `<int>[]`, `<int>{}`, `<Row>[]`, `<String, List<int>>{}`. But `<Card>{title}</Card>` is an element. */
  function dartCollection() {
    let j = i + 1;
    for (let open = 1; open > 0; j++) {
      if (j > i + 400 || !/[\w$.,?<>()\s]/.test(text[j] || '"')) return false; // an attribute, or no `>` at all
      if (text[j] === '<') open++;
      else if (text[j] === '>') open--;
    }
    const types = text.slice(i + 1, j - 1).trim();
    const after = /^\s*(\[[^\]<]*\]\s*<\/|\{\s*\}|[[{])/.exec(text.slice(j, j + 200));
    if (!after) return false;
    if (/[,<?(]/.test(types) || DART_TYPES.has(types)) return true;
    return /^[\w$]*\.?_?[A-Z][\w$]*$/.test(types) && (after[1] === '[' || (after[1].endsWith('}') && !(lastEnd(types) > j)));
  }

  function codeUntil(opener, closer, oneLine = false) {
    let open = 1;
    while (i < n) {
      const c = text[i];
      if (oneLine && c === '\n') return;
      if (literal()) continue;
      if (c === opener) open++;
      else if (c === closer && --open === 0) { i++; return; }
      i++;
    }
  }

  function codeUntilBrace(oneLine = false) {
    deep++;
    codeInBraces(oneLine);
    deep--;
  }

  function codeInBraces(oneLine) {
    let open = 1;
    while (i < n) {
      const c = text[i];
      if (oneLine && c === '\n') return;
      if (literal()) continue;
      if (c === '{') open++;
      else if (c === '}' && --open === 0) { i++; return; }
      else if (c === '<' && depth < 400 && startsElement()) { element(); continue; }
      i++;
    }
  }

  function element() {
    depth++;
    const start = i++;
    const nameAt = i;
    while (i < n && isName(text[i])) i++;
    const tag = { name: text.slice(nameAt, i), start, nameEnd: i, end: i, indent: indentAt(start) };
    fill(start, i, TAG);
    tags.push(tag);
    const finish = () => { depth--; };
    for (;;) { // attributes
      if (i >= n) return finish();
      const c = text[i];
      if (c === '{') { i++; codeUntilBrace(); continue; }
      if (c === '"' || c === "'") {
        const end = text.indexOf(c, i + 1);
        const to = end < 0 ? n : end + 1;
        fill(i, to, LITERAL);
        i = to;
        continue;
      }
      if (c === '/' && text[i + 1] === '>') { fill(i, i + 2, TAG); i += 2; tag.end = i; return finish(); }
      if (c === '>') { kinds[i++] = TAG; break; }
      if (c === '<' || c === '}') { unclosed.push(Object.assign(tag, { unfinished: true })); return finish(); }
      kinds[i++] = TAG;
    }
    tag.end = i;
    if (VOID_TAGS.has(tag.name)) return finish();
    stack.push(tag);
    const giveUp = () => { stack.pop(); unclosed.push(tag); finish(); };
    while (i < n) { // children
      const c = text[i];
      if (c === '{') { i++; codeUntilBrace(); continue; }
      if (c === '}' && (langId !== 'lynmojo' || deep)) return giveUp(); // Lyn Mojo takes a } as text, unless a { is open around the markup
      if (c !== '<') { kinds[i++] = TEXT; continue; }
      if (text.startsWith('<!--', i)) {
        const end = text.indexOf('-->', i);
        const to = end < 0 ? n : end + 3;
        fill(i, to, LITERAL);
        i = to;
        continue;
      }
      if (text[i + 1] !== '/') {
        if (/[A-Za-z>]/.test(text[i + 1] || '') && text[i - 1] !== '<' && depth < 400) element();
        else kinds[i++] = TEXT;
        continue;
      }
      const close = /^<\/\s*([\w.:-]*)\s*>?/.exec(text.slice(i, i + 200));
      const indent = indentAt(i);
      const outer = stack.slice(0, -1).some((t) => t.name === close[1] && (!byIndent || indent < 0 || t.indent === indent));
      const misaligned = byIndent && indent >= 0 && tag.indent >= 0 && indent !== tag.indent && outer;
      if (close[1] !== tag.name || misaligned) {
        if (outer || stack.slice(0, -1).some((t) => t.name === close[1])) return giveUp(); // an outer element's end: this one never got its own
        stray.push({ name: close[1], start: i, end: i + close[0].length });
        fill(i, i + close[0].length, TAG);
        i += close[0].length;
        continue;
      }
      fill(i, i + close[0].length, TAG);
      tag.close = i;
      i += close[0].length;
      stack.pop();
      return finish();
    }
    return giveUp();
  }

  while (i < n) {
    if (literal()) continue;
    if (text[i] === '<' && startsElement()) { element(); continue; }
    i++;
  }
  let code = '';
  let from = 0;
  for (let j = 0; j <= n; j++) {
    if (j < n && (kinds[j] === CODE || text[j] === '\n')) continue;
    code += text.slice(from, j) + (j < n ? ' ' : '');
    from = j + 1;
  }
  if (langId === 'lynmojo') stray.push(...mojo.tagsInCode(code));
  return { kinds, code, tags, unclosed, stray, holes };
}

/**
 * The tags to blame for markup that doesn't nest: elements that were never closed, and closing tags that close
 * nothing. When several elements share a name, indentation decides which one lacks its end.
 * @returns {Array<{name: string, start: number, end: number, kind: 'unclosed'|'stray'|'unfinished'|'outside'}>}
 */
function tagProblems(langId, text) {
  let res = scan(langId, text);
  if (res.unclosed.length + res.stray.length === 0) return [];
  const aligned = scan(langId, text, true);
  if (aligned.unclosed.length + aligned.stray.length > 0) res = aligned;
  return [
    ...res.unclosed.map((t) => ({ name: t.name, start: t.start, end: t.unfinished ? t.nameEnd : t.end, kind: t.unfinished ? 'unfinished' : 'unclosed' })),
    ...res.stray.map((t) => ({ name: t.name, start: t.start, end: t.end, kind: t.outside ? 'outside' : 'stray' })),
  ].sort((a, b) => a.start - b.start);
}

function matchClose(code, at, open, close) {
  let d = 0;
  for (let i = at; i < code.length; i++) {
    if (code[i] === open) d++;
    else if (code[i] === close && --d === 0) return i;
  }
  return -1;
}

function bodyEnd(spec, text, code, declStart, after) {
  if (spec.body === 'brace') {
    for (let i = after, depth = 0; i < code.length; i++) {
      if (code[i] === '(' || code[i] === '[') depth++;
      else if (code[i] === ')' || code[i] === ']') depth--;
      else if (code[i] === ';' && depth <= 0) return i + 1; // an expression body, or a declaration without one; not in `-> [u8; 32] {`
      if (code[i] === '{') {
        // Markup is blanked out in `code`, its braces are not: they come in pairs there too.
        const end = matchClose(code, i, '{', '}');
        return end < 0 ? text.length : end + 1;
      }
    }
    return text.length;
  }
  if (spec.body === 'dot') {
    for (let i = after; i < code.length; i++) {
      if (code[i] === '.' && !/\d/.test(code[i - 1] || '') && (i + 1 >= code.length || /[\s%]/.test(code[i + 1]))) return i + 1;
    }
    return text.length;
  }
  if (spec.body === 'ocaml') {
    const rest = code.slice(after);
    const indent = declStart - (code.lastIndexOf('\n', declStart - 1) + 1); // more than 0 in a `module X = struct`
    const m = (indent ? new RegExp(String.raw`\n[ \t]{0,${indent}}(?:let|and|type|module|open|exception|external|include|end)\b`) : /\n(?:let|and|type|module|open|exception|external|include)\b/).exec(rest);
    return m ? after + m.index : text.length;
  }
  if (spec.body === 'cobol') {
    const rest = code.slice(after);
    const m = /\bEND\s+PROGRAM\b/i.exec(rest);
    return m ? after + m.index + m[0].length : text.length;
  }
  if (spec.body === 'pascal') {
    const rest = code.slice(after);
    const m = /\nend\s*;/i.exec(rest);
    return m ? after + m.index + m[0].length : text.length;
  }
  if (spec.body === 'roc') {
    let i = after;
    while (i < text.length && /[ \t]/.test(text[i])) i++;
    if (text[i] === '{') {
      const end = matchClose(code, i, '{', '}');
      return end < 0 ? text.length : end + 1;
    }
  }
  const lineStart = text.lastIndexOf('\n', declStart - 1) + 1;
  const indent = /^[ \t]*/.exec(text.slice(lineStart))[0].length;
  let at = text.indexOf('\n', after);
  while (at >= 0 && at < text.length) {
    const next = text.indexOf('\n', at + 1);
    const line = code.slice(at + 1, next < 0 ? undefined : next);
    const raw = text.slice(at + 1, next < 0 ? undefined : next);
    if (line.trim() !== '' && /^[ \t]*/.exec(raw)[0].length <= indent) return /^\s*end\b/.test(raw) ? (next < 0 ? text.length : next) : at;
    if (next < 0) break;
    at = next;
  }
  return text.length;
}

/**
 * Where the head of a function in Go or Gleam ends: before the `{` of its body, or with its line when it has none, as
 * `@external(...) fn now() -> Int`. A type can have braces too: `func Rows() []map[string]interface{} {`.
 */
function headEnd(code, after) {
  let depth = 0;
  for (let i = after; i < code.length; i++) {
    const c = code[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === '{') {
      if (!/\b(?:interface|struct)\s*$/.test(code.slice(Math.max(after, i - 20), i))) return { at: i, body: true };
      const close = matchClose(code, i, '{', '}');
      if (close < 0) break;
      i = close;
    } else if (c === '\n' && depth <= 0) return { at: i, body: false };
  }
  return { at: code.length, body: false };
}

/** The last line with something on it before an offset, when the offset is on a line of its own. */
function lineAbove(text, at) {
  let end = at;
  while (end > 0 && /\s/.test(text[end - 1])) end--;
  return text.slice(end, at).includes('\n') ? text.slice(text.lastIndexOf('\n', end - 1) + 1, end) : '';
}

/** The comment right above a declaration (attributes and decorators may stand between), or a Python docstring. */
function docAbove(spec, lines, line, langId) {
  if (langId === 'lynpy') {
    for (let i = line; i < Math.min(lines.length, line + 12); i++) {
      const m = /^\s*(?:"""|''')(.*)/.exec(lines[i]);
      if (m) return m[1].replace(/(?:"""|''')\s*$/, '').trim();
      if (i > line && !/[),:]\s*$/.test(lines[i - 1])) break;
    }
  }
  const out = [];
  for (let i = line - 1; i >= 0 && out.length < 12; i--) {
    const t = lines[i].trim();
    if (/^(?:@\w|\[\w|\[@@|#\[|\/\/lyn:|\/\/\s*@|#\s*@|--\s*@|\*>\s*@|-(?:module|export|page|layout|component|route|admin|permission|auth|service|rate_limit|middleware)\b)/.test(t) && out.length === 0) continue;
    if (langId === 'lyncb' && /^(?:IDENTIFICATION|ENVIRONMENT|DATA)\s+DIVISION\b/i.test(t) && out.length === 0) continue;
    if (langId === 'lynroc' && /^[A-Za-z_]\w*!?\s*:/.test(t) && out.length === 0) continue;
    const m = /^(?:\/\/\/?|\/\*\*?|\*\/|\*|##?(?!\[)|--(?!\[)|%+|\(\*|\*>)\s?(.*)$/.exec(t);
    if (!m
      || (t.startsWith('#') && !spec.line.includes('#'))
      || (t.startsWith('--') && !spec.line.includes('--'))
      || (t.startsWith('%') && !spec.line.includes('%'))
      || (t.startsWith('*>') && !spec.line.includes('*>'))
      || (t.startsWith('(*') && !(spec.block && spec.block[0] === '(*'))) break;
    out.unshift(m[1].replace(/(?:\*\/|\*\))\s*$/, '').replace(/<\/?(?:summary|para|c)>/g, ''));
  }
  return out.join('\n').trim();
}

/** Parameter names (with their types where the language writes them) in a parameter list. */
function parseParams(style, list, offset, keywords = keywordsOf('')) {
  const out = [];
  if (style.startsWith('pattern:')) return patternNames(style.slice(8), list, offset, keywords);
  if (style === 'space') {
    for (const m of list.matchAll(/\b(?<name>[A-Za-z_]\w*)\b/g)) {
      const name = m.groups.name;
      if (!keywords.has(name) && name !== '_') out.push({ name, type: '', start: offset + m.index });
    }
    return out;
  }
  if (style === 'ocaml') { // `x`, `~x`, `~x:y`, `?(x = 1)`, `(x : t)`, `(a, b)`, `()`
    for (let i = 0; i < list.length; i++) {
      const label = /^[~?]([a-z_][\w']*)(:?)/.exec(list.slice(i, i + 80));
      if (label && !label[2]) out.push({ name: label[1], type: '', start: offset + i + 1 });
      if (label) {
        i += label[0].length - 1;
        const bound = label[2] && /^[a-z_][\w']*/.exec(list.slice(i + 1, i + 80)); // `~employee:who`: the caller writes employee, the function who
        if (bound) { out.push({ name: bound[0], label: label[1], type: '', start: offset + i + 1 }); i += bound[0].length; }
      } else if ('([{'.includes(list[i])) {
        const end = matchClose(list, i, list[i], { '(': ')', '[': ']', '{': '}' }[list[i]]);
        const inner = list.slice(i + 1, end < 0 ? undefined : end);
        const one = /^\s*(?<name>[a-z_][\w']*)\s*(?::(?<type>[^=]*))?(?:=[\s\S]*)?$/.exec(inner);
        if (one) { if (one.groups.name !== '_') out.push({ name: one.groups.name, type: (one.groups.type || '').trim(), start: offset + i + 1 + inner.indexOf(one.groups.name) }); } else out.push(...patternNames('lyno', inner, offset + i + 1, keywords));
        i += inner.length + 1;
      } else if (/[\w']/.test(list[i])) {
        const word = /^[\w']+/.exec(list.slice(i))[0];
        if (/^[a-z_]/.test(word) && word !== '_' && !keywords.has(word)) out.push({ name: word, type: '', start: offset + i });
        i += word.length - 1;
      }
    }
    return out;
  }
  if (style === 'tcl') { // `a c:int {b 1} {d:string x}`: a name, with a type in a page, and in braces with its default
    for (let i = 0; i < list.length; i++) {
      if (/\s/.test(list[i])) continue;
      const end = list[i] === '{' ? matchClose(list, i, '{', '}') : i + /^\S+/.exec(list.slice(i))[0].length - 1;
      const m = /^\{?\s*(?<name>[A-Za-z_]\w*)(?::(?<type>[\w:]+))?/.exec(list.slice(i, end < 0 ? undefined : end + 1));
      if (m) out.push({ name: m.groups.name, type: m.groups.type || '', start: offset + i + m[0].indexOf(m.groups.name) });
      if (end < 0) break;
      i = end;
    }
    return out;
  }
  if (style === 'pascal') {
    let segOff = 0;
    for (const seg of list.split(';')) {
      const colonIdx = seg.indexOf(':');
      const namesPart = colonIdx >= 0 ? seg.slice(0, colonIdx) : seg;
      const typePart = colonIdx >= 0 ? seg.slice(colonIdx + 1).replace(/=.*$/, '').trim() : '';
      const cleaned = namesPart.replace(/^\s*(?:const|var|out)\s+/i, (m) => ' '.repeat(m.length));
      for (const m of cleaned.matchAll(/\b(?<name>[A-Za-z_]\w*)\b/g)) {
        const name = m.groups.name;
        if (!keywords.has(name.toLowerCase()) && name !== '_') out.push({ name, type: typePart, start: offset + segOff + m.index });
      }
      segOff += seg.length + 1;
    }
    return out;
  }
  if (style === 'typed') { // Dart's named and optional parameters stand in one pair of brackets: `(String a, {int b = 0, int c = 0})`
    const open = /(?:^|,)\s*[{[]/.exec(list);
    const at = open ? open.index + open[0].length - 1 : -1;
    const end = open ? matchClose(list, at, list[at], list[at] === '{' ? '}' : ']') : -1;
    if (end > 0 && /^[\s,]*$/.test(list.slice(end + 1))) list = `${list.slice(0, at)} ${list.slice(at + 1, end)} ${list.slice(end + 1)}`;
  }
  let d = 0;
  let from = 0;
  for (let i = 0; i <= list.length; i++) {
    const c = list[i];
    if (c !== undefined && '<([{'.includes(c)) d++;
    else if (c !== undefined && '>)]}'.includes(c)) d--;
    if (i < list.length && !(c === ',' && d <= 0)) continue;
    let part = list.slice(from, i);
    let leadShift = 0;
    if (style === 'typed') {
      const stripped = part.replace(/^[\s{\[]+/, '');
      leadShift = part.length - stripped.length;
      part = stripped.replace(/[\s}\]]+$/, '');
    }
    const m = style === 'typed' ? /^(?:(?:required|final|const)\s+)*(?<type>.*?[\s\])>?*&])??(?<name>[A-Za-z_]\w*)\s*(?:=.*)?$/s.exec(part.trimEnd())
      : style === 'php' ? /^(?<type>[^$]*?)&?(?:\.\.\.)?(?<name>\$\w+)/.exec(part)
        : style === 'go' ? /^\s*(?<name>[A-Za-z_]\w*)(?:\s+(?<type>\S.*))?$/s.exec(part)
          : style === 'swift' ? /^\s*(?:(?:_|[A-Za-z_]\w*)\s+)?(?<name>[A-Za-z_]\w*)(?:\s*:\s*(?<type>[^=]+))?/.exec(part)
            : style === 'cobol' ? /^\s*(?<name>[A-Za-z][A-Za-z0-9-]*)/.exec(part)
              : /^[\s*&]*(?:(?:comptime|mut|ref)\s+)?(?<name>[$@%]?[A-Za-z_]\w*)(?:\s*:\s*(?<type>[^=\\]+))?/.exec(part);
    if (m) {
      const name = m.groups.name;
      const searchFrom = style === 'typed' || style === 'php' ? (m.groups.type || '').length
        : style === 'swift' ? m[0].lastIndexOf(name, m[0].indexOf(':') >= 0 ? m[0].indexOf(':') : m[0].length) : 0;
      const at = part.indexOf(name, Math.max(0, searchFrom));
      if (!keywords.has(name) && name !== '_') out.push({ name, type: (m.groups.type || '').trim(), start: offset + from + leadShift + Math.max(0, at) });
    }
    from = i + 1;
  }
  return out;
}

/** After the first name of a declaration, the names that follow it in the same statement, separated by commas at depth 0. */
function moreDeclarators(code, at) {
  const out = [];
  let d = 0;
  for (let i = at; i < code.length; i++) {
    const c = code[i];
    if ('([{'.includes(c)) d++;
    else if (')]}'.includes(c)) { if (--d < 0) break; }
    else if (d === 0 && c === ';') break;
    else if (d === 0 && c === ',') {
      const m = /^\s*[*&]*\s*([A-Za-z_]\w*)\s*(?=[=;,\[])/.exec(code.slice(i + 1, i + 200));
      if (m) out.push({ name: m[1], start: i + 1 + m[0].lastIndexOf(m[1]) });
    }
  }
  return out;
}

/**
 * The names a destructuring pattern binds: `(a, b)`, `Ok((id, at))`, `{:ok, value}`, `{H, M, S}`, `#(x, y)`,
 * `Point { x: px }`, `%{name: nm}`, `[first | rest]`. Not constructors, modules, atoms, field labels or calls.
 */
function patternNames(langId, list, offset, keywords) {
  const out = [];
  let text = list;
  // A guard is not part of the pattern; an OCaml or Swift type annotation names no variable.
  const guard = /\s(?:when|if)\s/.exec(text);
  if (guard && langId !== 'lyns') text = text.slice(0, guard.index);
  if (langId === 'lyno' || langId === 'lyns') text = text.replace(/:[^,()\[\]{}]*/g, (t) => ' '.repeat(t.length));
  // On a line such as `{Enum.map(items, fn item ->` or `case X of {ok, V} ->` the pattern is what follows the last opener.
  const opener = /(?:\b(?:fn|fun|function|of|with|case|do)\b|->|;)/g;
  let cut = 0;
  for (const m of text.matchAll(opener)) cut = m.index + m[0].length;
  if (cut) {
    offset += cut;
    text = text.slice(cut);
  }
  // A pattern holds no call, comparison or markup: then this was an expression (a cond test, an if), not a pattern.
  if ((langId !== 'lyns' && /(?<![.\w:#?])[a-z_]\w*[?!]?\s*\(/.test(text)) || /\.[a-z_]\w*[?!]?\s*\(/.test(langId === 'lyns' ? '' : text)
    || /=:=|==|\/=|=<|>=|!=|&&|\|\||<[A-Za-z/]|\w\s*\[|\band(?:also)?\b|\bor(?:else)?\b|\bnot\b/.test(text)
    || (langId === 'lynx' && /\bin\b/.test(text))) return out;
  const isVar = langId === 'lyne' ? /^[A-Z_]/ : /^[a-z_]/;
  for (const m of text.matchAll(/[A-Za-z_]\w*/g)) {
    const name = m[0];
    const before = text.slice(0, m.index).replace(/\s+$/, '');
    const after = text.slice(m.index + name.length).replace(/^\s+/, '');
    if (!isVar.test(name) || name === '_' || keywords.has(name)) continue;
    if (langId === 'lyne' && name.startsWith('_')) continue;
    if (/\d$/.test(text.slice(0, m.index))) continue; // the rest of a number: `0x1F`
    const prev = before.slice(-1);
    if (text[m.index - 1] === ':' || /[?#^@'$]/.test(prev) || (prev === '.' && !before.endsWith('..'))) continue; // an atom, path, macro, record, pin or member
    if (/^(?:\(|\.(?!\.)|::|!)/.test(after)) continue; // a call, a module or a path
    if (/^\{/.test(after) && langId !== 'lyne') continue; // a struct's name
    if (/^:(?![:=])/.test(after) && langId !== 'lyno') continue; // a field label: `x: px`, `name: nm`
    out.push({ name, type: '', start: offset + m.index });
  }
  return out;
}

/**
 * Where the pattern before an arrow starts, in the piece of its line that no earlier match took; -1: no pattern.
 * `whole`: the piece is the line from its first character.
 */
const ARM_START = {
  lynx: (piece, whole) => (whole && !/^fn\b/.test(piece) ? 0 : -1),
  lyngl: (piece, whole) => (whole ? 0 : -1),
  lyne: (piece, whole) => {
    const semicolon = piece.lastIndexOf(';');
    if (semicolon >= 0 || whole) return semicolon + 1;
    const of = /\bof\b/.exec(piece);
    return of ? of.index + 2 : -1;
  },
  lyno: (piece) => {
    const bar = piece.lastIndexOf('|');
    if (bar >= 0) return bar + 1;
    const word = /\b(?:with|function)\b/.exec(piece);
    return word ? word.index + word[0].length : -1;
  },
};

/**
 * The patterns before the arrows of case, receive, match and try. A regular expression has to try every length of a
 * line for this: 15 seconds for a file with a few lines of 4000 characters. Going back from each arrow takes one pass.
 */
function* beforeArrows(langId, code) {
  let done = 0; // the end of the last match
  for (let arrow = code.indexOf('->'); arrow >= 0; arrow = code.indexOf('->', arrow + 2)) {
    let end = arrow;
    if (langId === 'lyngl') { // `Ok(x) if x > 1 ->`: the guard is no pattern
      const from = Math.max(done, code.lastIndexOf('\n', arrow) + 1);
      const guard = /\bif\b/.exec(code.slice(from, arrow));
      if (guard) end = from + guard.index;
    }
    while (end > 0 && /\s/.test(code[end - 1])) end--;
    const line = code.lastIndexOf('\n', end - 1) + 1;
    const from = Math.max(done, line);
    const at = end > from ? ARM_START[langId](code.slice(from, end), line >= done) : -1;
    if (at >= 0) {
      const names = code.slice(from + at, end);
      yield { index: from + at, 0: names, groups: { names } };
    } else if (langId === 'lyno' || code.lastIndexOf('\n', arrow) + 1 < Math.max(done, end)) continue;
    done = arrow + 2;
  }
}

/** The lines of a `var ( ... )` block in a Go function, up to its first parenthesis. */
function* goVarBlocks(code) {
  const line = /^[ \t]*(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)(?:\s+(?<type>[^\s=]+))?/gm;
  let done = 0;
  for (const block of code.matchAll(/^[ \t]+var\s*\(\s*?\n/gm)) {
    const from = block.index + block[0].length;
    const paren = code.slice(from).search(/[()]/);
    const last = paren < 0 ? code.length : from + paren;
    line.lastIndex = Math.max(from, done);
    for (let m = line.exec(code); m && m.index <= last; m = line.exec(code)) {
      yield m;
      done = line.lastIndex;
    }
  }
}

/** Each name of the lists that a pattern finds: `first, last` in `var first, last string`, in Python also `first = last =`. */
function* eachName(code, pattern) {
  for (const m of code.matchAll(pattern)) {
    for (const n of m[0].matchAll(/[A-Za-z_]\w*/g)) if (n[0] !== '_') yield { index: m.index + n.index, 0: n[0], nameAt: m.index + n.index, groups: { name: n[0] } };
  }
}

/** The names in a Go file's `const ( ... )`, `var ( ... )` and `type ( ... )`. */
function* goBlocks(code, keyword) {
  for (const block of code.matchAll(new RegExp(String.raw`^(?:${keyword})\s*\(`, 'gm'))) {
    const from = block.index + block[0].length;
    const end = matchClose(code, from - 1, '(', ')');
    let depth = 0;
    for (const line of code.slice(from, end < 0 ? undefined : end).matchAll(/[^\n]*\n?/g)) {
      if (!depth) {
        const names = /^[ \t]*([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)/.exec(line[0]);
        for (const n of names ? names[1].matchAll(/\w+/g) : []) {
          if (n[0] === '_') continue;
          const at = from + line.index + names[0].length - names[1].length + n.index;
          yield { index: at, 0: code.slice(at, from + line.index + line[0].length).trimEnd(), nameAt: at, groups: { name: n[0] } };
        }
      }
      for (const c of line[0]) if ('({['.includes(c)) depth++; else if (')}]'.includes(c)) depth--;
    }
  }
}

/** The names in Pascal's `const` and `var`: `PER_PAGE = 15;`, `Days: array[1..7] of string = (...);`, `A, B: Integer;`. */
function* pascalNames(code) {
  let open = 0; // brackets: a parameter can start a line with `const` too
  let from = 0;
  for (const m of code.matchAll(/^[ \t]*(?:const|var|threadvar|resourcestring)\b/gim)) {
    for (; from < m.index; from++) if (code[from] === '(') open++; else if (code[from] === ')') open--;
    if (open) continue;
    const next = /\s*(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*(?::(?<type>[^=;()]*))?(?<end>[=;])/y;
    next.lastIndex = m.index + m[0].length;
    for (let one = next.exec(code); one && (one.groups.type || one.groups.end === '='); one = next.exec(code)) {
      for (const n of one.groups.names.matchAll(/\w+/g)) {
        const at = one.index + one[0].indexOf(one.groups.names) + n.index;
        yield { index: at, 0: n[0], nameAt: at, groups: { name: n[0], type: one.groups.type || '' } };
      }
      let i = next.lastIndex - 1;
      for (let depth = 0; i < code.length && (depth || code[i] !== ';'); i++) if (code[i] === '(') depth++; else if (code[i] === ')') depth--;
      next.lastIndex = i + 1;
    }
  }
}

/** Where a Pascal record or class ends; `at` is behind that word. `TBoard = class;` only says that there will be one. */
function pascalTypeEnd(code, at) {
  const short = /^(?:\s*\([^)]*\))?\s*(?:of\b[^;]*)?;/i.exec(code.slice(at, at + 300));
  if (short) return at + short[0].length;
  let depth = 1;
  for (const m of code.slice(at).matchAll(/\b(?:record|end)\b|[=:]\s*(?:packed\s+)?(?:class|object|interface)\b/gi)) {
    depth += /^end$/i.test(m[0]) ? -1 : 1;
    if (!depth) return at + m.index + m[0].length;
  }
  return code.length;
}

/** The heads of Erlang's functions, on one line or on several: `find(#row{id = Id},\n     Limit) when Limit > 0 ->`. */
function* erlangHeads(code) {
  let done = 0;
  for (const m of code.matchAll(/^(?<space>[ \t]*)(?<name>[A-Za-z_]\w*)[ \t]*\(/gm)) {
    if (m.index < done && m.groups.space) continue; // `is_map(Row)` on a line of its own in a guard
    const from = m.index + m[0].length - 1;
    const rest = code.slice(from, from + 4000);
    const close = matchClose(rest, 0, '(', ')');
    const arrow = close > 0 && /^\s*(?:->|when\b[\s\S]*?->)/.exec(rest.slice(close + 1));
    if (!arrow) continue;
    done = from + close + 1 + arrow[0].length;
    yield m;
  }
}

/** Rust's functions; their type parameters can hold brackets of all kinds: `fn map<T, F: Fn(T) -> Vec<T>>(list: &[T], f: F)`. */
function* rustFunctions(code) {
  for (const m of code.matchAll(/\b(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?fn\s+(?<name>\w+)\s*(?=[<(])/g)) {
    let i = m.index + m[0].length;
    for (let depth = 0; code[i] === '<' || depth; i++) {
      if (i >= code.length || code[i] === '{' || code[i] === ';') break;
      if (code[i] === '<') depth++;
      else if (code[i] === '>' && code[i - 1] !== '-') depth--;
    }
    while (/\s/.test(code[i] || '')) i++;
    if (code[i] === '(') yield { index: m.index, 0: code.slice(m.index, i + 1), nameAt: m.index + m[0].indexOf(m.groups.name, m[0].indexOf('fn') + 2), groups: m.groups };
  }
}

/**
 * The declarations in one file. Positions are offsets; `from`/`to` is the range in which a local name is visible.
 * `home`: the folder the names of modules start from, and what is in front of them. `light`: without the names inside
 * functions, for files nobody types in.
 * @returns {{symbols: Array<object>, modules: Array<object>, links: Array<object>, scan: object, text: string, pkg: string}}
 */
function indexText(langId, text, file = '', { home = { root: '', before: [] }, light = false } = {}) {
  const spec = SPECS[langId];
  const KEYWORDS = keywordsOf(langId);
  const page = !file || isPage(langId, file);
  const scanned = scan(langId, text, false, page || !MODULES[langId]); // a .rs or .gleam file has no markup
  const { code } = scanned;
  const lines = text.split('\n');
  const lineStarts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') lineStarts.push(i + 1);
  const lineAt = (at) => {
    let lo = 0;
    let hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= at) lo = mid; else hi = mid - 1;
    }
    return lo;
  };
  const symbols = [];
  const add = (s) => {
    const line = lineAt(s.start);
    symbols.push(Object.assign({ file, line, col: s.start - lineStarts[line], type: '', owner: '', lines }, s));
    return symbols[symbols.length - 1];
  };
  const groupStart = (m, name) => (m.indices ? m.indices.groups[name][0] : (name === 'name' && m.nameAt) || m.index + m[0].lastIndexOf(m.groups[name]));
  const matches = (entry) => (entry.find ? entry.find(code) : code.matchAll(entry.re || entry));

  const classes = [];
  for (const entry of spec.classes || []) {
    for (const m of matches(entry)) {
      const start = groupStart(m, 'name');
      const decl = m.index + m[0].length - m[0].trimStart().length;
      const line = (langId === 'lyng' && /^[^\n{]*(?=\n|$)/.exec(code.slice(decl, decl + 2000))) // `type Render func(Node) string` has no body
        || (langId === 'lyngl' && /^[^\n]*?\btype\s+\w+\b[ \t]*(?:\([^()]*\))?(?!\s*[{(])[^\n]*/.exec(code.slice(decl, decl + 2000))); // nor has `type Env` or `type Row = List(String)`
      const to = langId === 'lynp' ? text.length : langId === 'lynpa' ? pascalTypeEnd(code, m.index + m[0].length) : line ? decl + line[0].length : bodyEnd(spec, text, code, decl, langId === 'lyng' ? decl : m.index + m[0].length);
      classes.push(add({ name: m.groups.name, kind: 'class', start, decl, to }));
      if (langId === 'lyncpp' && code[to - 1] === ';') classes[classes.length - 1].body = false; // `class Store;`
    }
  }
  if (langId === 'lynmojo') {
    for (const c of classes) c.doc = mojo.docstring(text, c.start + /^[^\n]*/.exec(code.slice(c.start))[0].trimEnd().length) || docAbove(spec, lines, c.line, langId);
  }
  if (langId === 'lynp') classes.forEach((c, k) => { if (classes[k + 1]) c.to = classes[k + 1].decl; });
  const ownerAt = (at) => {
    let best = null;
    for (const c of classes) if (c.start < at && at < c.to && (!best || c.start > best.start)) best = c;
    return best ? best.name : '';
  };

  const dotted = langId === 'lyng' && lynDotImport(text);
  const locals = new Set(); // where names stand that are taken
  const functions = [];
  const bodies = langId === 'lynpa' ? Math.max(0, code.search(/^[ \t]*implementation\b/im)) : 0; // of a Pascal unit; before it stand the heads
  for (const entry of spec.functions) {
    for (const m of matches(entry)) {
      if (ownWordsOf(langId).has(m.groups.name) || /^(?:return|new|else|throw|if|for|while|switch|catch|await|yield)\b/.test((m.groups.type || ''))) continue;
      const decl = m.index + m[0].length - m[0].trimStart().length;
      let after = m.index + m[0].length;
      let params = [];
      let paramText = '';
      if (m.groups.rawparams !== undefined) {
        const rpOff = m.listAt ?? m.index + m[0].lastIndexOf(m.groups.rawparams);
        paramText = text.slice(rpOff, rpOff + m.groups.rawparams.length).replace(/\s+/g, ' ').trim();
        params = parseParams(spec.params, m.groups.rawparams, rpOff, KEYWORDS);
      } else {
        const paren = code[after - 1] === '(' ? after - 1 : /^\s*\(/.test(code.slice(after, after + 20)) ? code.indexOf('(', after) : -1;
        if (paren >= 0) {
          const end = matchClose(code, paren, '(', ')');
          if (end > 0) {
            paramText = text.slice(paren + 1, end).replace(/\s+/g, ' ').trim();
            params = langId === 'lynmojo' ? mojo.parameters(code.slice(paren + 1, end), paren + 1)
              : parseParams(spec.params, code.slice(paren + 1, end), paren + 1, KEYWORDS);
            after = end + 1;
          }
        }
      }
      if (m.groups.self) params.push({ name: m.groups.self, type: m.groups.owner, start: m.index + m[0].indexOf(m.groups.self, m[0].indexOf('(')) }); // Go: `func (s *Store) Find(id int)`
      const semicolon = langId === 'lynpa' ? (m[0].endsWith(';') ? after - 1 : (code.indexOf(';', after) + 1 || after + 1) - 1) : -1;
      const head = langId === 'lynpa' && (decl < bodies || (!m.groups.owner && ownerAt(m.index + m[0].length) !== '') || /^\s*forward\s*;/i.test(code.slice(semicolon + 1, semicolon + 60)));
      const line = langId === 'lyng' || langId === 'lyngl' ? headEnd(code, after) : null;
      const to = head ? semicolon + 1 : line && !line.body ? line.at : bodyEnd(spec, text, code, decl, line ? line.at : after);
      let sigEnd = (spec.body === 'indent' || spec.body === 'ocaml' || spec.body === 'cobol' || spec.body === 'roc') ? after
        : spec.body === 'pascal' ? semicolon
          : spec.body === 'dot' ? after + Math.max(0, code.slice(after, to).indexOf('->'))
            : code.slice(after, to).replace(/\[[^\][{}]*\]/g, (t) => ' '.repeat(t.length)).search(/[{;]|=>/);
      if (line) sigEnd = line.at;
      else if (spec.body === 'brace') sigEnd = sigEnd < 0 ? after : after + sigEnd;
      else if (langId === 'lynpy' || langId === 'lynmojo') sigEnd = Math.max(after, code.indexOf(':', after));
      const start = langId === 'lynroc' ? decl : groupStart(m, 'name');
      const erlComp = langId === 'lyne' && /^-(?:component|page)\b/.test(lineAbove(text, decl));
      const component = (/^[A-Z]/.test(m.groups.name) || erlComp) && (langId !== 'lyng' || /\blyn\.Node\b/.test(text.slice(after, sigEnd)) || (dotted && /(?:^|\))\s*Node\s*$/.test(text.slice(after, sigEnd))))
        && page;
      const fn = add({
        name: m.groups.name, kind: component ? 'component' : 'function', start, decl, bodyFrom: after, to,
        type: m.groups.type || '', owner: m.groups.owner || ownerAt(start), params: paramText,
        signature: text.slice(decl, sigEnd).replace(/\s+/g, ' ').trim(), doc: docAbove(spec, lines, lineAt(decl), langId),
      });
      if (head || (line && !line.body) || (/^lync(?:pp)?$/.test(langId) && code[to - 1] === ';')) fn.body = false; // `int find(int id);`
      functions.push(fn);
      if (langId === 'lynmojo') {
        const above = mojo.decorators(lines, lineAt(decl));
        const page = above.some((d) => /^(?:component|page|layout|not_found)$/.test(d)) && (!file || isPage('lynmojo', file));
        Object.assign(fn, { kind: page ? 'component' : 'function', tag: page ? mojo.tagName(fn.name) : '', reusable: above.includes('component') });
        fn.signature = fn.signature.replace(/([(\[]) /g, '$1').replace(/,? ([)\]])/g, '$1');
        fn.doc = mojo.docstring(text, sigEnd) || fn.doc;
        if (m.groups.comptime) params.push(...mojo.parameters(m.groups.comptime.slice(1, -1), m.indices.groups.comptime[0] + 1));
      }
      for (const p of params) {
        locals.add(p.start);
        if (!light) add({ name: p.name, kind: 'parameter', type: p.type, start: p.start, from: decl, to });
      }
    }
  }
  const within = (at) => functions.filter((f) => f.bodyFrom <= at && at < f.to);

  for (const kind of ['fields', 'consts']) {
    for (const entry of spec[kind] || []) {
      for (const m of matches(entry)) {
        const start = groupStart(m, 'name');
        if (KEYWORDS.has(m.groups.name) || locals.has(start) || within(start).length || symbols.some((s) => s.start === start)) continue;
        const line = lineAt(start);
        add({ name: m.groups.name, kind: 'field', type: (m.groups.type || '').trim(), start, owner: ownerAt(start), doc: docAbove(spec, lines, line, langId) });
      }
    }
  }

  for (const s of symbols) locals.add(s.start);
  const addNames = (m, scopeFns, first, as) => {
    const base = groupStart(m, 'names');
    const style = as ? (as === 'pattern' ? `pattern:${langId}` : as)
      : m.groups.names.includes('$') && langId === 'lyn' ? 'php'
      : langId === 'lyng' ? 'go'
        : langId === 'lyncb' ? 'cobol'
          : langId === 'lyncpp' ? 'typed'
            : (langId === 'lyno' && !m.groups.names.includes(',')) ? 'space' : 'plain';
    const inner = m.groups.names.replace(/^\(/, ' ').replace(/\)$/, ' ');
    for (const p of parseParams(style, inner, base, KEYWORDS)) {
      if (locals.has(p.start) || p.name === '_') continue;
      // In languages without a declaration keyword a later `x = ...`, also in a nested handler, sets the same name.
      const scope = first ? scopeFns[0] : scopeFns[scopeFns.length - 1];
      if (first && symbols.some((s) => s.name === p.name && s.from !== undefined && s.from >= scope.decl && s.to <= scope.to && s.start < p.start && s.kind !== 'lambda')) continue;
      locals.add(p.start);
      add({ name: p.name, kind: 'variable', type: (m.groups.type || p.type || '').trim(), start: p.start, from: scope.decl, to: scope.to });
    }
  };
  for (const entry of light ? [] : spec.vars) {
    const { first, style, multi } = entry;
    for (const m of matches(entry)) {
      const fns = within(groupStart(m, 'names'));
      if (fns.length && !KEYWORDS.has(m.groups.names.trim()) && !/^(?:return|new|else|throw|await|yield)\b/.test(m.groups.type || '')) {
        addNames(m, fns, first, style);
        if (multi) {
          // `int a = 1, b = 2;` and `char *x = NULL, *y = NULL;`: the other names of the same statement
          const scope = fns[fns.length - 1];
          for (const d of moreDeclarators(code, m.index + m[0].length)) {
            if (locals.has(d.start) || KEYWORDS.has(d.name)) continue;
            locals.add(d.start);
            add({ name: d.name, kind: 'variable', type: (m.groups.type || '').trim(), start: d.start, from: scope.decl, to: scope.to });
          }
        }
      }
    }
  }
  // Names a block declares without writing them: Swift's `catch { ... error ... }`
  for (const { re, name, type } of (!light && spec.implicit) || []) {
    for (const m of code.matchAll(re)) {
      const open = m.index + m[0].length - 1;
      const close = matchClose(code, open, '{', '}');
      if (close > 0 && within(m.index).length) add({ name, kind: 'variable', type, start: m.index, from: open, to: close });
    }
  }
  for (const entry of light ? [] : spec.inner) {
    const { style } = entry;
    for (const m of matches(entry)) {
      const fns = within(groupStart(m, 'names'));
      if (!fns.length) continue;
      const before = symbols.length;
      addNames(m, fns, false, style);
      for (const s of symbols.slice(before)) s.kind = 'lambda';
    }
  }
  if (langId === 'lynmojo') for (const n of mojo.localNames(code, text, functions)) add(n);
  const pkg = langId === 'lyng' ? (/^package\s+(\w+)/m.exec(code) || [])[1] || '' : '';
  const doc = { langId, symbols, scan: scanned, text, pkg, file, lines, module: langId === 'lynmojo' ? mojo.moduleOf(file) : '', modules: [], links: [], refs: [] };
  if (MODULES[langId]) readModules(langId, doc, code, { add, lineAt, home });
  return doc;
}

// ---- Modules ---------------------------------------------------------------------------------------------------------

/**
 * In these languages a name belongs to a file, a unit, a package or a namespace, not only to a class. `sep` stands
 * between a module's name and a name in it. `bound`: a file can name only the modules it imports. `fold`: capital and
 * small letters are the same.
 */
const MODULES = {
  lyng: { sep: '.', bound: true },
  lynpy: { sep: '.', bound: true },
  lynd: { sep: '.', bound: true },
  lyngl: { sep: '.', bound: true },
  lyno: { sep: '.' },
  lynroc: { sep: '.' },
  lynpa: { sep: '.', fold: true },
  lyne: { sep: ':' },
  lyncpp: { sep: '::' },
  lynrs: { sep: '::' },
  lynt: { sep: '::' },
};

/** Languages in which a file can have modules in it: `namespace a { ... }`, `mod a { ... }`, `module A = struct ... end`. */
const IN_FILES = new Set(['lyno', 'lyncpp', 'lynrs', 'lynt']);

const keyOf = (parts) => parts.join('/');
const capital = (word) => word.slice(0, 1).toUpperCase() + word.slice(1);
/** A path and the ones it is in: `a::b` -> `a::b`, `a`, and the top. */
const outward = (parts) => parts.map((_, i) => parts.slice(0, parts.length - i)).concat([[]]);

/** The comment a file starts with, which says what the module is for. Lines that name the file or switch something on may come first. */
function headDoc(spec, lines) {
  const out = [];
  let block = false;
  for (let i = 0; i < Math.min(lines.length, 60) && out.length < 12; i++) {
    let t = lines[i].trim();
    if (!block && !out.length && (t === '' || /^(?:#!|\{\$|#pragma\b|(?:#|\/\/|%+|--)\s*@\w|-module\b|(?:unit|module|package|library|import|open|use|from)\b)/i.test(t))) continue;
    const mark = spec.line.find((m) => t.startsWith(m));
    const opener = [...(spec.block ? [spec.block[0]] : []), ...(spec.triple || [])].find((m) => t.startsWith(m));
    if (!block && opener && !(mark && mark.length > opener.length)) {
      block = true;
      t = t.slice(opener.length).replace(/^\*+/, '');
    } else if (!block) {
      if (!mark) break;
      t = t.replace(/^(?:[%#\/!*-])+/, '');
    }
    const close = block ? /\*+\/|\*\)|"""|'''/.exec(t) : null;
    if (close) t = t.slice(0, close.index);
    t = t.replace(/^\s*\*?\s?/, '').trimEnd();
    if (/\w/.test(t) || (out.length && t === '' && block)) out.push(t);
    if (close) break;
  }
  return out.join('\n').trim();
}

/** Code between `<` and its `>`, taken out: `Store<'a, T>` -> `Store`. */
function withoutAngles(code) {
  let out = '';
  let depth = 0;
  for (let i = 0; i < code.length; i++) {
    if (code[i] === '<') depth++;
    if (!depth) out += code[i];
    if (code[i] === '>' && depth && code[i - 1] !== '-') depth--;
  }
  return out;
}

/** Whether an OCaml type is written at an offset, and not a value, which can have the same name: `(r : row)`, `One of row`. */
const ocamlTypeAt = (code, at) => /(?:(?<![~?][a-z_]\w*|:):(?!:)|\bof\b|(?:^|\n)[ \t]*(?:type|and)\b[^=\n]*=)[^=()[\]|;]*$/.test(code.slice(Math.max(0, at - 200), at));

/** The modules written inside an OCaml file: `module Money = struct ... end`, with the indentation of what is in them. */
function ocamlStructs(code) {
  const out = [];
  for (const m of code.matchAll(/^([ \t]*)(?:module|and)\s+(?:rec\s+)?(?<name>[A-Z][\w']*)\b[^=\n]*=\s*struct\b/gm)) {
    const from = m.index + m[0].length;
    let depth = 1;
    let to = code.length;
    for (const w of code.slice(from).matchAll(/\b(?:struct|sig|object|begin|end)\b/g)) {
      depth += w[0] === 'end' ? -1 : 1;
      if (!depth) { to = from + w.index; break; }
    }
    const first = /\n([ \t]*)\S/.exec(code.slice(from, to));
    const outer = out.filter((s) => s.from <= m.index && m.index < s.to).pop();
    const start = m.index + m[0].indexOf(m.groups.name, m[1].length + 3);
    out.push({ name: m.groups.name, path: [...(outer ? outer.path : []), m.groups.name], start, from, to, indent: first ? first[1].length : 0 });
  }
  return out;
}

/** The types of an OCaml file and of the modules in it, and its modules: `type t = ...`, `and row = { ... }`, `module M = ...`. */
function* ocamlTypes(code) {
  const last = new Map(); // by indentation, because `and` goes on with a type or with a `let`
  for (const m of code.matchAll(/^([ \t]*)(module|type|and|let)\b(?:\s+(?:rec|nonrec|private)\b)?(?:\s+[+-]?'\w+(?=\s)|\s*\([^()\n]*\))?\s+(?<name>[A-Za-z_]\w*)/gm)) {
    if (m[2] !== 'and') last.set(m[1], m[2]);
    if (last.get(m[1]) === 'type' || (m[2] === 'module' && !m[1])) yield m;
  }
}

/** The arguments of the functions inside an OCaml function: `let row (r : Row.t) i = <tr>...</tr> in`. */
function* ocamlArguments(code) {
  for (const m of code.matchAll(/(?<=[^\n])\b(?:let(?:\s+rec)?|and)\s+[a-z_][\w']*(?=[ \t]+[~?(a-z_])/g)) {
    const from = m.index + m[0].length;
    let i = from;
    while (i < code.length && i < from + 1000 && !/[=:]/.test(code[i])) { // `=` ends them, and so does `:` before the type of the result
      const close = { '(': ')', '[': ']', '{': '}' }[code[i]];
      const label = /^[~?][a-z_][\w']*:?/.exec(code.slice(i, i + 80));
      const end = close ? matchClose(code, i, code[i], close) : label ? i + label[0].length - 1 : i;
      if (end < 0) break;
      i = end + 1;
    }
    if (/[=:]/.test(code[i] || '')) yield { index: from, 0: code.slice(from, i), groups: { names: code.slice(from, i) } };
  }
}

/**
 * The top-level names of an OCaml file and of the modules in it, with parameters of any shape:
 * `let f ?(x = 1) ~y (z : int) () : t =`. A name without parameters is a value, unless a `fun` or `function` follows.
 */
function* ocamlLets(code, values) {
  const structs = ocamlStructs(code);
  const keyword = new Map(); // by indentation: what the last item was, because `and` goes on with it
  for (const m of code.matchAll(/^([ \t]*)(let|and|type|module|open|exception|external|include|class|val)\b/gm)) {
    const indent = m[1].length;
    if (indent && !structs.some((s) => s.from <= m.index && m.index < s.to && s.indent === indent)) continue;
    if (m[2] !== 'and') keyword.set(indent, m[2]);
    const outside = m[2] === 'external' && !values && /^\s+(?<name>[a-z_][\w']*)\s*:(?<type>[^=]*)=/.exec(code.slice(m.index + m[0].length, m.index + m[0].length + 600)); // `external length : 'a array -> int = "%array_length"`
    if (outside) {
      const { name, type } = outside.groups;
      const nameAt = m.index + m[0].length + outside[0].indexOf(name);
      yield { index: m.index + indent, 0: code.slice(m.index + indent, m.index + m[0].length + outside[0].length - 1), nameAt, listAt: nameAt + name.length, groups: { name, rawparams: '', type: type.trim() } };
    }
    if (keyword.get(indent) !== 'let') continue;
    const word = /^(?:\[[^\]]*\])*\s+(?:rec\s+)?(?<name>[A-Za-z_][\w']*)/.exec(code.slice(m.index + m[0].length, m.index + m[0].length + 300));
    if (!word || word.groups.name === '_') continue;
    const params = m.index + m[0].length + word[0].length;
    let i = params;
    let typeAt = -1;
    let equals = -1;
    while (i < code.length && i < params + 4000) {
      const c = code[i];
      if ('([{'.includes(c)) {
        const end = matchClose(code, i, c, { '(': ')', '[': ']', '{': '}' }[c]);
        if (end < 0) break;
        i = end + 1;
      } else if (c === '=') { equals = i; break; } else if (c === ':' && typeAt < 0 && /[\s)\]}\w']/.test(code[i - 1]) && !/[~?][a-z_][\w']*$/.test(code.slice(Math.max(params, i - 60), i))) { typeAt = i; i++; } else if (/[\w\s~?:'.*>,-]/.test(c)) i++;
      else break;
    }
    if (equals < 0) continue;
    const list = code.slice(params, typeAt < 0 ? equals : typeAt);
    if (/^\s*,/.test(list)) { // `let one, two = split all`
      const start = params - word.groups.name.length;
      if (values) for (const n of code.slice(start, equals).matchAll(/[a-z_][\w']*/g)) yield { index: start + n.index, 0: n[0], nameAt: start + n.index, groups: { name: n[0] } };
      continue;
    }
    const isFunction = /\S/.test(list) || /^\s*(?:function|fun)\b/.test(code.slice(equals + 1, equals + 60));
    if (isFunction === values) continue;
    const index = m.index + indent;
    const nameAt = params - word.groups.name.length;
    yield {
      index, 0: code.slice(index, equals + 1), nameAt, listAt: params,
      groups: { name: word.groups.name, rawparams: list, type: typeAt < 0 ? '' : code.slice(typeAt + 1, equals).trim() },
    };
  }
}

/** Tcl's procs with their arguments, which may have defaults: `proc find {id {limit 10} {opts {}}}`, `proc log args`. */
function* tclProcs(code) {
  let past = 0;
  for (const m of code.matchAll(/\b(?:proc|fn)\s+(?<name>(?:::)?[A-Za-z_][\w:]*)\s+/g)) {
    if (m.index < past) continue; // an argument that is named fn
    const at = m.index + m[0].length;
    const end = code[at] === '{' ? matchClose(code, at, '{', '}') : -1;
    const word = end < 0 ? /^[A-Za-z_]\w*(?=\s*\{)/.exec(code.slice(at, at + 80)) : null;
    if (end < 0 && !word) continue;
    const listAt = end < 0 ? at : at + 1;
    const stop = end < 0 ? at + word[0].length : end;
    past = stop;
    yield {
      index: m.index, 0: code.slice(m.index, end < 0 ? stop : end + 1), nameAt: m.index + m[0].indexOf(m.groups.name, 2), listAt,
      groups: { name: m.groups.name, rawparams: code.slice(listAt, stop) },
    };
  }
}

/** Tcl: the names a command writes its results in: `catch {...} why`, `regexp {...} $path -> id`, `lassign [split $line] a b`. */
function* tclResults(code) {
  for (const m of code.matchAll(/(?<=(?:^|[[;{])[ \t]*)(?:catch|regexp|regsub|scan|gets|lassign|upvar|global)[ \t]+/gm)) {
    let from = -1; // where the names start at the end of the command
    let i = m.index + m[0].length;
    let given = m[0].startsWith('global') || m[0].startsWith('gets');
    while (i < code.length && !/[\n;\]}]/.test(code[i])) {
      const close = { '{': '}', '[': ']' }[code[i]];
      const end = close ? matchClose(code, i, code[i], close) + 1 : i + /^(?:\\\n|[^\s;\]}[]|\[[^\]\n]*\]?)*/.exec(code.slice(i, i + 400))[0].length;
      if (end <= i) break;
      const word = code.slice(i, end);
      if (!/^[A-Za-z_]\w*$/.test(word)) { from = -1; given = true; } else if (given && from < 0) from = i;
      i = end + /^(?:[ \t]|\\\n)*/.exec(code.slice(end, end + 400))[0].length;
    }
    if (from >= 0) yield { index: from, 0: code.slice(from, i), groups: { names: code.slice(from, i) } };
  }
}

/** The statements of C++ code between two offsets: where each starts, where its head ends, and its braces. */
function* cppStatements(code, from, to) {
  let start = from;
  let equals = -1;
  let round = 0;
  const reset = (i) => { start = i; equals = -1; round = 0; };
  for (let i = from; i < to; i++) {
    const c = code[i];
    if (c === '#' && /(?:^|\n)[ \t]*$/.test(code.slice(Math.max(0, i - 60), i))) { // a line for the preprocessor
      let end = i;
      do end = code.indexOf('\n', end + 1); while (end > 0 && code[end - 1] === '\\');
      i = end < 0 || end > to ? to : end;
      reset(i + 1);
    } else if (c === '<' && /\btemplate\s*$/.test(code.slice(Math.max(start, i - 12), i))) {
      const close = angleEnd(code, i, to);
      i = close < 0 ? to : close;
      start = i + 1;
    } else if (c === '(' || c === '[') round++;
    else if (c === ')' || c === ']') round--;
    else if (round > 0) continue;
    else if (c === '=' && equals < 0 && code[i + 1] !== '=' && !/[=!<>]/.test(code[i - 1])) equals = i;
    else if (c === ';' || c === '{') {
      const close = c === '{' ? matchClose(code, i, '{', '}') : i;
      const end = close < 0 || close > to ? to : close;
      yield { start, head: code.slice(start, equals < 0 ? i : equals), open: c === '{' && equals < 0 ? i + 1 : -1, end };
      i = end;
      reset(end + 1);
    }
  }
}

/** Where the `<` at `at` gets its `>`; -1: it is a sign for smaller. */
function angleEnd(code, at, to = code.length) {
  let depth = 0;
  let round = 0;
  for (let i = at; i < Math.min(to, at + 4000); i++) {
    const c = code[i];
    if (c === '(') round++;
    else if (c === ')' && --round < 0) return -1;
    else if (!round && c === '<') depth++;
    else if (!round && c === '>' && code[i - 1] !== '-' && --depth === 0) return i;
  }
  return -1;
}

/**
 * What a C++ statement declares: `{ name, at, kind }`, `at` counted from the start of its head, and of a function its
 * `owner`, `type` and `params`. `open`: a `{` follows.
 */
function cppDeclared(source, open) {
  // Without attributes and what is in angle brackets: `[[nodiscard]] std::function<int(int)> make(int a)`
  let head = source.replace(/\[\[[^\]]*\]\]|\b__attribute__\s*\(\([^;{}]*?\)\)(?!\))|\balignas\s*\([^()]*\)/g, (m) => ' '.repeat(m.length));
  for (let i = head.indexOf('<'); i >= 0; i = head.indexOf('<', i + 1)) {
    const end = angleEnd(head, i);
    if (end > 0) head = head.slice(0, i) + ' '.repeat(end + 1 - i) + head.slice(end + 1);
  }
  const fields = /\)\s*(?:noexcept\b\s*)?:(?!:)/.exec(head);
  if (fields) head = head.slice(0, fields.index + 1); // `Store::Store(int a) : rows(a)`
  const type = /\b(?:struct|class|union|enum(?:\s+(?:class|struct))?|concept)\s+([A-Z][A-Z\d_]*\s+(?!final\b))?([A-Za-z_]\w*)\s*(?:final\b\s*)?(?::(?!:)[^{}()]*)?$/.exec(head);
  if (type && (open || !type[1])) return { name: type[2], at: type.index + type[0].indexOf(type[2], 5 + (type[1] || '').length), kind: 'class' }; // `class LYN_API Store {`
  const alias = /^\s*using\s+([A-Za-z_]\w*)\s*$/.exec(head);
  if (alias) return { name: alias[1], at: head.lastIndexOf(alias[1]), kind: 'class' };
  if (/^\s*(?:using|namespace|return|static_assert|friend|typedef|extern\s*$)\b/.test(head)) return null;
  let from = 0;
  for (let p = head.indexOf('('); p >= 0; p = head.indexOf('(', from)) {
    const close = matchClose(head, p, '(', ')');
    const m = /((?:[A-Za-z_]\w*\s*::\s*)*)(~?[A-Za-z_]\w*)\s*$/.exec(head.slice(from, p));
    const before = m ? head.slice(from, from + m.index).trim() : '';
    // A name with nothing before it is a constructor, a destructor or a macro; behind a macro it can be `LYN_API(int) find(int id)`
    const typed = before || (from > 0 && m && !m[1] && !/^[A-Z\d_]+$/.test(m[2]));
    if (m && typed && !/^(?:requires|decltype|noexcept|alignas|sizeof|operator|if|for|while|switch|catch|explicit)$/.test(m[2]) && !/\boperator\b/.test(before)) {
      return {
        name: m[2], at: from + m.index + m[0].lastIndexOf(m[2]), kind: 'function', owner: m[1].replace(/\s*::\s*$/, '').split(/\s*::\s*/).pop(),
        type: source.slice(0, from + m.index), params: source.slice(p + 1, close < 0 ? undefined : close),
      };
    }
    if (close < 0) return null;
    from = close + 1; // a macro, or the condition after `requires`
  }
  const value = /[\w>*&\]]\s*[\s*&]([A-Za-z_]\w*)\s*(?:\[[^\]]*\]\s*)*$/.exec(from ? '' : head);
  return value ? { name: value[1], at: value.index + value[0].lastIndexOf(value[1]), kind: 'field' } : null;
}

/**
 * What `use a::{b, c as d, e::*};` brings in: `names` with their full paths (`*`: all of a module), and `words`: each
 * part of the paths, where it stands.
 */
function rustUses(tree, at, before = []) {
  const names = [];
  const words = [];
  const one = (from, to) => {
    const part = tree.slice(from, to);
    const brace = part.indexOf('{');
    const [text, as] = (brace < 0 ? part : part.slice(0, brace)).split(/\s+as\s+/);
    const parts = [];
    for (const w of text.matchAll(/\w+|\*/g)) {
      parts.push(w[0]);
      if (w[0] !== '*') words.push({ start: at + from + w.index, end: at + from + w.index + w[0].length, path: w[0] === 'self' && before.length ? before : [...before, ...parts] });
    }
    if (brace >= 0) {
      const end = matchClose(part, brace, '{', '}');
      const more = rustUses(part.slice(brace + 1, end < 0 ? undefined : end), at + from + brace + 1, [...before, ...parts]);
      names.push(...more.names);
      words.push(...more.words);
      return;
    }
    const last = parts[parts.length - 1];
    if (!last) return;
    const full = last === '*' || (last === 'self' && before.length) ? [...before, ...parts.slice(0, -1)] : [...before, ...parts];
    const name = as ? as.trim() : last === '*' ? '*' : full[full.length - 1];
    names.push({ path: full, name, at: at + from + part.lastIndexOf(as ? name : last) });
    if (as) words.push({ start: at + from + part.lastIndexOf(name), end: at + from + part.lastIndexOf(name) + name.length, path: full });
  };
  for (let i = 0, depth = 0, from = 0; i <= tree.length; i++) {
    if (tree[i] === '{') depth++;
    else if (tree[i] === '}') depth--;
    else if (i === tree.length || (tree[i] === ',' && !depth)) { one(from, i); from = i + 1; }
  }
  return { names, words };
}

/**
 * How each language names its modules, and what its files say about others. A reader gets the file's index, its code
 * and these: `place`: the file's name in parts, from the project's or Lyn's own folder on; `base`: the last of them;
 * `module(path, start, signature, { from, to, doc, type, whole })`; `link(kind, name, path, start, more)`, where kind
 * is 'import' or 'alias' (a name for a module), 'open' (its names need no module), 'include' (they become this
 * module's too) or 'private' (a module that only the one it is in can name); `ref(start, end, path)`: a place where a
 * module's name stands alone; `declare`: a name the patterns in SPECS don't find. What it marks `hidden` is private.
 */
const READ_MODULES = {
  lynroc(doc, code, { place, base, module, link, ref, declare, top }) {
    const named = /^[ \t]*#[ \t]*@Module\(\s*"?([A-Za-z_]\w*)"?\s*\)/m.exec(doc.text);
    const name = named ? named[1] : base;
    // Without a name of its own a page can also be imported by its folders: ui/Pages/Index.lynroc is LrUiPagesIndex
    const also = named || !isPage('lynroc', doc.file) ? [] : [`Lr${place.slice(-3).map((p) => capital(p.replace(/\W/g, ''))).join('')}`];
    const itself = path.extname(doc.file) === '.roc' && top.find((s) => s.kind === 'class' && s.name === name); // `Lyn := [].{`
    module([name], named ? named.index + named[0].indexOf(name, named[0].indexOf('(')) : itself ? itself.start : 0, `module ${name}`, { whole: true });
    for (const other of also) module([other], 0, `module ${other}`, { whole: true, quiet: true });
    for (const m of code.matchAll(/^[ \t]*import\s+(?:[a-z_]\w*\.)?(?<name>[A-Z]\w*)(?:\s+as\s+(?<as>[A-Z]\w*))?/gm)) {
      const start = m.index + m[0].indexOf(m.groups.name, m[0].indexOf('import') + 6);
      ref(start, start + m.groups.name.length, [m.groups.name]);
      if (m.groups.as) ref(m.index + m[0].length - m.groups.as.length, m.index + m[0].length, [m.groups.name]);
      link('import', m.groups.as || m.groups.name, [m.groups.name], start);
    }
    if (path.extname(doc.file) !== '.roc') return;
    if (itself) for (const s of top) if (!s.owner && s.kind !== 'class') s.hidden = true; // other files see what is in the braces
    // What the platform is written in C for has only a type: `query! : Str, Str => Str`
    for (const m of code.matchAll(/^[ \t]+(?<name>[a-z_]\w*!?)[ \t]*:(?=[^\n]*[-=]>)[^\n]*$/gm)) {
      const start = m.index + m[0].indexOf(m.groups.name);
      const owner = top.find((s) => s.kind === 'class' && s.start < start && start < s.to);
      if (owner && !doc.symbols.some((s) => s.name === m.groups.name && s.from === undefined)) declare(m.groups.name, 'function', start, { owner: owner.name, signature: m[0].trim() });
    }
  },

  lyne(doc, code, { base, module, top }) {
    const named = /^-module\(\s*([a-z_]\w*)\s*\)/m.exec(code);
    const name = named ? named[1] : base;
    module([name], named ? named.index + named[0].indexOf(name, 8) : 0, `-module(${name}).`, { whole: true });
    // The compiler exports every function of a .lyne file; an .erl file says which
    if (isPage('lyne', doc.file) || /^-compile\([^.]*\bexport_all\b/m.test(code)) return;
    const exported = new Set();
    for (const list of code.matchAll(/^-export\(\s*\[([^\]]*)\]/gm)) for (const f of list[1].matchAll(/([a-z_]\w*)\s*\/\s*(\d+)/g)) exported.add(`${f[1]}/${f[2]}`);
    for (const s of top) {
      if (s.kind === 'class') continue;
      const args = code.slice(s.start + s.name.length, s.bodyFrom).replace(/^\s*\(|\)\s*$/g, '');
      let count = /\S/.test(s.params || '') ? 1 : 0;
      for (let i = 0, d = 0; i < args.length; i++) {
        const two = args.slice(i, i + 2); // `<<Size, Rest/binary>>` is one argument
        if ('([{'.includes(args[i]) || two === '<<') d++;
        else if (')]}'.includes(args[i]) || two === '>>') d--;
        else if (args[i] === ',' && !d) count++;
        if (two === '<<' || two === '>>') i++;
      }
      if (!exported.has(`${s.name}/${count}`)) s.hidden = true;
    }
  },

  lyno(doc, code, { place, home, module, link, ref, declare, top }) {
    const file = [...home.before, ...place.map((p) => capital(p.replace(/-/g, '_')))];
    module(file, 0, `module ${file.join('.')}`, { whole: true });
    for (const s of ocamlStructs(code)) module([...file, ...s.path], s.start, `module ${s.name}`, { from: s.from, to: s.to });
    const refs = (text, at) => {
      const parts = text.split('.');
      for (let i = 0, from = at; i < parts.length; from += parts[i].length + 1, i++) ref(from, from + parts[i].length, parts.slice(0, i + 1));
    };
    for (const m of code.matchAll(/\b(open!?|include)\s+(?<path>[A-Z][\w']*(?:\.[A-Z][\w']*)*)/g)) {
      const at = m.index + m[0].length - m.groups.path.length;
      refs(m.groups.path, at);
      link(m[1] === 'include' ? 'include' : 'open', '', m.groups.path.split('.'), at);
    }
    // `module Db = Lyn.Db`, and `module Current = Slot (struct ... end)`, which has what Slot has
    for (const m of code.matchAll(/\bmodule\s+(?<name>[A-Z][\w']*)\s*=\s*(?<path>[A-Z][\w']*(?:\.[A-Z][\w']*)*)/g)) {
      const at = m.index + m[0].length - m.groups.path.length;
      const start = m.index + m[0].indexOf(m.groups.name, 7);
      refs(m.groups.path, at);
      ref(start, start + m.groups.name.length, [m.groups.name]);
      link('alias', m.groups.name, m.groups.path.split('.'), start);
    }
    for (const t of [...top]) { // what a type is made of: `Json.Null`, `{ Roster.paid = 0. }`
      if (t.kind !== 'class' || !/\b(?:type|and)\b/.test(code.slice(t.decl, t.start))) continue;
      const body = code.slice(t.start, t.to);
      for (const m of body.matchAll(/[=|]\s*([A-Z][\w']*)(?![\w']|\s*\.)/g)) declare(m[1], 'field', t.start + m.index + m[0].length - m[1].length, { decl: t.decl });
      for (const m of body.matchAll(/[{;]\s*(?:mutable\s+)?([a-z_][\w']*)\s*:/g)) declare(m[1], 'field', t.start + m.index + m[0].lastIndexOf(m[1]), { decl: t.decl, member: true });
    }
    for (const m of code.matchAll(/^[ \t]*exception\s+([A-Z][\w']*)/gm)) declare(m[1], 'field', m.index + m[0].length - m[1].length);
  },

  lyngl(doc, code, { place, module, link, ref, declare, top }) {
    const named = /^[ \t]*module\s+([\w/]+)/m.exec(code); // a page says it, a .gleam file is named by its place in src
    const full = named ? named[1].split('/') : place.slice(place.lastIndexOf('src') + 1);
    module(full, named ? named.index + named[0].length - full[full.length - 1].length : 0, `module ${full.join('/')}`, { whole: true });
    for (const m of code.matchAll(/^[ \t]*import\s+(?<path>[\w/]+)(?:\s*\.\s*\{(?<names>[^}]*)\})?(?:\s+as\s+(?<as>\w+))?/gm)) {
      const parts = m.groups.path.split('/');
      const at = m.index + m[0].indexOf(m.groups.path, m[0].indexOf('import') + 6);
      const end = at + m.groups.path.length;
      ref(end - parts[parts.length - 1].length, end, parts);
      if (m.groups.as) ref(m.index + m[0].length - m.groups.as.length, m.index + m[0].length, parts);
      link('import', m.groups.as || parts[parts.length - 1], parts, at);
      for (const n of (m.groups.names || '').matchAll(/(?:\btype\s+)?([A-Za-z_]\w*)(?:\s+as\s+(\w+))?/g)) link('import', n[2] || n[1], [...parts, n[1]], at + m[0].indexOf('{') - m[0].indexOf(m.groups.path) + 1 + n.index);
    }
    for (const s of [...top]) {
      const before = code.slice(code.lastIndexOf('\n', s.start) + 1, s.start);
      s.hidden = !/^\s*pub\b/.test(before);
      const open = s.kind === 'class' ? code.slice(s.start, s.to).search(/(?<=^\w+\s*(?:\([^()]*\)\s*)?)\{/) : -1;
      if (open < 0) continue;
      for (const m of code.slice(s.start + open + 1, s.to - 1).matchAll(/(?:^|\n)[ \t]*([A-Z]\w*)/g)) { // what the type can be: `JArr(List(JVal))`
        declare(m[1], 'field', s.start + open + 1 + m.index + m[0].length - m[1].length, { hidden: s.hidden || /\bopaque\b/.test(before) });
      }
    }
  },

  lynpy(doc, code, { place, module, link, ref }) {
    const full = place[place.length - 1] === '__init__' ? place.slice(0, -1) : place;
    module(full.length ? full : ['__init__'], 0, `module ${full.join('.')}`, { whole: true });
    const refs = (text, at, before = []) => {
      let from = at;
      const parts = text.split('.');
      parts.forEach((p, i) => { ref(from, from + p.length, [...before, ...parts.slice(0, i + 1)]); from += p.length + 1; });
    };
    // An import gives the file's module that name too: `shop.find`, when shop/__init__.py has `from .store import find`
    const both = (name, path, start) => {
      link('import', name, path, start, { scopes: [[]] });
      if (keyOf([...full, name]) !== keyOf(path)) link('alias', name, path, start, { scopes: [[]], shown: place[place.length - 1] === '__init__' });
    };
    for (const m of code.matchAll(/^[ \t]*import\s+(?<list>[^\n;]+)/gm)) {
      const at = m.index + m[0].length - m.groups.list.length;
      for (const one of m.groups.list.matchAll(/([A-Za-z_][\w.]*)(?:\s+as\s+(\w+))?/g)) {
        refs(one[1], at + one.index);
        if (one[2]) ref(at + one.index + one[0].length - one[2].length, at + one.index + one[0].length, one[1].split('.'));
        const parts = one[1].split('.');
        if (one[2]) both(one[2], parts, at + one.index);
        else link('import', parts[0], [parts[0]], at + one.index, { scopes: [[]] });
      }
    }
    for (const m of code.matchAll(/^[ \t]*from\s+(?<path>\.*[\w.]*)\s+import\s+(?<list>\([^)]*\)|[^\n;]+)/gm)) {
      const dots = /^\.*/.exec(m.groups.path)[0].length;
      const text = m.groups.path.slice(dots);
      const before = dots ? place.slice(0, Math.max(0, place.length - dots)) : [];
      const at = m.index + m[0].indexOf(m.groups.path, m[0].indexOf('from') + 4) + dots;
      if (text) refs(text, at, before);
      const from = [...before, ...(text ? text.split('.') : [])];
      const listAt = m.index + m[0].length - m.groups.list.length;
      for (const one of m.groups.list.matchAll(/([A-Za-z_]\w*)(?:\s+as\s+(\w+))?/g)) {
        ref(listAt + one.index, listAt + one.index + one[1].length, [...from, one[1]]);
        if (one[2]) ref(listAt + one.index + one[0].length - one[2].length, listAt + one.index + one[0].length, [...from, one[1]]);
        both(one[2] || one[1], [...from, one[1]], listAt + one.index);
      }
      if (/^\(?\s*\*/.test(m.groups.list) && from.length) link('include', '', from, listAt, { scopes: [[]] });
    }
  },

  lynd(doc, code, { base, module, link, ref }) {
    // A library is named by the import that needs it: `import 'store.dart' as store;`
    const here = module([doc.file], 0, `library '${path.basename(doc.file)}'`, { whole: true });
    here.name = base;
    for (const m of doc.text.matchAll(/^[ \t]*(import|export)\s+(['"])(?<uri>[^'"\n]+)\2(?:\s+(?:deferred\s+)?as\s+(?<as>\w+))?/gm)) {
      if (code.slice(m.index, m.index + m[0].length).trim().slice(0, 6) !== m[1]) continue; // in a comment or a string
      const target = /^package:/.test(m.groups.uri) ? m.groups.uri : /^\w+:/.test(m.groups.uri) ? '' : path.resolve(path.dirname(doc.file), m.groups.uri);
      if (!target) continue; // `dart:math`
      if (m[1] === 'export') { link('include', '', [target], m.index); continue; }
      if (!m.groups.as) continue;
      const end = m.index + m[0].length;
      ref(end - m.groups.as.length, end, [target]);
      link('import', m.groups.as, [target], end - m.groups.as.length);
    }
  },

  lynpa(doc, code, { place, module, link, ref, top }) {
    const page = isPage('lynpa', doc.file);
    const named = page ? /^[ \t]*\/\/[ \t]*@Unit\(\s*'([\w.]+)'\s*\)/m.exec(doc.text) : /^[ \t]*(?:unit|program|library)\s+([\w.]+)\s*;/im.exec(code);
    // A page without a name of its own: ui/App/Index.lynpa is lp_ui_app_index
    const name = named ? named[1] : page ? `lp_${place.join('_').replace(/\W+/g, '_').toLowerCase()}` : place[place.length - 1];
    module([name.toLowerCase()], named ? named.index + named[0].indexOf(name, 5) : 0, `unit ${name};`, { whole: true, called: name });
    for (const m of code.matchAll(/\buses\b(?<list>[^;]*);/gi)) {
      const at = m.index + m[0].length - 1 - m.groups.list.length;
      for (const u of m.groups.list.matchAll(/(?:^|,)\s*([A-Za-z_][\w.]*)/g)) {
        const start = at + u.index + u[0].length - u[1].length;
        ref(start, start + u[1].length, [u[1].toLowerCase()]);
        link('import', u[1], [u[1].toLowerCase()], start);
      }
    }
    // Other units see only the interface; its functions have their bodies in the implementation
    const body = page ? null : /^[ \t]*implementation\b/im.exec(code);
    if (!body) return;
    const called = (s) => `${s.owner}.${s.name}`.toLowerCase();
    const shown = new Map(top.filter((s) => s.start < body.index).map((s) => [called(s), s]));
    for (const s of top) {
      if (s.start < body.index) continue;
      const head = shown.get(called(s));
      if (head) s.doc = s.doc || head.doc; else if (!s.owner) s.hidden = true;
    }
  },

  lyng(doc, code, { module, link, ref, top }) {
    if (/_test\.go$/.test(doc.file)) for (const s of top) s.hidden = true; // other packages don't see what the tests declare
    if (doc.pkg && !doc.pkg.endsWith('_test')) {
      const at = code.search(/^package\s/m);
      const here = module([path.dirname(doc.file)], at + 8, `package ${doc.pkg}`, { doc: docAbove(SPECS.lyng, doc.lines, doc.text.slice(0, at).split('\n').length - 1, 'lyng') });
      here.name = doc.pkg;
    }
    const head = doc.text.slice(0, (/^(?:func|type|var|const)\b/m.exec(code) || { index: doc.text.length }).index);
    for (const m of head.matchAll(/(?:^|\n)[ \t]*(?:import[ \t]+)?(?:(?<as>[A-Za-z_]\w*|\.)[ \t]+)?"(?<path>[^"\n]+)"/g)) {
      const start = m.index + m[0].length - m.groups.path.length - 2;
      const name = m.groups.as;
      if (name === '_' || name === '.') continue;
      if (name) ref(start - 1 - name.length, start - 1, [m.groups.path]);
      link('import', name || '', [m.groups.path], name ? start - 1 - name.length : start);
    }
  },

  lynrs(doc, code, { place, home, module, link, ref, declare, top }) {
    const crate = home.before;
    const isPub = (at) => /\bpub(?:\([^)]*\))?\s+(?:(?:const|async|unsafe|extern|default)\s+)*(?:(?:fn|struct|enum|trait|const|static|type|mod|union)\s+)?(?:mut\s+)?$/.test(code.slice(Math.max(0, at - 90), at));
    let own = place[0] === 'src' ? place.slice(1) : place;
    if (/^(?:mod|lib|main)$/.test(own[own.length - 1])) own = own.slice(0, -1);
    const file = [...crate, ...own];
    // The compiler gives a page a module name of its own and brings the names of all pages into it: nobody writes ui::pages::
    const quiet = isPage('lynrs', doc.file);
    module(file.length ? file : ['crate'], 0, file.length ? `mod ${file[file.length - 1]}` : 'crate', { whole: true, quiet });
    const inline = [];
    for (const m of code.matchAll(/^[ \t]*(?<pub>pub(?:\([^)]*\))?\s+)?mod\s+(?<name>\w+)\s*(?<end>[{;])/gm)) {
      const start = m.index + m[0].lastIndexOf(m.groups.name);
      const outer = inline.filter((s) => s.from <= start && start < s.to).pop();
      const full = [...(outer ? outer.path : file), m.groups.name];
      if (!m.groups.pub) link('private', m.groups.name, full, start);
      if (m.groups.end === ';') { ref(start, start + m.groups.name.length, full); continue; }
      const from = m.index + m[0].length;
      const close = matchClose(code, from - 1, '{', '}');
      inline.push({ path: full, from, to: close < 0 ? code.length : close });
      module(full, start, `mod ${m.groups.name}`, { from, to: close < 0 ? code.length : close });
    }
    const around = (at) => { const s = inline.filter((x) => x.from <= at && at < x.to).pop(); return s ? s.path : file; };
    const absolute = (parts, at) => {
      if (parts[0] === 'crate') return [[...crate, ...parts.slice(1)], [[]]];
      if (parts[0] === 'self') return [[...around(at), ...parts.slice(1)], [[]]];
      let up = around(at);
      let i = 0;
      while (parts[i] === 'super') { up = up.slice(0, -1); i++; }
      return i ? [[...up, ...parts.slice(i)], [[]]] : [parts, [around(at), crate, []]];
    };
    for (const m of code.matchAll(/(?<pub>\bpub(?:\([^)]*\))?\s+)?\buse\s+(?<tree>[^;]+);/g)) {
      const at = m.index + m[0].length - 1 - m.groups.tree.length;
      const { names, words } = rustUses(m.groups.tree, at);
      for (const w of words) { const [p, scopes] = absolute(w.path, at); ref(w.start, w.end, p, scopes); }
      for (const u of names) {
        const [p, scopes] = absolute(u.path, at);
        link(u.name === '*' ? 'open' : 'alias', u.name === '*' ? '' : u.name, p, u.at, { scopes, shown: !!m.groups.pub });
      }
    }
    // `impl Store { pub fn open() }`: what stands after `Store::`
    for (const m of code.matchAll(/^[ \t]*(?:unsafe\s+)?impl\b/gm)) {
      const from = m.index + m[0].length;
      const open = code.indexOf('{', from);
      if (open < 0) break;
      const head = /^\s*(?:!?[\w:\s]+?\s+for\s+)?[&\s]*(?:mut\s+|dyn\s+)?(?<name>[\w:]+)/.exec(withoutAngles(code.slice(from, open)).replace(/\bwhere\b[\s\S]*$/, ''));
      const close = matchClose(code, open, '{', '}');
      if (!head) continue;
      const name = head.groups.name.split('::').pop();
      const to = close < 0 ? code.length : close;
      module([...around(from), name], from + code.slice(from, open).lastIndexOf(name), '', { from: open + 1, to, isType: true });
      if (/\bfor\b/.test(withoutAngles(code.slice(from, open)))) continue; // what a trait asks for is open to all
      for (const s of top) if (s.kind !== 'class' && open < s.start && s.start < to && !isPub(s.start)) s.hidden = true;
    }
    for (const s of top) {
      if (/\bpub\([^)]*\)[^{};]*$/.test(code.slice(Math.max(0, s.start - 90), s.start))) s.inCrate = true;
      if (s.owner || doc.modules.some((b) => b.isType && b.begin <= s.start && s.start < b.end)) continue;
      if (!isPub(s.start)) s.hidden = true;
    }
    for (const e of top) {
      if (e.kind !== 'class' || !/\benum\s+$/.test(code.slice(e.decl, e.start))) continue;
      const open = code.indexOf('{', e.start);
      if (open < 0 || open > e.to) continue;
      let depth = 0;
      for (let i = open + 1; i < e.to - 1; i++) { // the names at the start of each part
        const c = code[i];
        if ('([{<'.includes(c)) depth++;
        else if (')]}>'.includes(c)) depth--;
        else if (!depth && /[A-Z]/.test(c) && /(?:[{,\]]|^)\s*$/.test(code.slice(Math.max(open, i - 80), i))) {
          const word = /^\w+/.exec(code.slice(i, i + 80))[0];
          declare(word, 'field', i, { owner: e.name, member: true });
          i += word.length - 1;
        }
      }
    }
  },

  lynt(doc, code, { module, declare }) {
    const blocks = [];
    for (const m of code.matchAll(/\bnamespace\s+eval\s+(?<name>(?:::)?\w+(?:::\w+)*)\s*\{/g)) {
      const from = m.index + m[0].length;
      const close = matchClose(code, from - 1, '{', '}');
      const outer = m.groups.name.startsWith('::') ? null : blocks.filter((b) => b.from <= m.index && m.index < b.to).pop();
      const full = [...(outer ? outer.path : []), ...m.groups.name.split('::').filter(Boolean)];
      const to = close < 0 ? code.length : close;
      blocks.push({ path: full, from, to });
      module(full, m.index + m[0].lastIndexOf(full[full.length - 1]), `namespace eval ::${full.join('::')}`, { from, to });
    }
    // `proc ::app::coop::find {id} { ... }` belongs to ::app::coop, wherever it stands
    for (const s of doc.symbols.filter((x) => x.from === undefined && x.name.includes('::'))) {
      const parts = s.name.split('::').filter(Boolean);
      const name = parts.pop();
      const outer = s.name.startsWith('::') ? null : blocks.filter((b) => b.from <= s.start && s.start < b.to).pop();
      const full = [...(outer ? outer.path : []), ...parts];
      if (!full.length) continue;
      const shift = s.name.length - name.length;
      const short = { ...s, name, start: s.start + shift, col: s.col + shift };
      module(full, s.start + shift - 2 - full[full.length - 1].length, `namespace ::${full.join('::')}`, { from: -1, to: -1, loose: true }).members.push(short);
      s.away = true;
    }
    for (const b of blocks) { // `variable title "Lyn"`
      for (const m of code.slice(b.from, b.to).matchAll(/^[ \t]*variable\s+([A-Za-z_]\w*)/gm)) {
        const start = b.from + m.index + m[0].length - m[1].length;
        if (!doc.symbols.some((s) => s.bodyFrom <= start && start < s.to)) declare(m[1], 'field', start, { member: true });
      }
    }
  },

  lyncpp(doc, code, { module, link, ref, declare, top }) {
    const known = new Map(doc.symbols.filter((s) => s.from === undefined).map((s) => [s.start, s]));
    const found = [...top];
    const bodies = []; // of functions and classes, and first values
    const page = isPage('lyncpp', doc.file);
    const source = !/\.h(?:pp)?$/.test(doc.file);
    const parts = (text) => text.split('::').map((w) => w.trim()).filter(Boolean);
    const refs = (text, at, scopes) => {
      const names = [];
      for (const w of text.matchAll(/\w+/g)) { names.push(w[0]); ref(at + w.index, at + w.index + w[0].length, [...names], scopes); }
    };
    const read = (from, to, around, own) => {
      for (const st of cppStatements(code, from, to)) {
        const space = st.open > 0 && /^\s*(?:inline\s+)?namespace\b(?:\s*\[\[[^\]]*\]\])?\s*(?<name>[\w:\s]*)$/.exec(st.head);
        if (space) {
          const names = parts(space.groups.name);
          let full = around;
          for (const [i, name] of names.entries()) {
            full = [...full, name];
            const start = st.start + st.head.indexOf(name, st.head.indexOf('namespace') + 9);
            module(full, start, `namespace ${full.join('::')}`, i < names.length - 1 ? { from: -1, to: -1 } : { from: st.open, to: st.end });
          }
          read(st.open, st.end, full, own || !names.length);
          continue;
        }
        if (st.open > 0 && /^\s*extern\s*$/.test(st.head)) { read(st.open, st.end, around, own); continue; } // extern "C" { ... }
        const alias = /^\s*namespace\s+(\w+)\s*$/.exec(st.head);
        if (alias) {
          const target = /=\s*([\w:\s]+?)\s*$/.exec(code.slice(st.start, st.end));
          const start = st.start + st.head.lastIndexOf(alias[1]);
          if (target) {
            link('alias', alias[1], parts(target[1]), start);
            ref(start, start + alias[1].length, [alias[1]]);
            refs(target[1], st.start + target.index + target[0].indexOf(target[1]), outward(around));
          }
          continue;
        }
        const using = /^\s*using\s+namespace\s+([\w:\s]+?)\s*$/.exec(st.head);
        if (using) {
          link('open', '', parts(using[1]), st.start);
          refs(using[1], st.start + st.head.indexOf(using[1], st.head.indexOf('namespace') + 9), outward(around));
          continue;
        }
        const one = /^\s*using\s+(?:typename\s+)?((?:\w+\s*::\s*)+\w+)\s*$/.exec(st.head); // `using lyn::RpcError;`
        if (one) {
          const names = parts(one[1]);
          link('import', names[names.length - 1], names, st.start + st.head.lastIndexOf(names[names.length - 1]));
          refs(one[1], st.start + st.head.indexOf(one[1]), outward(around));
          continue;
        }
        bodies.push([st.start + st.head.length, st.end]);
        const d = cppDeclared(st.head, st.open > 0);
        if (!d || keywordsOf('lyncpp').has(d.name)) continue; // `static const struct { ... } names[] = ...`
        const start = st.start + d.at;
        const lead = st.head.length - st.head.trimStart().length;
        const s = known.get(start) || declare(d.name, d.kind === 'function' && page && /^[A-Z]/.test(d.name) ? 'component' : d.kind, start, {
          decl: st.start + lead, owner: d.owner || '', signature: d.kind === 'function' ? st.head.replace(/\s+/g, ' ').trim() : undefined,
          type: (d.type || '').trim().replace(/^(?:(?:static|inline|constexpr|extern)\s+)+/, ''), params: d.params,
          ...(d.kind === 'function' && st.open > 0 ? { bodyFrom: st.open, to: st.end } : {}),
        });
        if (st.open < 0 && d.kind === 'function') s.body = false;
        if (own || (source && /^\s*static\b/.test(st.head))) s.hidden = true;
      }
    };
    read(0, code.length, [], false);
    let next = 0;
    for (const s of found) { // a name in one of them is none of the namespace: a class in a class, a constant in an operator
      while (next < bodies.length && bodies[next][1] <= s.start) next++;
      if (next < bodies.length && bodies[next][0] <= s.start && !s.owner) s.away = true;
    }
    // An alias and a `using namespace` can stand in a function too
    for (const m of code.matchAll(/^[ \t]+(?:namespace\s+(?<name>\w+)\s*=|using\s+namespace)\s+(?<path>(?:::)?\w+(?:::\w+)*)\s*;/gm)) {
      const start = m.index + (m.groups.name ? m[0].indexOf(m.groups.name, m[0].indexOf('namespace') + 9) : 0);
      if (doc.links.some((l) => Math.abs(l.start - start) < 12 && keyOf(l.path) === keyOf(parts(m.groups.path)))) continue;
      const fn = doc.symbols.find((s) => s.bodyFrom <= start && start < s.to);
      link(m.groups.name ? 'alias' : 'open', m.groups.name || '', parts(m.groups.path), start, fn ? { from: fn.bodyFrom, to: fn.to } : {});
      if (m.groups.name) ref(start, start + m.groups.name.length, [m.groups.name]);
      refs(m.groups.path, m.index + m[0].lastIndexOf(m.groups.path));
    }
  },
};

/** Adds to a file's index the modules it is or has, the names it gives to others, and which module each name is in. */
function readModules(langId, doc, code, { add, lineAt, home }) {
  const spec = SPECS[langId];
  const relative = home.root ? path.relative(home.root, doc.file) : '';
  const place = (relative && !relative.startsWith('..') && !path.isAbsolute(relative) ? relative : path.basename(doc.file)).replace(/\.\w+$/, '').split(/[\\/]/);
  const lineStart = (at) => doc.text.lastIndexOf('\n', at - 1) + 1;
  const indent = (at) => /^[ \t]*/.exec(doc.text.slice(lineStart(at), at))[0].length;
  // A function in another one's body is a name of that function, not of the module.
  const top = [];
  let around = []; // the functions that go on where the next name stands
  for (const s of doc.symbols.filter((x) => x.from === undefined).sort((a, b) => a.start - b.start)) {
    around = around.filter((f) => s.start < f.to);
    if (!around.some((f) => f.bodyFrom <= s.start && indent(s.start) > indent(f.start))) top.push(s);
    if (s.bodyFrom !== undefined) around.push(s);
  }
  let comment = null;
  const module = (full, start, signature, { from = 0, to = Infinity, doc: text, called, ...more } = {}) => {
    const at = Math.max(0, start);
    const line = lineAt(at);
    const m = {
      name: called || full[full.length - 1], path: full, kind: 'module', file: doc.file, start: at, line, col: at - lineStart(at), type: '', owner: '', signature,
      doc: text ?? (more.whole ? comment ?? (comment = headDoc(spec, doc.lines)) : more.loose || more.isType ? '' : docAbove(spec, doc.lines, line, langId)), begin: from, end: to, members: [], includes: [], ...more,
    };
    doc.modules.push(m);
    return m;
  };
  const inside = (at) => doc.modules.filter((m) => !m.isType && m.begin <= at && at < m.end).sort((a, b) => a.begin - b.begin).pop();
  const link = (kind, name, full, start, more = {}) => {
    const place = inside(start);
    const l = { kind, name, path: full, start, scope: place ? place.path : [], from: 0, to: Infinity, ...more };
    if (!l.scopes) l.scopes = outward(l.scope);
    doc.links.push(l);
    if (kind === 'include' && place) place.includes.push(l);
  };
  const ref = (start, end, full, scopes) => { doc.refs.push({ start, end, path: full, scopes }); };
  const declare = (name, kind, start, more = {}) => {
    const s = add({ name, kind, start, decl: start, ...more });
    if (!s.doc) s.doc = docAbove(spec, doc.lines, lineAt(more.decl ?? start), langId);
    top.push(s);
    return s;
  };
  READ_MODULES[langId](doc, code, { place, base: place[place.length - 1], home, module, link, ref, declare, top });

  const blocks = doc.modules.filter((m) => m.end > m.begin).sort((a, b) => a.begin - b.begin);
  const ocaml = langId === 'lyno';
  for (const s of top) {
    if (s.away || (s.owner && !ocaml) || (ocaml && s.kind === 'class' && blocks.some((m) => m.start === s.start))) continue; // `module Money = struct` is a module already
    let best = null;
    for (const m of blocks) {
      if (m.begin > s.start) break;
      if (s.start < m.end && !(m.quiet && best)) best = m;
    }
    if (s.owner && (!best || best.whole)) continue;
    s.owner = ''; // what is in a struct belongs to that module
    if (!best || (s.kind === 'class' && (best.isType || (/^lyn(?:roc|e)$/.test(langId) && s.name === best.name)))) continue; // `Db := [].{` in Db.roc and `-module(db).` are the module itself
    s.module = best;
    best.members.push(s);
  }
  for (const m of doc.modules) if (m.quiet) m.members = (doc.modules.find((x) => x.whole && !x.quiet) || m).members;
  // Everywhere a name with an underscore in front is for the file itself, only Tcl's pages use them across files.
  if (langId === 'lynpy' || langId === 'lynd') for (const s of top) if (s.name.startsWith('_')) s.hidden = true;
  if (langId === 'lyng') for (const s of top) if (!/^[A-Z]/.test(s.name)) s.hidden = true;
}

const SKIP_DIRS = new Set(['node_modules', 'vendor', 'bin', 'obj', 'target', 'build', 'dist', 'public', 'storage', 'cache',
  'tmp', 'log', '__pycache__', 'zig-out', 'zig-cache', 'site-packages', 'test', 'tests', 't', 'spec']);

/** Of these the ones that can also be a package of the app itself, in the languages where a folder is one. */
const MAYBE_CODE = new Set(['bin', 'public', 'storage', 'cache', 'log']);

/** Whether a file or folder is a folder or in it. */
const isIn = (p, dir) => !!p && !!dir && p.startsWith(dir) && /^(?:$|[\\/])/.test(p.slice(dir.length));

/** The declarations of a project's files, kept up to date by modification time. */
class ProjectIndex {
  constructor(langId, root, frameworkRoot = null, { recurse = true } = {}) {
    this.langId = langId;
    this.root = root;
    this.recurse = recurse; // false outside a project: only the files next to the open one
    this.visited = 0;
    // The program may stand in a folder of what was built: target/release/lynrs, _build/default/bin/lyno.exe
    this.frameworkRoot = frameworkRoot && frameworkRoot.replace(/[\\/](?:target|zig-out|_build[\\/]default)$/, '');
    this.files = new Map(); // path -> { mtime, size, light, index }
    this.listed = 0;
    this.paths = [];
    this.dirs = new Map(); // path -> when a file was last added to it or taken away
    this.frameworkListed = 0;
    this.frameworkPaths = [];
    this.manifests = new Map(); // go.mod, pubspec.yaml: path -> { mtime, name }
    // Lyn's own source is no project: then the root is the folder of the open file, but the names start where Lyn's do
    this.ofLyn = !!this.frameworkRoot && (FRAMEWORK_FILES[langId] || []).some((rel) => isIn(root, path.join(this.frameworkRoot, rel.replace(/\/\*\*$/, ''))));
  }

  /** `unsure`: a folder that is only read on when it has code in it. */
  list(dir, depth, out, unsure = false) {
    let entries;
    try {
      this.dirs.set(dir, fs.statSync(dir).mtimeMs);
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch { return; }
    const isCode = (e) => e.isFile() && SPECS[this.langId].exts.includes(path.extname(e.name));
    if (unsure && !entries.some(isCode)) return;
    const others = []; // what other people wrote comes last, so that it never takes the place of the project's own files
    for (const e of entries) {
      if (out.length >= 2000 || ++this.visited > 20000) return;
      if (e.name.startsWith('.')) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!this.recurse || depth >= 8 || (this.langId === 'lyno' && /^_(?:build|opam)$/.test(e.name))) continue; // dune copies the sources there
        const maybe = !!MODULES[this.langId] && MAYBE_CODE.has(e.name); // Go's internal/cache, dune's bin
        if (/^(?:deps|_build)$/.test(e.name)) others.push(full);
        else if (maybe || !SKIP_DIRS.has(e.name)) this.list(full, depth + 1, out, maybe);
      } else if (isCode(e)) out.push(full);
    }
    for (const full of others) this.list(full, depth + 1, out);
  }

  /** Whether a file was added to a folder or taken away since the folders were read. */
  moved() {
    for (const [dir, time] of this.dirs) {
      try { if (fs.statSync(dir).mtimeMs !== time) return true; } catch { return true; }
    }
    return false;
  }

  /** @param {Map<string, string>} open  unsaved text of open editors, by path */
  all(open = new Map()) {
    const now = Date.now();
    if (this.root && (now - this.listed > 3000 || this.moved())) {
      this.paths = [];
      this.visited = 0;
      this.dirs.clear();
      this.list(this.root, 0, this.paths);
      this.listed = now;
    }
    const out = [];
    for (const p of new Set([...this.paths, ...open.keys()])) {
      const idx = this.file(p, open.get(p));
      if (idx) out.push(idx);
    }
    return out;
  }

  /** What go.mod or pubspec.yaml in a folder calls the package there: the imports of its files start with that name. */
  packageOf(dir) {
    const [name, re] = this.langId === 'lynd' ? ['pubspec.yaml', /^name:\s*["']?([\w.-]+)/m] : ['go.mod', /^\s*module\s+"?([^\s"]+)/m];
    try {
      const file = path.join(dir, name);
      const { mtimeMs } = fs.statSync(file);
      const had = this.manifests.get(file);
      if (had && had.mtime === mtimeMs) return had.name;
      const said = (re.exec(fs.readFileSync(file, 'utf8')) || [])[1] || '';
      this.manifests.set(file, { mtime: mtimeMs, name: said });
      return said;
    } catch { return ''; }
  }

  /** Where the names of a file's modules start from: the project, or Lyn's own folder. */
  homeOf(p) {
    if ((isIn(p, this.root) && !this.ofLyn) || !isIn(p, this.frameworkRoot)) return { root: this.root, before: [] };
    const { dir, before } = FRAMEWORK_HOME[this.langId] || { dir: '', before: [] };
    return { root: path.join(this.frameworkRoot, dir), before };
  }

  file(p, unsavedText, light = false) {
    const had = this.files.get(p);
    const fits = had && (light || !had.light);
    const index = (text) => (fits && had.index.text === text ? had.index : indexText(this.langId, text, p, { home: this.homeOf(p), light }));
    if (unsavedText !== undefined) {
      if (fits && had.index.text === unsavedText) return had.index;
      const made = index(unsavedText);
      this.files.set(p, { mtime: -1, size: -1, light, index: made });
      return made;
    }
    try {
      const st = fs.statSync(p);
      if (fits && had.mtime === st.mtimeMs && had.size === st.size) return had.index;
      if (st.size > 512 * 1024) return null;
      const made = index(fs.readFileSync(p, 'utf8'));
      this.files.set(p, { mtime: st.mtimeMs, size: st.size, light: light && !(fits && !had.light && made === had.index), index: made });
      return made;
    } catch {
      this.files.delete(p);
      return null;
    }
  }

  /** The source files in one of Lyn's own folders, and with `deep` in the folders in it. */
  listFramework(dir, deep, out) {
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
    for (const e of entries) {
      if (out.length >= 600 || e.name.startsWith('.')) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (deep > 0 && !INTERNAL_DIRS.test(e.name)) this.listFramework(full, deep - 1, out);
      } else if (SPECS[this.langId].exts.includes(path.extname(e.name)) && !/_test\.|\.test\./.test(e.name)) out.push(full);
    }
    return out;
  }

  /**
   * Lyn's own helpers. Of a Go file also the packages of Lyn that it imports.
   * @param {Map<string, string>} open
   * @param {object|null} doc  the file the question is about
   */
  frameworkFiles(open = new Map(), doc = null) {
    if (!this.frameworkRoot) return [];
    const now = Date.now();
    if (now - this.frameworkListed > 3000) {
      this.frameworkPaths = (FRAMEWORK_FILES[this.langId] || []).flatMap((rel) => this.listFramework(path.join(this.frameworkRoot, rel.replace(/\/\*\*$/, '')), rel.endsWith('/**') ? 4 : 0, []));
      this.frameworkListed = now;
    }
    const paths = new Set(this.frameworkPaths);
    if (this.langId === 'lyng' && doc) {
      for (const l of doc.links) {
        const m = /\/lyn-go\/(.+)$/.exec(l.path[0]);
        if (m) for (const p of this.listFramework(path.join(this.frameworkRoot, m[1]), 0, [])) paths.add(p);
      }
    }
    return [...paths].map((p) => this.file(p, open.get(p), true)).filter(Boolean);
  }
}

/**
 * What stands before a name: `CoopStore.` -> "CoopStore", `Coop::Store->` -> "Coop::Store", `$member->` -> "$member".
 * In C++, Rust and Tcl only the last part: `lyn::Db::` -> "Db".
 */
function qualifierBefore(langId, code, at) {
  const before = code.slice(Math.max(0, at - 160), at);
  const sep = MODULES[langId] ? MODULES[langId].sep : '';
  const m = langId === 'lynp' || langId === 'lyn'
    ? /(\$?[A-Za-z_\\][\w\\]*(?:::\w+)*)\s*(?:->|::)$/.exec(before)
    : langId === 'lynr' ? /([A-Za-z_][\w:]*)\s*&?\.$|([A-Z]\w*)::$/.exec(before)
      : langId === 'lynmojo' ? /(\w+)\s*\.$/.exec(before)
        : sep === '::' ? /([A-Za-z_]\w*)(?:<[^<>()]*>)?\s*(?:\??\.|->|::)$/.exec(before)
          : sep === '.' ? /(\w+)\s*[?!]?\.$/.exec(before) // not `~label:value`, `rows[from:to]`, `first::rest`
            : /(\w+)\s*[?!]?[.:]$/.exec(before);
  if (m) return m[1] || m[2];
  return (sep === '.' ? /[^\s.]\s*\??\.$/ : /(?:->|::|[^\s.]\s*\??\.)$/).test(before) && !/\d\.$/.test(before) ? '' : null; // '': the result of an expression
}

const lastPart = (name) => name.split(/::|\\|\./).pop();

/** A Go file that imports lyn with a dot writes lyn's names bare: `func Page() Node`, `State(0)` (lyn-go 0.8). */
const lynDotImport = (text) => /^[ \t]*(?:import[ \t]+)?\.[ \t]+"github\.com\/lynjsx\/lyn-go\/lyn"/m.test(text);

/** lyn-go 0.8: a plain tag names a component of any package; its own file, then its own package, come first. */
function pickComponent(comps, file) {
  return comps.find((s) => s.file === file) || comps.find((s) => path.dirname(s.file) === path.dirname(file)) || comps[0];
}

/** Dots that no member follows: `0..store::MOST`, `rows ...store.Row`, Dart's `...store.all()`, Gleam's `a >. store.most()`. */
const LOOSE_DOTS = { lynd: /\.{3}\s*$/, lyngl: /(?:\.+|[-+*/<>=])\.\s*$/ };

/**
 * The names before the separator that ends at `at`: `lyn::Db::` -> ['lyn', 'Db']; null when they follow an expression.
 * `code`: the text with blanks for its comments, so that a sentence above the line is none.
 */
function pathBefore(langId, code, at) {
  const before = code.slice(Math.max(0, at - 200), at);
  const sep = /(?:::|->|[.:])$/.exec(before);
  if (!sep) return null;
  const re = sep[0] === '::' ? /(?:[A-Za-z_]\w*(?:<[^<>()]*>)?::)*$/ : sep[0] === ':' ? /[A-Za-z_]\w*\s*:$/
    : langId === 'lyncpp' ? /(?:[A-Za-z_]\w*\s*(?:\.|->))*$/ : /(?:[A-Za-z_]\w*!?\s*\.)*$/;
  const m = re.exec(before);
  if (!m) return null;
  const parts = m[0].split(/::|->|[.:]/).slice(0, -1).map((p) => p.trim().replace(/<.*$/, ''));
  const rest = before.slice(0, m.index).replace(LOOSE_DOTS[langId] || /\.{2,}\s*$/, ' ');
  const absolute = sep[0] === '::' && (parts.length ? /(?:^|[^\w>)\]}:])::$/.test(rest) : /(?:^|[^\w>)\]}:])::$/.test(before));
  if (!absolute && (/[.\w)\]}>]\s*\.\s*$|::$|->$/.test(rest) || !parts.length)) return null;
  return { parts, sep: sep[0], absolute, start: at - before.length + m.index };
}

/** How many folders two files share, for the nearest of several modules with one name. */
function shared(a, b) {
  let i = 0;
  let last = 0;
  while (i < a.length && a[i] === b[i]) { if (/[\\/]/.test(a[i])) last = i; i++; }
  return last;
}

/** What only stands before the names of modules: a name to type, but no place to go to. */
const folderOf = (name, signature) => ({ name, kind: 'module', folder: true, type: '', owner: '', signature, doc: '' });

/** One question's view of a project: its files and Lyn's own, read once, and the modules in them by their full names. */
class View {
  constructor(project, doc, open) {
    this.project = project;
    this.langId = project.langId;
    this.doc = doc;
    this.open = open;
    this.own = project.all(open);
  }

  get framework() {
    if (!this.lyn) this.lyn = this.project.frameworkFiles(this.open, this.doc);
    return this.lyn;
  }

  get files() {
    if (!this.both) this.both = this.own.concat(this.framework);
    return this.both;
  }

  isFramework(symbol) {
    return !!symbol && this.framework.some((f) => f.file === symbol.file);
  }

  /** Whether the open file can name something in a module: not what is private there, or in Rust to another crate. */
  sees(s) {
    return s.file === this.doc.file || !(s.hidden || (s.inCrate && this.isFramework(s) !== this.isFramework(this.doc)));
  }

  /** The modules in a module that the open file can name. */
  within(full) {
    const own = `${keyOf((this.doc.modules[0] || { path: [] }).path)}/`;
    return [...(this.table.inside.get(keyOf(full)) || new Map()).values()]
      .filter((m) => !this.table.locked.has(keyOf(m.path)) || own.startsWith(m.path.slice(0, -1).map((p) => `${p}/`).join('')));
  }

  /**
   * `blocks`: a module's pieces by its full name; `inside`: the modules in it; `aliases`: names given to others, by the
   * full name, and in `given` by the module they are in; `locked`: private.
   */
  get table() {
    if (this.modules) return this.modules;
    const blocks = new Map();
    const byName = new Map();
    const inside = new Map([['', new Map()]]);
    const aliases = new Map();
    const given = new Map();
    const locked = new Set();
    const put = (map, k, v) => { const list = map.get(k); if (list) list.push(v); else map.set(k, [v]); };
    for (const f of this.files) {
      for (const m of f.modules) {
        put(blocks, keyOf(m.path), m);
        if (this.langId === 'lyng' && f !== this.doc) put(blocks, `package ${m.name}`, m);
        put(byName, m.path[m.path.length - 1], m);
        if (m.isType || (m.quiet && this.langId === 'lynrs')) continue;
        for (let n = m.path.length - 1; n >= 0; n--) {
          const up = keyOf(m.path.slice(0, n));
          let names = inside.get(up);
          if (!names) inside.set(up, names = new Map());
          const had = names.get(m.path[n]);
          if (n === m.path.length - 1) {
            if (!had || had.folder || (had.loose && !m.loose)) names.set(m.path[n], m);
          } else if (had) break;
          else {
            const signature = this.langId === 'lynrs' ? `mod ${m.path[n]}` : m.signature.replace(new RegExp(String.raw`(?:\W+[\w']+){${m.path.length - 1 - n}}$`), '');
            names.set(m.path[n], { ...folderOf(m.path[n], signature), path: m.path.slice(0, n + 1) });
          }
        }
      }
      for (const l of f.links) {
        if (l.kind === 'private') locked.add(keyOf(l.path));
        if (l.kind !== 'alias' || l.to !== Infinity) continue;
        const k = keyOf([...l.scope, l.name]);
        if (aliases.has(k)) continue;
        aliases.set(k, l);
        put(given, keyOf(l.scope), l);
      }
    }
    this.modules = { blocks, byName, inside, aliases, given, locked };
    return this.modules;
  }

  /** The module of the open file that an offset is in, as its full name. */
  here(at) {
    const [m] = this.around(at);
    return m ? m.path : [];
  }

  /** The modules of the open file that an offset is in, the nearest first. */
  around(at) {
    return this.doc.modules.filter((m) => !m.isType && m.begin <= at && at < m.end).sort((a, b) => b.begin - a.begin);
  }

  /** The declaration that a name without a module in front means at an offset, where several modules have that name. */
  nearest(name, at, fit = (list) => list) {
    if (!this.doc.modules.some((m) => !m.isType && !m.whole)) return null;
    for (const scope of this.scopesAt(at)) {
      const list = fit(this.blocksOf(scope).flatMap((b) => b.members).filter((s) => s.name === name && this.sees(s)));
      const own = list.filter((s) => s.file === this.doc.file && s.body !== false);
      if (list.length) return pick(own.length ? own : list, name, this.langId);
    }
    return null;
  }

  /** The full names a short one can be short for at an offset, nearest first. */
  scopesAt(at) {
    const { langId, doc } = this;
    if (!IN_FILES.has(langId)) return [[]];
    const around = outward(this.here(at));
    const opened = doc.links.filter((l) => l.kind === 'open' && l.from <= at && at <= l.to).map((l) => this.find(l.path, l.scopes)).filter(Boolean);
    if (langId === 'lyno') return [around[0], ...opened, ...around.slice(1), ['Lyn', 'Prelude'], ['Lyn']];
    if (langId === 'lynrs') return [...around, ...opened, RUST_PRELUDE];
    return langId === 'lynt' ? [around[0], [], ...around.slice(1)] : [...around, ...opened];
  }

  /** The full name of the module that `parts` means from the first scope that has it. */
  find(parts, scopes, depth = 0) {
    for (const scope of scopes) {
      const full = this.exact([...scope, ...parts], depth);
      if (full && !(this.langId === 'lyno' && scope.length < full.length && keyOf(full) === keyOf((this.doc.modules[0] || { path: [] }).path))) return full;
    }
    return null;
  }

  exact(full, depth = 0) {
    const { blocks, inside, aliases } = this.table;
    if (blocks.has(keyOf(full)) || (full.length && inside.has(keyOf(full)))) return full;
    for (let n = full.length; n > 0 && depth < 6; n--) {
      const l = aliases.get(keyOf(full.slice(0, n))) || (this.langId === 'lynrs' && aliases.get(keyOf(['crate', ...full.slice(0, n)])));
      const to = l && this.find(l.path, l.scopes, depth + 1);
      const got = to && this.exact([...to, ...full.slice(n)], depth + 1);
      if (got) return got;
    }
    return null;
  }

  /** The nearest module whose full name ends with `parts`: a project may be in a folder of its own. */
  byEnd(parts) {
    if (this.langId === 'lynpy' && PYTHONS.has(parts[0])) return null;
    const end = keyOf(parts);
    const list = this.langId === 'lynd' ? [...this.table.blocks.values()].flat().filter((m) => `/${m.path[0]}`.endsWith(`/${end}`))
      : (this.table.byName.get(parts[parts.length - 1]) || []).filter((m) => m.path.length >= parts.length && `/${keyOf(m.path)}`.endsWith(`/${end}`));
    let best = null;
    for (const m of list) if (!best || shared(m.file, this.doc.file) > shared(best.file, this.doc.file)) best = m;
    return best ? best.path : null;
  }

  /** The folder of a Go package: where go.mod puts it, else the one that ends most like its import path. */
  goFolder(importPath) {
    const { frameworkRoot } = this.project;
    const { root, name } = this.goModule;
    const ofLyn = /\/lyn-go\/(.+)$/.exec(importPath);
    const own = !!name && (importPath === name || importPath.startsWith(`${name}/`));
    const dir = own ? path.join(root, importPath.slice(name.length)) : ofLyn && frameworkRoot ? path.join(frameworkRoot, ofLyn[1]) : '';
    if (dir && this.table.blocks.has(dir)) return dir;
    if (name && !own && !/^[^/]*\./.test(importPath)) return null; // Go's own `html/template`, not a folder of the app
    let best = null;
    let most = 1; // `runtime` alone is Go's own package, not a folder of that name
    for (const folder of this.table.blocks.keys()) {
      if (folder.startsWith('package ')) continue;
      const a = folder.split(/[\\/]/).reverse();
      const b = importPath.split('/').reverse();
      let n = 0;
      while (n < a.length && n < b.length && a[n] === b[n]) n++;
      if (n > most) { best = folder; most = n; }
    }
    return best;
  }

  /** The nearest go.mod, in the project's folder or above it: where it is, and what it calls the module there. */
  get goModule() {
    for (let dir = this.goMod ? '' : this.project.root; dir; dir = path.dirname(dir) === dir ? '' : path.dirname(dir)) {
      const name = this.project.packageOf(dir);
      if (name) { this.goMod = { root: dir, name }; break; }
    }
    return this.goMod || (this.goMod = { root: '', name: '' });
  }

  /** The file that a Dart import names: next to the file, or `package:shop/store.dart` in the lib folder of the package shop. */
  dartFile(uri) {
    const m = /^package:([^/]+)\/(.*)$/.exec(uri);
    if (!m) return this.exact([uri]) || this.byEnd([uri]);
    const { root, frameworkRoot } = this.project;
    const own = this.project.packageOf(root);
    for (const dir of [root, frameworkRoot]) {
      const full = dir && this.project.packageOf(dir) === m[1] && this.exact([path.join(dir, 'lib', m[2])]);
      if (full) return full;
    }
    return own ? null : this.byEnd([`lib/${m[2]}`]);
  }

  /** The module an import or an alias of the open file stands for. */
  follow(link, rest = []) {
    if (this.langId === 'lyng') {
      const dir = this.goFolder(link.path[0]);
      return dir && !rest.length ? [dir] : null;
    }
    if (this.langId === 'lynd') return this.dartFile(link.path[0]);
    const full = [...link.path, ...rest];
    return this.find(full, link.scopes) || (link.path[0] === undefined || FOREIGN.test(link.path[0]) ? null : this.byEnd(full));
  }

  /** The full name of the module that is written `parts` at an offset; null: there is none that this place can name. */
  module(parts, at, absolute = false) {
    const { langId, doc } = this;
    const { bound, fold } = MODULES[langId];
    const words = fold ? parts.map((p) => p.toLowerCase()) : parts;
    if (absolute) return words.length ? this.exact(words) : []; // `::` alone: the top
    if (langId === 'lyng') {
      if (words.length > 1) return null;
      const link = doc.links.find((l) => l.name === words[0]) || doc.links.find((l) => !l.name && this.packageName(l) === words[0]);
      // Not imported yet, or no go.mod says where the import leads: any package of that name
      return (link && this.follow(link)) || (link && this.goModule.name ? null : this.exact([`package ${words[0]}`]));
    }
    const link = doc.links.filter((l) => (l.kind === 'import' || (l.kind === 'alias' && l.to !== Infinity)) && l.name === words[0] && l.from <= at && at <= l.to).pop();
    if (link) return this.follow(link, words.slice(1));
    if (bound || FOREIGN.test(words[0])) return null;
    if (langId !== 'lynrs') {
      let full = this.find(words, this.scopesAt(at)) || (langId === 'lynt' ? null : this.byEnd(words));
      if (langId !== 'lyno') return full;
      for (let n = words.length - 1; n > 0 && !full; n--) { // `Request.Current`, when Current is another name for a module
        const up = this.byEnd(words.slice(0, n));
        full = up && this.exact([...up, ...words.slice(n)]);
      }
      return full || (words[0] === 'Lyn' && words.length > 1 ? this.byEnd(words.slice(1)) : null); // in Lyn's own project lib/db.ml is Lyn.Db
    }
    // Rust: `crate::bootstrap` is the file that lyn.json names, and a type can be named without its module
    const rest = words[0] === 'crate' || words[0] === 'self' || words[0] === 'super' ? words.filter((w, i) => i && w !== 'super') : words;
    const used = words[0] === rest[0] && doc.links.filter((l) => l.kind === 'alias' && l.name === words[0]).pop();
    if (used && FOREIGN.test(used.path[0])) return null; // after `use std::env` that is no env.rs of the project
    if (!rest.length) return words[0] !== 'crate' ? this.here(at).slice(0, words[0] === 'self' ? undefined : -words.length) : this.crate().length ? this.crate() : ['crate'];
    const found = this.find(rest, words[0] === 'crate' ? [this.crate(), []] : this.scopesAt(at));
    if (found) return found;
    for (let i = 0; i < rest.length; i++) {
      const full = this.byEnd(rest.slice(i));
      if (full) return full;
    }
    return null;
  }

  crate() {
    const m = this.doc.modules[0];
    return m && this.isFramework(m) ? ['lyn'] : [];
  }

  packageName(link) {
    const dir = this.goFolder(link.path[0]);
    return dir ? this.table.blocks.get(dir)[0].name : link.path[0].replace(/[/.]v\d+$/, '').split('/').pop(); // `example.com/zap/v2`
  }

  /** The pieces of a module: all blocks of a namespace, but only the nearest of several files with one name. */
  blocksOf(full) {
    const list = this.table.blocks.get(keyOf(full)) || [];
    if (list.length < 2 || !list.every((m) => m.whole)) return list;
    return [list.reduce((best, m) => (shared(m.file, this.doc.file) > shared(best.file, this.doc.file) ? m : best))];
  }

  /** What can stand after a module's name: its own names, what it includes, and the modules in it. */
  inModule(full, seen = new Set()) {
    if (seen.has(keyOf(full))) return [];
    seen.add(keyOf(full));
    const out = [];
    for (const b of this.blocksOf(full)) {
      out.push(...b.members.filter((s) => this.sees(s)));
      for (const l of b.includes) {
        const to = this.follow(l);
        if (to) out.push(...this.inModule(to, seen));
      }
    }
    const root = this.langId === 'lynrs' && keyOf(full) === 'crate'; // the crate of an app: its modules, without Lyn's
    out.push(...this.within(root ? [] : full).filter((m) => !root || m.name !== 'lyn'));
    if (this.langId === 'lyncpp' && full.length === 1 && full[0] === 'lyn' && isPage('lyncpp', this.doc.file)) out.push(...this.cppState());
    for (const l of this.table.given.get(keyOf(full)) || []) {
      if (/^lyn(?:rs|py)$/.test(this.langId) && !l.shown) continue;
      const to = this.find(l.path, l.scopes);
      const s = to && !this.blocksOf(to).some((b) => b.isType) ? this.symbolOf(to) : this.named(l.path, l.scopes);
      if (s) out.push({ ...s, name: l.name });
    }
    return out;
  }

  /** A page writes `lyn::state(0)`; the compiler makes it a call of the function of that name in lyn::rt. */
  cppState() {
    const said = {
      state: ['auto x = lyn::state(first)', 'A value that the browser may change'],
      context: ['auto x = lyn::context("name", first)', 'State that all components share under one name'],
      live: ['auto x = lyn::live("channel", first)', 'State that follows a live channel'],
    };
    return this.blocksOf(['lyn', 'rt']).flatMap((b) => b.members).filter((s) => Object.hasOwn(said, s.name))
      .map((s) => ({ ...s, signature: said[s.name][0], doc: said[s.name][1] }));
  }

  /** The type or function that a full name ends with, also when a `pub use` brought it there: `lyn::Json`. */
  named(full, scopes = [[]], depth = 0) {
    const name = full[full.length - 1];
    const up = full.slice(0, -1);
    const to = up.length ? this.find(up, scopes) || this.byEnd(up) : this.langId === 'lynrs' ? ['crate'] : null;
    if (!to) return null;
    const s = this.blocksOf(to).flatMap((b) => b.members).find((x) => x.name === name);
    if (s || depth > 5) return s || null;
    const l = this.table.aliases.get(keyOf([...to, name]));
    return l ? this.named(l.path, l.scopes, depth + 1) : null;
  }

  /** What an import names when that is no module: `from lyn.db import Db`, `import lyn/json.{JArr}`. */
  imported(link) {
    return this.named(link.path, link.scopes);
  }

  /** A module as something to show and go to: the piece that declares `member`, else the first that says something. */
  symbolOf(full, member = '') {
    const list = this.blocksOf(full).filter((b) => !b.isType);
    return list.find((b) => member && this.langId !== 'lyng' && b.members.some((s) => s.name === member)) || list.find((b) => b.doc && !b.loose)
      || list.find((b) => !b.loose) || list[0] || null;
  }

  /** The modules that can be named at an offset, as they are written there. */
  names(at, importing = false) {
    const { langId, doc, table } = this;
    const out = [];
    const add = (name, full) => {
      const s = full && (this.symbolOf(full) || (table.inside.get(keyOf(full.slice(0, -1))) || new Map()).get(full[full.length - 1]));
      if (s) out.push(s.name === name ? s : { ...s, name });
    };
    if (langId === 'lyng') for (const l of doc.links) add(l.name || this.packageName(l), this.follow(l));
    for (const l of doc.links) {
      if (langId === 'lyng' || !l.name || (l.kind !== 'import' && l.kind !== 'alias') || l.from > at || at > l.to) continue;
      const had = out.length;
      add(l.name, this.follow(l));
      const s = out.length > had ? null : this.imported(l); // `from lyn.db import Db`
      if (s) out.push(s.name === l.name ? s : { ...s, name: l.name });
    }
    if ((MODULES[langId].bound || langId === 'lynpa') && !importing) return out;
    if (langId === 'lynrs') { // the types that `use lyn::rt::prelude::*` brings in; the compiler writes that line into a page
      const opened = doc.links.filter((l) => l.kind === 'open').map((l) => this.follow(l));
      if (isPage('lynrs', doc.file)) opened.push(this.exact(RUST_PRELUDE));
      for (const full of opened) if (full) out.push(...this.inModule(full).filter((s) => s.kind === 'class' || s.kind === 'module'));
    }
    for (const scope of this.scopesAt(at)) {
      out.push(...this.within(scope).filter((m) => !(langId === 'lynroc' && !importing && m.quiet)));
      if (langId !== 'lynrs') for (const l of table.given.get(keyOf(scope)) || []) add(l.name, this.find(l.path, l.scopes));
    }
    return out;
  }
}

/** Elixir: the short names a file has for modules: `alias Coop.Store`, `alias Coop.Store, as: S`, `alias Coop.{Store, Money}`. */
function elixirAliases(text) {
  const out = new Map();
  for (const m of text.matchAll(/^[ \t]*alias\s+(?<path>[A-Z]\w*(?:\.[A-Z]\w*)*)(?:\.\{(?<names>[^}]*)\})?(?:,\s*as:\s*(?<as>[A-Z]\w*))?/gm)) {
    for (const name of m.groups.names ? m.groups.names.match(/[A-Z][\w.]*/g) || [] : ['']) {
      const full = name ? `${m.groups.path}.${name}` : m.groups.path;
      out.set(m.groups.as || lastPart(full), full);
    }
  }
  return out;
}

/** Elixir: the names that can follow `Coop.Ui.` when there are modules such as Coop.Ui.Pages. */
function elixirModulesIn(view, at) {
  const { text } = view.doc;
  const before = /(?<![\w.])(?:[A-Z]\w*\.)+$/.exec(text.slice(Math.max(0, at - 160), at));
  const out = new Map();
  for (const f of before ? view.files : []) {
    for (const s of f.symbols) {
      if (s.kind !== 'class' || !s.name.startsWith(before[0])) continue;
      const name = s.name.slice(before[0].length).split('.')[0];
      if (s.name === before[0] + name) out.set(name, { ...s, name });
      else if (!out.has(name)) out.set(name, folderOf(name, before[0] + name));
    }
  }
  return [...out.values()];
}

const FOREIGN = /^(?:std|core|alloc)$/;

/** Python's own modules with a name that a file of an app can have too: `import queue` is that one, unless queue.py is at the top. */
const PYTHONS = new Set(('array ast calendar cmd code collections compression concurrent copy csv curses dis email enum errno fractions gettext '
  + 'glob html http inspect io json keyword locale logging mailbox math mimetypes numbers operator os parser pickle platform pprint profile queue '
  + 'random re resource sched secrets select selectors shelve shutil signal site socket sqlite3 ssl stat statistics string struct subprocess sys '
  + 'tempfile test textwrap threading time timeit token tokenize trace traceback types typing unittest uuid venv warnings wave xml zipfile zoneinfo').split(' '));
const RUST_PRELUDE = ['lyn', 'native', 'rt', 'prelude'];

/** Members reachable through `qualifier.`: a class, a module, a package, or a variable whose type is a project class. */
function membersOf(view, qualifier, at) {
  const { langId, doc, files } = view;
  const spec = SPECS[langId];
  const isMember = (s) => s.kind === 'function' || s.kind === 'component' || s.kind === 'field';
  const ofClass = (name) => files.flatMap((f) => f.symbols.filter((s) => isMember(s) && s.owner && (s.owner === name || lastPart(s.owner) === lastPart(name)) && !(s.hidden && view.isFramework(s) && !view.isFramework(doc))));

  if (qualifier === 'self' || qualifier === 'this' || qualifier === '$this' || qualifier === '$self' || qualifier === 'cls' || qualifier === 'static' || (qualifier === 'Self' && langId === 'lynrs')) {
    const c = doc.symbols.filter((s) => s.kind === 'class' && s.start < at && at < s.to).pop() || doc.modules.filter((m) => m.isType && m.begin < at && at < m.end).pop();
    return c ? [...ofClass(c.name), ...typeMembers(view, [c.name], at)] : [];
  }
  if (MODULES[langId]) return moduleMembers(view, at, ofClass);
  if (!qualifier) return [];
  const bound = langId === 'lynl' ? new RegExp(String.raw`\blocal\s+${qualifier}\s*=\s*require\s*\(?\s*["']([\w./-]+)["']`).exec(doc.text)
    : langId === 'lynz' ? new RegExp(String.raw`\bconst\s+${qualifier}\s*=\s*@import\("([\w./-]+)"\)`).exec(doc.text) : null;
  if (bound) {
    const rel = langId === 'lynl' ? bound[1].replace(/\./g, '/') : bound[1].replace(/\.zig$/, '');
    const f = files.find((x) => x.file.replace(/(?:\/init)?\.\w+$/, '').endsWith(`/${rel.replace(/^(?:\.\.?\/)+/, '')}`));
    if (f) return f.symbols.filter((s) => (isMember(s) || s.kind === 'class') && s.from === undefined);
  }
  const direct = langId === 'lynx' ? [...ofClass(elixirAliases(doc.text).get(qualifier) || qualifier), ...elixirModulesIn(view, at)] : ofClass(qualifier);
  if (direct.length) return direct;
  const v = findLocal(doc, qualifier, at);
  const own = v ? valueMembers(view, v, at, ofClass) : [];
  return own.length || spec.sigil ? own : direct;
}

/** What a variable has, by its type or by what it was made with: `store = CoopStore.new`, `var store = new CoopStore()`. */
function valueMembers(view, v, at, ofClass) {
  const { doc, langId } = view;
  const type = (v.type || '').replace(/[?*&\[\]]|<.*$/g, '').replace(langId === 'lynrs' ? /'\w+|\b(?:mut|dyn|impl)\b/g : /^\s*const\b/, '').trim();
  if (type && /^[A-Za-z_]/.test(type) && type !== 'var' && type !== 'auto') {
    const own = [...ofClass(type), ...typeMembers(view, type.split('::'), at)];
    if (own.length) return own;
  }
  const made = /=\s*(?:new\s+)?([A-Z][\w:]*)(?:\.new|->new)?\b/.exec(doc.lines[v.line].slice(v.col));
  if (!made) return [];
  const name = langId === 'lynrs' ? made[1].replace(/::[a-z_]\w*$/, '') : made[1]; // `let store = Store::open(db)?`
  return [...ofClass(name), ...typeMembers(view, name.split('::'), at)];
}

/** Rust: the functions in the `impl` blocks of a type. */
function typeMembers(view, parts, at) {
  const full = view.langId === 'lynrs' && view.module(parts, at);
  const blocks = full ? view.blocksOf(full).filter((b) => b.isType) : [];
  return blocks.flatMap((b) => b.members).filter((s) => view.sees(s));
}

/**
 * What can stand after the names before a separator, where they can name a module: the members of a variable, else of
 * a class, and the names in the module.
 */
function moduleMembers(view, at, ofClass) {
  const { doc, langId } = view;
  const { sep } = MODULES[langId];
  const before = pathBefore(langId, doc.scan.code, at);
  if (!before) return [];
  const { parts } = before;
  if (before.sep !== '::' && langId !== 'lyne') {
    const v = localBefore(doc, parts[0], before.start, langId);
    if (v) return parts.length === 1 ? valueMembers(view, v, at, ofClass) : ofClass(parts[parts.length - 1]); // `event.Account.`
  }
  if (before.sep !== sep) return [];
  const name = parts[parts.length - 1];
  const full = view.module(parts, before.start, before.absolute);
  const type = langId === 'lynrs' || !name ? [] : ofClass(name);
  if (langId === 'lynrs' && full && view.blocksOf(full).some((b) => b.isType)) {
    const files = new Set(view.blocksOf(full).map((b) => b.file)); // of several types with one name, the one that is meant
    return [...ofClass(name).filter((s) => files.has(s.file)), ...typeMembers(view, parts, before.start), ...ofClass(name)];
  }
  if (langId === 'lynrs' && name) type.push(...ofClass(name)); // `::` alone has no name before it
  return [...type, ...(full ? view.inModule(full) : [])];
}

/** A local name that hides a module of the same name: declared above, in a statement that has ended. */
function localBefore(doc, name, at, langId) {
  const fold = MODULES[langId].fold ? (s) => s.toLowerCase() : (s) => s;
  const seen = doc.symbols.filter((s) => s.from !== undefined && fold(s.name) === fold(name) && s.from <= at && at <= s.to && s.start < at).sort((a, b) => b.start - a.start);
  // In `data := State(data.Load())` the second one is still the package
  return seen.find((s) => s.kind !== 'variable' || statementEnds(doc, s.start, at)) || null;
}

/** Whether the statement that declares a variable at `from` ends before `to`: with its line, a `;`, a `{` or an `in`. */
function statementEnds(doc, from, to) {
  const { text, scan: { code } } = doc;
  let depth = 0;
  let last = '';
  for (let i = from; i < to; i++) {
    const c = code[i];
    if (c === '(' || c === '[') depth++;
    else if ((c === ')' || c === ']') && --depth < 0) return true;
    else if (!depth && (c === ';' || c === '{' || (c === '\n' && !/[=,|&+*/.-]/.test(last)) || (c === 'i' && /^\Win\W/.test(code.slice(i - 1, i + 3))))) return true;
    if (/\S/.test(text[i])) last = c === ' ' ? '"' : c; // a string is blank in the code
  }
  return false;
}

/** Of several declarations of one name the one with a body, with the comment of another one if it has none. */
function pick(list, name, langId) {
  const same = (a, b) => a === b || a === `$${b}` || (langId === 'lynroc' && a === `${b}!`) || (langId === 'lynpa' && a.toLowerCase() === b.toLowerCase());
  let all = list.filter((s) => same(s.name, name));
  if (!all.length && langId === 'lynroc' && /^c_[A-Z]/.test(name)) all = list.filter((s) => same(s.name, name.slice(2))); // how the compiler calls a component
  const best = all.find((s) => s.name === name && s.body !== false) || all.find((s) => s.body !== false) || all[0];
  if (!best || best.doc) return best;
  const said = all.find((s) => s.doc);
  return said ? { ...best, doc: said.doc } : best;
}

/** Of a function that is only declared where it was found, the place in the same module that has its body. */
function withBody(view, s) {
  if (!s || s.body !== false) return s;
  const place = (x) => (x.module ? keyOf(x.module.path) : '');
  const named = (x) => (view.langId === 'lynpa' ? x.name.toLowerCase() : x.name);
  const same = (x) => x.body !== false && x.bodyFrom !== undefined && x.owner === s.owner && named(x) === named(s) && place(x) === place(s)
    && (x.file === s.file || !/^static\b/.test(x.signature || ''));
  for (const f of view.files) {
    const other = f.symbols.find(same);
    if (other) return other.doc ? other : { ...other, doc: s.doc };
  }
  return s;
}

/** The module that a word names by itself: before its separator, in an import, or where it is declared. */
function moduleAt(view, word) {
  const { langId, doc } = view;
  const { sep } = MODULES[langId];
  const declared = doc.modules.find((m) => m.start === word.start && m.name === word.name && !m.isType && !m.quiet);
  if (declared) return declared;
  const typeIn = (full) => {
    const file = view.blocksOf(full).find((b) => b.isType);
    return file && view.files.find((f) => f.file === file.file).symbols.find((s) => s.kind === 'class' && s.name === full[full.length - 1]);
  };
  const next = doc.text.startsWith(sep, word.end) ? /^\w*/.exec(doc.text.slice(word.end + sep.length, word.end + sep.length + 80))[0] : ''; // the piece of a namespace that has it
  const r = doc.refs.find((x) => x.start <= word.start && word.start < x.end);
  if (r) {
    const full = view.follow({ path: r.path, scopes: r.scopes || view.scopesAt(word.start) });
    return full ? view.symbolOf(full, next) || typeIn(full) || null : view.imported({ path: r.path, scopes: r.scopes || [[]] });
  }
  if (!doc.text.startsWith(sep, word.end) || !/^(?:\w|\s|$)/.test(doc.text.slice(word.end + sep.length, word.end + sep.length + 1))) return null;
  const before = pathBefore(langId, doc.scan.code, word.start);
  if (before ? before.sep !== sep : qualifierBefore(langId, doc.text, word.start) !== null) return null; // a field of a value: `order.store.name`
  const parts = [...(before ? before.parts : []), word.name];
  if (sep === '.' && localBefore(doc, parts[0], before ? before.start : word.start, langId)) return null;
  // A class goes before a file of its name. What OCaml and Erlang have as a class is a module itself: `module M = Money`, `-module(shop).`
  if (parts.length === 1 && !/^lyn[oe]$/.test(langId) && view.own.some((f) => f.symbols.some((s) => s.kind === 'class' && s.name === word.name))) return null;
  const full = view.module(parts, word.start, !!before && before.absolute);
  if (!full) return null;
  return view.symbolOf(full, next) || typeIn(full) || null;
}

/** What fits where something is imported: the modules there are, or the names in the one that is said; null: this is no import. */
function importNames(view, from) {
  const { langId, doc } = view;
  const { text } = doc;
  const line = text.slice(Math.max(0, text.lastIndexOf('\n', from - 1) + 1), from);
  const above = text.slice(Math.max(0, from - 1500), from); // a list of names can take several lines
  const namesIn = (parts) => {
    const full = view.follow({ path: parts, scopes: [[]] });
    return full ? view.inModule(full) : null;
  };
  if (langId === 'lyngl') {
    const m = /^[ \t]*import\s+((?:\w+\/)*)$/.exec(line);
    if (m) return view.within(m[1].split('/').filter(Boolean));
    const list = /(?:^|\n)[ \t]*import[ \t]+([\w/]+)\.\{(?:[^{}]*,)?\s*(type\s+)?$/.exec(above); // `import lyn/json.{type JVal, JArr}`
    const all = list && namesIn(list[1].split('/'));
    return all && all.filter((s) => (s.kind === 'class') === !!list[2]);
  }
  if (langId === 'lynpy') {
    // What the dots of `from ..store import find` mean: the file's own folder, the one around it, ...
    const here = doc.modules[0].path;
    const folder = (dots) => here.slice(0, dots.length ? Math.max(0, here.length - dots.length + (path.basename(doc.file) === '__init__.py' ? 1 : 0)) : 0);
    const m = /^[ \t]*(?:from[ \t]+(\.*)|import[ \t]+(?:[\w. ]+,)*[ \t]*)((?:\w+\.)*)$/.exec(line);
    if (m) return view.within([...folder(m[1] || ''), ...m[2].split('.').filter(Boolean)]);
    const list = /(?:^|\n)[ \t]*from[ \t]+(\.*)([\w.]*)[ \t]+import[ \t]+(?:\((?:[^()]*,)?\s*|(?:[^()\n]*,)?[ \t]*)$/.exec(above);
    return list && namesIn([...folder(list[1]), ...list[2].split('.').filter(Boolean)]);
  }
  if (langId === 'lynroc') return /^[ \t]*import\s+(?:[a-z_]\w*\.)?$/.test(line) ? view.names(from, true) : null;
  if (langId === 'lynpa') return /\buses\b[^;]*$/i.test(above) ? view.names(from, true) : null;
  if (langId === 'lynrs') {
    // In `use crate::{money, store::{Row, rows::` the names before the cursor are crate, store and rows
    const m = /(?:^|[;}\n])\s*(?:pub(?:\([^)]*\))?\s+)?use\s+([^;]*(?:::|[{,])\s*)$/.exec(doc.scan.code.slice(Math.max(0, from - 1500), from));
    if (!m || !m[1].includes('{')) return null;
    const outer = [];
    let parts = [];
    for (const [t] of m[1].matchAll(/\w+|[{},]/g)) {
      if (t === '{') outer.push(parts); else if (t === '}') outer.pop();
      if (/\w/.test(t)) parts.push(t); else parts = [];
    }
    const full = view.module([...outer.flat(), ...parts], from);
    return full ? view.inModule(full) : null;
  }
  return null;
}

/** The declaration of a local name visible at `at`: the closest one above, else the first one in scope. */
function findLocal(doc, name, at) {
  if (doc.langId === 'lynmojo') return mojo.findLocal(doc, name, at);
  const seen = doc.symbols.filter((s) => s.from !== undefined && s.name === name && s.from <= at && at <= s.to);
  const above = seen.filter((s) => s.start <= at);
  return above.sort((a, b) => b.start - a.start)[0] || seen[0] || null;
}

/** The name at an offset, if it is one in code (not in text, a string or a comment). */
function wordAt(langId, doc, at) {
  const { text } = doc;
  const isWord = (c) => c !== undefined && (/\w/.test(c) || (langId === 'lyncb' && c === '-'));
  let start = at;
  let end = at;
  while (start > 0 && isWord(text[start - 1])) start--;
  while (isWord(text[end])) end++;
  while (start < end && text[start] === '-') start++;
  while (end > start && text[end - 1] === '-') end--;
  if (start === end || /\d/.test(text[start])) return null;
  if ((langId === 'lynr' || langId === 'lynx') && /[?!]/.test(text[end] || '') && text[end + 1] !== '=') end++;
  if (langId === 'lynroc' && text[end] === '!' && text[end + 1] !== '=') end++;
  const kind = doc.scan.kinds[start];
  if (kind === TEXT) return null;
  let name = text.slice(start, end);
  let sigil = '';
  if (SPECS[langId].sigil) {
    sigil = /[$@%]/.test(text[start - 1] || '') ? text[start - 1] : '';
    if (sigil) name = sigil + name;
  }
  const tclRef = SPECS[langId].tclSigil && text[start - 1] === '$';
  if (kind === LITERAL && !sigil && !tclRef) return null; // "$name" in a Perl, PHP or Tcl string is a variable
  const tag = kind === TAG && (text[start - 1] === '<' || text.slice(start - 2, start) === '</' || /<\/?[\w]+\.$/.test(text.slice(Math.max(0, start - 60), start)));
  if (kind === TAG && !tag) return null;
  return { name, start: start - sigil.length, end, tag };
}

/** @returns {{symbol: object, word: object, framework: boolean}|null} */
function resolveAt(project, file, text, at, others = new Map()) {
  const doc = project.file(file, text);
  const { langId } = project;
  const word = wordAt(langId, doc, at);
  if (!word) return null;
  const view = new View(project, doc, new Map(others).set(file, text));
  const hit = (symbol, framework = false) => (symbol && !symbol.folder ? { symbol, word, framework } : null);
  if (langId === 'lynmojo') {
    const symbol = mojo.resolve(mojo.context(project, doc, view.open), word);
    return hit(symbol, !!symbol && project.frameworkFiles().some((f) => f.file === symbol.file));
  }
  if (word.tag) {
    if (!/^[A-Z]/.test(word.name) && !/\.$/.test(text.slice(0, word.start))) return null;
    const comps = view.own.flatMap((f) => f.symbols.filter((s) => s.kind === 'component' && s.name === word.name));
    return hit(pickComponent(comps, file));
  }
  if (langId === 'lynp') {
    if (text[word.start - 1] === '{' && text[word.end] === '}' && /[\w>\]}]/.test(text[word.start - 2] || '')) return null; // a hash key
    const full = /[\w:]*$/.exec(text.slice(Math.max(0, word.start - 120), word.start))[0] + word.name;
    const tail = /^(?:::\w+)*/.exec(text.slice(word.end, word.end + 120))[0];
    const pkg = view.own.flatMap((f) => f.symbols).find((s) => s.kind === 'class' && s.name === full + tail);
    if (pkg) return hit(pkg);
  }
  if (langId === 'lynx' && /^[A-Z]/.test(word.name)) { // `Coop.Ui.Pages`, or what `alias` calls it here
    const before = /(?:[A-Z]\w*\.)*$/.exec(text.slice(Math.max(0, word.start - 160), word.start))[0];
    const full = before ? before + word.name : elixirAliases(text).get(word.name);
    const named = full && view.files.flatMap((f) => f.symbols).find((s) => s.kind === 'class' && s.name === full);
    if (named) return hit(named, view.isFramework(named));
  }
  const module = MODULES[langId] ? moduleAt(view, word) : null;
  if (module) return hit(module, view.isFramework(module));
  const at0 = doc.symbols.find((s) => s.start === word.start && s.name === word.name);
  if (at0) return hit(at0);
  const type = langId === 'lyno' && ocamlTypeAt(doc.scan.code, word.start);
  const fit = (list) => (langId === 'lyno' ? [...list.filter((s) => (s.kind === 'class') === type), ...list.filter((s) => (s.kind === 'class') !== type)] : list);
  const qualifier = word.name.startsWith('$') ? null : qualifierBefore(langId, text, word.start);
  if (qualifier !== null && !(langId === 'lynl' && text[word.start - 1] === ':' && qualifier === '')) {
    const m = pick(fit(membersOf(view, qualifier, word.start)), word.name, langId);
    return hit(m, view.isFramework(m));
  }
  let local = findLocal(doc, word.name, at);
  if (!local && langId === 'lynp') { // $items[0] and $h{k} are elements of @items and %h
    const alt = { '[': '@', '{': '%' }[text[word.end]];
    if (alt) local = findLocal(doc, alt + word.name.slice(1), at);
  }
  if (local) return hit(local);
  if (/^[$@%]/.test(word.name)) return null;
  if (langId === 'lynt') {
    if (text[word.start - 1] === '$') return hit(view.nearest(word.name, word.start, (list) => list.filter((s) => s.kind === 'field')) || doc.symbols.find((s) => s.kind === 'field' && s.name === word.name));
    if (/\w:$/.test(text.slice(Math.max(0, word.start - 2), word.start))) return null; // the type in `{id:int}`
  }
  if (langId === 'lyncpp') { // in a class, and in `int Shelf::left() { ... }`, its members come before the names of the namespace
    const cls = doc.symbols.filter((s) => s.kind === 'class' && s.start < at && at < s.to).pop();
    const fn = doc.symbols.find((s) => s.owner && s.bodyFrom <= at && at < s.to);
    const owner = cls ? cls.name : fn ? fn.owner : '';
    const own = owner && owner !== word.name && pick(view.own.flatMap((f) => f.symbols.filter((s) => s.owner === owner && s.from === undefined && s.name === word.name)), word.name, langId);
    if (own) return hit(own);
  }
  const near = MODULES[langId] && view.nearest(word.name, word.start, fit);
  if (near) return hit(withBody(view, near), view.isFramework(near));
  const top = doc.symbols.filter((s) => s.from === undefined);
  const here = fit(top.filter((s) => s.name === word.name && !(langId === 'lynrs' && s.member)))[0] // `Json` is a type, also below `enum Kind { Json }`
    || (langId === 'lynroc' ? top.find((s) => s.name === `${word.name}!`) : null);
  if (here) return hit(withBody(view, here));
  const link = MODULES[langId] && doc.links.find((l) => l.name === word.name && (l.kind === 'import' || l.kind === 'alias'));
  const imported = link && view.imported(link);
  if (imported) return hit(imported, view.isFramework(imported));
  const files = view.own;
  const visible = (f, s) => s.from === undefined && !s.member && !(s.away && s.kind === 'field') && !(langId === 'lyno' && s.module && !s.module.whole) && (s.name === word.name || (langId === 'lynroc' && s.name === `${word.name}!`)) && (s.kind === 'class' || (!s.owner && (langId !== 'lyng' || path.dirname(f.file) === path.dirname(file))));
  for (const f of files) {
    const s = f.symbols.find((x) => visible(f, x) || (x.kind === 'class' && lastPart(x.name) === word.name));
    if (s) return hit(withBody(view, s));
  }
  for (const f of view.framework) {
    if (!HELPER_FILE.test(path.basename(f.file)) && langId !== 'lyng') continue;
    const s = f.symbols.find((x) => x.name === word.name && x.kind !== 'parameter' && x.from === undefined);
    if (s && langId !== 'lyng') return hit(s, true);
    if (s && f.pkg === 'lyn' && !s.owner && /^[A-Z]/.test(s.name) && lynDotImport(text)) return hit(s, true);
  }
  const cls = view.framework.flatMap((f) => f.symbols).find((s) => s.kind === 'class' && s.name === word.name);
  return hit(cls, true);
}

/**
 * What fits at an offset.
 * @returns {{mode: 'none'|'tag'|'props'|'attributes'|'member'|'code', qualifier: string, from: number, items: Array<object>}}
 * `from` is where the name being typed starts. An item is a symbol, `{name, kind: 'html'}` or `{name, kind: 'prop'}`.
 */
function completeAt(project, file, text, at, others = new Map()) {
  const doc = project.file(file, text);
  const view = new View(project, doc, new Map(others).set(file, text));
  const { langId } = project;
  let from = at;
  while (from > 0 && (/\w/.test(text[from - 1]) || (langId === 'lyncb' && text[from - 1] === '-'))) from--;
  const dedupe = (list) => {
    const seen = new Set();
    return list.filter((s) => !(s.kind === 'function' ? ownWordsOf(langId) : keywordsOf(langId)).has(s.name) && !seen.has(s.name) && seen.add(s.name));
  };
  const reply = (mode, items, extra = {}) => Object.assign({ mode, qualifier: '', from, items: dedupe(items) }, extra);
  const kinds = doc.scan.kinds;
  const before = text.slice(Math.max(0, from - 80), from);

  if (/<\/?$/.test(before) && (kinds[from - 1] === TAG || kinds[from - 1] === TEXT || from === at)) {
    if (before.endsWith('</')) {
      const t = doc.scan.tags.filter((x) => x.start < from - 2 && x.end > x.nameEnd - 1 && (x.close === undefined || x.close >= from - 2) && !VOID_TAGS.has(x.name) && text.slice(x.end - 2, x.end) !== '/>').pop();
      return reply('tag', t ? [{ name: t.name, kind: 'html' }] : []);
    }
    const comps = langId === 'lynmojo' ? mojo.tags(mojo.context(project, doc, view.open))
      : view.own.flatMap((f) => f.symbols.filter((s) => s.kind === 'component'));
    if (langId === 'lyng') comps.sort((a, b) => (path.dirname(b.file) === path.dirname(file)) - (path.dirname(a.file) === path.dirname(file)));
    return reply('tag', [...comps, ...HTML_TAGS.map((name) => ({ name, kind: 'html' }))]);
  }
  const kind = doc.scan.holes.has(from) ? CODE : from < at && kinds[from] === TEXT ? TEXT : from > 0 ? kinds[from - 1] : CODE; // TEXT: a word right after a tag
  const sigil = SPECS[langId].sigil && /[$@%]/.test(text[from - 1] || '') ? text[from - 1] : '';
  if (kind === TAG) {
    const tag = doc.scan.tags.filter((t) => t.start < from && from <= t.end).pop();
    if (!tag || !/\s$/.test(before)) return reply('none', []);
    if (!/^[A-Z]/.test(lastPart(tag.name))) return reply('attributes', []);
    if (langId === 'lynmojo') return reply('props', mojo.propsOf(mojo.context(project, doc, view.open), tag.name));
    const comp = pickComponent(view.own.flatMap((f) => f.symbols).filter((s) => s.kind === 'component' && s.name === lastPart(tag.name)), file);
    const params = comp ? parseParams(SPECS[langId].params, comp.params, 0, keywordsOf(langId)) : [];
    return reply('props', params.filter((p) => !/^\$?children$/i.test(p.name)).map((p) => ({ name: (p.label || p.name).replace(/^\$/, ''), kind: 'prop', type: p.type })));
  }
  const inTemplate = langId === 'lynmojo' && from < at && text[from - 1] === '{' && kinds[from] === CODE; // t"{name}"
  if (kind === TEXT || (kind === LITERAL && !sigil && !inTemplate)) return reply('none', []);

  if (langId === 'lynmojo') {
    const ctx = mojo.context(project, doc, view.open);
    const dot = mojo.dotBefore(text, from);
    if (dot < 0) return reply('code', mojo.names(ctx, at, from));
    return reply('member', mojo.membersBefore(ctx, dot).filter((s) => !s.name.startsWith('__')), { qualifier: qualifierBefore(langId, text, from) || '' });
  }

  const nameFrom = from - sigil.length;
  const importing = MODULES[langId] ? importNames(view, from) : null;
  if (importing) return reply('member', importing);
  const qualifier = sigil ? null : qualifierBefore(langId, text, from);
  if (qualifier !== null) {
    // A component is a tag in OCaml and Gleam, no function to call. Roc's compiler gives it another name: `Board!` is c_Board!
    const found = membersOf(view, qualifier, from).filter((s) => !s.name.startsWith('__') && !(s.kind === 'component' && /^lyn(?:o|gl)$/.test(langId)));
    const named = (s) => (langId === 'lynroc' && /^[A-Z]/.test(s.name) && !/^(?:class|module)$/.test(s.kind) ? { ...s, name: `c_${s.name}` } : s);
    return reply('member', found.map(named), { qualifier });
  }
  const locals = doc.symbols.filter((s) => s.from !== undefined && s.from <= at && at <= s.to && s.start < nameFrom)
    .sort((a, b) => b.start - a.start);
  if (sigil) return reply('code', locals.filter((s) => s.name.startsWith(sigil)), { from: nameFrom });
  const modules = MODULES[langId] ? view.names(at) : [];
  if (langId === 'lynx') {
    const all = new Map(view.files.flatMap((f) => f.symbols.filter((s) => s.kind === 'class')).map((s) => [s.name, s]));
    for (const [name, full] of elixirAliases(text)) if (all.has(full)) modules.push({ ...all.get(full), name });
  }
  const scopes = langId === 'lyncpp' || langId === 'lyno' ? new Set(view.scopesAt(at).map(keyOf)) : null;
  // Of a module inside a file, and of a C++ namespace that is written like a class, only what can be named here without it
  const bare = (s) => !s.member && (!scopes || !s.module || s.module.whole || scopes.has(keyOf(s.module.path)) || (langId === 'lyncpp' && !/^[A-Z]/.test(s.module.name)));
  const around = IN_FILES.has(langId) ? view.around(at).filter((m) => !m.whole) : [];
  const far = (s) => (around.includes(s.module) ? around.indexOf(s.module) : around.length); // the nearest `namespace x { ... }` first
  const top = doc.symbols.filter((s) => s.from === undefined && bare(s) && (!s.owner || !isPage(langId, file))).sort((a, b) => far(a) - far(b));
  const elsewhere = view.own.filter((f) => f !== doc).flatMap((f) => f.symbols.filter((s) => s.from === undefined && bare(s)
    && (s.kind === 'class' || (!s.owner && s.kind !== 'field' && (langId !== 'lyng' || path.dirname(f.file) === path.dirname(file))))));
  const helpers = view.framework.filter((f) => HELPER_FILE.test(path.basename(f.file)))
    .flatMap((f) => f.symbols.filter((s) => s.kind === 'function' && !s.name.startsWith('_') && !/\bprivate\b/.test(s.signature)));
  if (langId === 'lyng' && lynDotImport(text)) {
    helpers.push(...view.framework.filter((f) => f.pkg === 'lyn')
      .flatMap((f) => f.symbols.filter((s) => /^[A-Z]/.test(s.name) && !s.owner && s.from === undefined && s.kind !== 'parameter')));
  }
  return reply('code', [...locals, ...top, ...elsewhere, ...modules, ...helpers], { from: nameFrom });
}

/** Whether the name at an offset stands in code, a tag or a comment (not between tags), and what is before its dot. */
function qualifierAt(project, file, text, at) {
  const doc = project.file(file, text);
  let start = at;
  while (start > 0 && /\w/.test(text[start - 1])) start--;
  const word = /^\w*/.exec(text.slice(start, start + 100))[0];
  return { word, code: doc.scan.kinds[start] !== TEXT, qualifier: qualifierBefore(project.langId, text, start) };
}

/** One line of code that shows a symbol: a function's signature, or the line that declares a variable, saved or not. */
function describe(index, s) {
  if (s.signature) return s.signature;
  if (index && index.langId === 'lynmojo' && s.type && (s.kind === 'parameter' || s.kind === 'lambda')) return `${s.name}: ${s.type}`;
  const lines = s.lines || (index && index.lines) || []; // the index can be of the file on disk, the symbol of an open editor
  const line = (lines[s.line] || '').trim().replace(/\s*[{(]\s*$/, '');
  if (s.kind === 'parameter' || s.kind === 'lambda') return s.type ? `${s.type} ${s.name}` : s.name;
  if (index && index.langId === 'lynmojo' && s.kind === 'class') return line.replace(/\s*:.*$/, '');
  return line.length > 160 ? `${line.slice(0, 157)}...` : line || s.name;
}

module.exports = { SPECS, keywordsOf, scan, tagProblems, indexText, ProjectIndex, resolveAt, completeAt, describe, qualifierAt };
