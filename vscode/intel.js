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
 */
const SPECS = {
  lyn: {
    exts: ['.lyn', '.php'], line: ['//', '#'], block: ['/*', '*/'], body: 'brace', sigil: true, params: 'php', longStrings: true,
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
    exts: ['.lyng', '.go'], line: ['//'], block: ['/*', '*/'], rawQuote: '`', body: 'brace', params: 'go',
    functions: [/^func\s+(?:\(\s*\w*\s*\*?(?<owner>\w+)(?:\[[^\]]*\])?\s*\)\s*)?(?<name>\w+)(?:\[[^\]]*\])?\s*\(/gm],
    classes: [/^type\s+(?<name>\w+)(?:\[[^\]]*\])?\s+(?:struct|interface)\b/gm],
    consts: [/^(?:var|const)\s+(?<name>\w+)/gm],
    vars: [{ re: /(?<names>\b[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*:=/g }, { re: /^\s+var\s+(?<names>\w+)(?:\s+(?<type>[^\s=]+))?/gm },
      { re: /(?<=^[ \t]+var\s*\(\s*\n(?:[^()]*\n)?)^[ \t]*(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)(?:\s+(?<type>[^\s=]+))?/gm }],
    inner: [/\bfunc\s*\((?<names>[^()]*)\)/g, /\((?<names>\w+(?:\s*,\s*\w+)*)\)\s*=>/g],
  },
  lynr: {
    exts: ['.lynr', '.rb'], line: ['#'], longStrings: true, body: 'indent', params: 'plain', interpolate: '#{',
    functions: [/^[ \t]*def\s+(?:self\.)?(?<name>[A-Za-z_]\w*[?!]?)/gm],
    classes: [/^[ \t]*(?:class|module)\s+(?<name>[A-Z][\w:]*)/gm],
    consts: [/^[ \t]*(?<name>[A-Z][A-Z0-9_]*)\s*=(?!=)/gm],
    vars: [{ re: /(?:^|[;{]|\bthen\b|\bdo\b)[ \t]*(?<names>[a-z_]\w*(?:\s*,\s*[a-z_]\w*)*)\s*(?:\|\|)?=(?![=~>])/gm, first: true }, { re: /\bfor\s+(?<names>[a-z_]\w*)\s+in\b/g }, { re: /\brescue\b[^\n]*=>\s*(?<names>\w+)/g }],
    inner: [/(?:\{|\bdo)\s*\|(?<names>[^|\n]*)\|/g, /->\s*\((?<names>[^()]*)\)/g],
  },
  lynp: {
    exts: ['.lynp', '.pm', '.pl'], line: ['#'], longStrings: true, body: 'brace', sigil: true, params: 'plain',
    functions: [/\bsub\s+(?<name>\w+)/g],
    classes: [/^[ \t]*package\s+(?<name>[\w:]+)/gm],
    vars: [{ re: /\b(?:my|our|state)\s+(?<names>[$@%]\w+|\([^()]*\))/g }],
    inner: [/\bsub\s*\((?<names>[^()]*)\)/g],
  },
  lynpy: {
    exts: ['.lynpy', '.py'], line: ['#'], triple: ['"""', "'''"], body: 'indent', params: 'plain', fstring: true,
    functions: [/^[ \t]*(?:async\s+)?def\s+(?<name>\w+)\s*\(/gm],
    classes: [/^[ \t]*class\s+(?<name>\w+)/gm],
    consts: [/^(?<name>[A-Za-z_]\w*)\s*(?::[^=\n]+)?=(?!=)/gm],
    vars: [
      { re: /^[ \t]+(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*(?::\s*(?<type>[^=\n]+?)\s*)?=(?!=)/gm, first: true },
      { re: /\bfor\s+\(?(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)?\s+in\b/g },
      { re: /\b(?:with|except)\b[^\n:]*\bas\s+(?<names>\w+)/g }, { re: /(?<names>\b[A-Za-z_]\w*)\s*:=/g, first: true }],
    inner: [/\blambda\s+(?<names>[\w\s,*=]+?)\s*:/g],
  },
  lynj: {
    exts: ['.lynj', '.java'], line: ['//'], block: ['/*', '*/'], triple: ['"""'], body: 'brace', params: 'typed',
    functions: [new RegExp(String.raw`^[ \t]*${C_MODS}+(?:<[^>()]*>\s*)?(?<type>[\w.]+(?:<[^;=(){}]*>)?(?:\[\])*)\s+(?<name>\w+)\s*\(`, 'gm')],
    classes: [/\b(?:class|interface|enum|record)\s+(?<name>[A-Z]\w*)/g],
    fields: [new RegExp(String.raw`^[ \t]*${C_MODS}+(?<type>[\w.]+(?:<[^;=(){}]*>)?(?:\[\])*)\s+(?<name>\w+)\s*(?=[=;])`, 'gm')],
    vars: [{ re: new RegExp(String.raw`(?:^|[;{(])[ \t]*(?:final\s+)?(?<type>${C_TYPE})\s+(?<names>[A-Za-z_]\w*)\s*(?=[;:,]|=(?!=))`, 'gm'), multi: true }],
    inner: [/(?<names>\b\w+)\s*->/g, /\((?<names>\w+(?:\s*,\s*\w+)*)\)\s*->/g, /\bcatch\s*\(\s*(?:final\s+)?[\w.| ]+\s(?<names>\w+)\)/g],
  },
  lyncs: {
    exts: ['.lyncs', '.cs'], line: ['//'], block: ['/*', '*/'], triple: ['"""'], body: 'brace', params: 'typed', dollar: true,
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
    exts: ['.lynl', '.lua'], line: ['--'], block: ['--[[', ']]'], body: 'indent', params: 'plain',
    functions: [/^[ \t]*(?:local\s+)?function\s+(?:(?<owner>\w+)[.:])?(?<name>\w+)\s*\(/gm],
    consts: [/^local\s+(?<name>[A-Za-z_]\w*)\s*=/gm],
    vars: [{ re: /^[ \t]+local\s+(?!function\b)(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)/gm }, { re: /\bfor\s+(?<names>\w+(?:\s*,\s*\w+)*)\s*(?:=|in\b)/g }],
    inner: [/\bfunction\s*\((?<names>[^()]*)\)/g],
  },
  lynz: {
    exts: ['.lynz', '.zig'], line: ['//'], lineString: '\\\\', body: 'brace', params: 'plain',
    functions: [/\bfn\s+(?<name>\w+)\s*\(/g],
    classes: [/\bconst\s+(?<name>[A-Z]\w*)\s*=\s*(?:packed\s+|extern\s+)?(?:struct|enum|union)\b/g],
    consts: [/^(?:pub\s+)?(?:const|var)\s+(?<name>\w+)\s*(?::[^=]+)?=/gm],
    vars: [{ re: /^[ \t]+(?:const|var)\s+(?<names>\w+)(?:\s*:\s*(?<type>[^=\n]+?))?\s*=/gm }],
    inner: [/(?:\)|\bcatch|\belse)\s*\|(?<names>[^|\n]*)\|/g, /\((?<names>\w+(?:\s*,\s*\w+)*)\)\s*=>/g],
  },
  lynrs: {
    exts: ['.lynrs', '.rs'], line: ['//'], block: ['/*', '*/'], charQuote: true, body: 'brace', params: 'plain',
    functions: [/\b(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?fn\s+(?<name>\w+)(?:<[^>()]*>)?\s*\(/g],
    classes: [/\b(?:pub(?:\([^)]*\))?\s+)?(?:struct|enum|trait)\s+(?<name>[A-Z]\w*)/g],
    consts: [/^(?:pub(?:\([^)]*\))?\s+)?(?:const|static)\s+(?<name>\w+)\s*(?::[^=]+)?=/gm],
    vars: [
      { re: /\blet\s+(?:mut\s+)?(?<names>[A-Za-z_]\w*)(?:\s*:\s*(?<type>[^=\n;]+?))?\s*=/g },
      { re: /\bfor\s+(?<names>[A-Za-z_]\w*|\([^)\n]*\))\s+in\b/g, style: 'pattern' },
      { re: /\blet\s+(?<names>[(\[A-Z][^=;\n]*?[)\]}]|[A-Z][\w:]*)\s*(?::\s*[^=;\n]+?)?\s*=(?![=>])/g, style: 'pattern' },
      // match arms: `Ok((id, at)) =>`, `Err(err) if ... =>`, `Point { x, .. } =>`, `Some(a) | None =>`
      { re: /(?:^|[{,])[ \t]*(?<names>(?:[A-Z][\w:]*\s*(?:\([^\n]*?\)|\{[^\n]*?\})|\([^\n]*?\)|[a-z_]\w*)(?:\s*\|\s*[^\n=]*?)?)\s*(?:\bif\b[^\n]*?)?=>/gm, style: 'pattern' },
    ],
    inner: [/(?<!\|)\|(?!\|)\s*(?<names>[A-Za-z_]\w*(?:\s*:\s*[^,|]+)?(?:\s*,\s*[A-Za-z_]\w*(?:\s*:\s*[^,|]+)?)*)\s*\|(?!\|)/g],
  },
  lynd: {
    exts: ['.lynd', '.dart'], line: ['//'], block: ['/*', '*/'], triple: ['"""', "'''"], body: 'brace', params: 'typed', interpolate: '${',
    functions: [new RegExp(String.raw`^[ \t]*(?:(?:static|external|abstract|async)\s+)*(?<type>${C_TYPE})\s+(?<name>[A-Za-z_]\w*)(?:<[^>()]*>)?\s*\(`, 'gm')],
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
    exts: ['.lynx', '.ex', '.exs'], line: ['#'], triple: ['"""'], body: 'indent', params: 'plain', interpolate: '#{',
    functions: [/^[ \t]*(?:defcomponent|defp?)\s+(?<name>[A-Za-z_]\w*[?!]?)/gm],
    classes: [/^[ \t]*defmodule\s+(?<name>[A-Z][\w.]*)/gm],
    vars: [
      { re: /(?:^|[;(]|\bdo\b)[ \t]*(?<names>[a-z_]\w*(?:\s*,\s*[a-z_]\w*)*)\s*=(?![=>~])/gm, first: true },
      { re: /(?:^|[;(]|\bdo\b)[ \t]*(?<names>[{%\[](?:[^\n=]|=>)*?[}\]])\s*=(?![=>~])/gm, first: true, style: 'pattern' },
      { re: /(?<names>[{%\[][^\n<]*?[}\]]|\b[a-z_]\w*)\s*<-/g, style: 'pattern' },
    ],
    inner: [{ re: /\bfn\s+(?<names>[^\n]*?)\s*->/g, style: 'pattern' },
      // the clauses of case, receive, cond and with ... else: `{:ok, value} ->`, `fv ->`, `x when x > 1 ->`
      { re: /^[ \t]*(?!fn\b)(?<names>[^\n]*?)\s*->/gm, style: 'pattern' }],
  },
  lyne: {
    exts: ['.lyne', '.erl'], line: ['%'], body: 'dot', params: 'plain',
    functions: [/^[ \t]*(?<name>[A-Za-z_]\w*)\s*\((?=[^()\n]*\)\s*(?:when\b[^\n]*?)?->)/gm],
    classes: [/^-module\(\s*(?<name>[a-z_]\w*)\s*\)/gm],
    vars: [{ re: /(?:^|[;,(\[]|->|\bof\b)[ \t]*(?<names>[A-Z][A-Za-z0-9_]*)\s*=(?![=>/:<])/gm, first: true },
      { re: /(?:^|[;,(]|->|\bof\b)[ \t]*(?<names>[{\[#](?:[^\n=]|:=|=>)*?[}\]])\s*=(?![=>/:<])/gm, first: true, style: 'pattern' }],
    inner: [{ re: /\bfun\s*\((?<names>[^\n]*?)\)\s*(?:when\b[^\n]*?)?->/g, style: 'pattern' },
      { re: /(?<names>[{\[][^\n<]*?[}\]]|\b[A-Z][A-Za-z0-9_]*)\s*<-/g, style: 'pattern' },
      // case, receive and try clauses: `{ok, Value} ->`, `[H | T] when ... ->`
      { re: /(?:^|;|\bof\b)[ \t]*(?<names>[^\n;]*?)\s*->/gm, style: 'pattern' }],
  },
  lyno: {
    exts: ['.lyno', '.ml'], line: [], block: ['(*', '*)'], charQuote: true, body: 'ocaml', params: 'space',
    functions: [/^let(?:\[[^\]]*\])?\s+(?:rec\s+)?(?<name>[A-Za-z_]\w*)[ \t]+(?<rawparams>(?:\(\)|[a-z_]\w*(?:[ \t]+[a-z_]\w*)*|\([^()]+\)))\s*=/gm],
    classes: [/^(?:module|type)\s+(?<name>[A-Za-z_]\w*)/gm],
    vars: [{ re: /^[ \t]+let\s+(?:rec\s+)?(?<names>[a-z_]\w*(?:\s*,\s*[a-z_]\w*)*)\s*=(?![=>])/gm },
      { re: /^[ \t]+let\s+(?:rec\s+)?(?<names>[a-z_]\w*)(?=[ \t]+[~?(a-z_])/gm },
      { re: /^[ \t]+let\s+(?<names>\([^\n=]*\))\s*=(?!=)/gm, style: 'pattern' }],
    inner: [{ re: /\bfun\s+(?<names>[^\n]*?)\s*->/g, style: 'pattern' },
      // match, function and try ... with arms: `| Some found ->`, `with Failure why ->`
      { re: /(?:\||\bwith\b|\bfunction\b)[ \t]*(?<names>[^\n|]*?)\s*->/g, style: 'pattern' }],
  },
  lyncb: {
    exts: ['.lyncb', '.cob', '.cbl'], line: ['*>'], body: 'cobol', params: 'plain',
    functions: [/\bPROGRAM-ID\.\s+(?<name>[A-Za-z][A-Za-z0-9_-]*)\b/gi],
    vars: [{ re: /^[ \t]*\d{2}\s+(?<names>[A-Z][A-Z0-9-]*)\b/gm }],
    inner: [/\((?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)\s*=>/g, /(?<names>\b[A-Za-z_]\w*)\s*=>/g],
  },
  lyns: {
    exts: ['.lyns', '.swift'], line: ['//'], block: ['/*', '*/'], triple: ['"""'], body: 'brace', params: 'swift', swiftInterp: true,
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
    exts: ['.lynt', '.tcl'], line: ['#'], body: 'brace', params: 'space', tclSigil: true,
    functions: [/\b(?:proc|fn)\s+(?<name>(?:::)?[A-Za-z_][\w:]*)\s+\{(?<rawparams>[^{}]*)\}/g],
    vars: [
      { re: /\bset\s+(?<names>[A-Za-z_]\w*)\b/g, first: true },
      { re: /\b(?:foreach|lmap)\s+(?<names>[A-Za-z_]\w*|\{[^}\n]*\})\s/g, style: 'space' },
      { re: /\blassign\s+\S+\s+(?<names>[A-Za-z_]\w*(?:[ \t]+[A-Za-z_]\w*)*)/g, style: 'space' },
      { re: /\bdict\s+(?:for|map)\s+\{(?<names>[^}\n]*)\}/g, style: 'space' },
      { re: /\b(?:const|let|var)\s+(?<names>[A-Za-z_]\w*)\s*=/g },
    ],
    inner: [/\((?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)\s*=>/g, /(?<names>\b[A-Za-z_]\w*)\s*=>/g],
  },
  lyngl: {
    exts: ['.lyngl', '.gleam'], line: ['//'], body: 'brace', params: 'plain',
    functions: [/\b(?:pub\s+)?fn\s+(?<name>[A-Za-z_]\w*)\s*\(/g],
    classes: [/\b(?:pub\s+)?(?:opaque\s+)?type\s+(?<name>[A-Z]\w*)/g],
    consts: [/^(?:pub\s+)?const\s+(?<name>\w+)\s*(?::[^=\n]+)?=/gm],
    vars: [{ re: /\b(?:let|const|var)\s+(?:assert\s+)?(?<names>[A-Za-z_]\w*)(?:\s*:\s*(?<type>[^=\n]+?))?\s*=(?![=>])/g },
      { re: /\blet\s+(?:assert\s+)?(?<names>[#(\[A-Z][^\n=]*?)\s*=(?![=>])/g, style: 'pattern' },
      { re: /\buse\s+(?<names>[^\n<]*?)\s*<-/g, style: 'pattern' },
      { re: /\bcatch\s*\(\s*(?<names>[A-Za-z_]\w*)\s*\)/g }],
    inner: [{ re: /^[ \t]*(?<names>[^\n]*?)\s*(?:\bif\b[^\n]*?)?->/gm, style: 'pattern' }, /\bfn\s*\((?<names>[^()]*)\)/g, /\((?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)\s*=>/g, /(?<names>\b[A-Za-z_]\w*)\s*=>/g],
  },
  lync: {
    exts: ['.lync', '.c', '.h'], line: ['//'], block: ['/*', '*/'], charQuote: true, body: 'brace', params: 'typed',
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
    exts: ['.lyncpp', '.cpp', '.hpp', '.h'], line: ['//'], block: ['/*', '*/'], charQuote: true, body: 'brace', params: 'typed',
    functions: [/^[ \t]*(?:(?:static|inline|constexpr)\s+)*(?:const\s+)?(?<type>[A-Za-z_][\w:]*(?:<[^()]*>)?(?:\s*[&*]+)?)(?:\s+|\s*[&*]+\s*)(?<name>[A-Za-z_]\w*)\s*\(/gm],
    classes: [/\b(?:struct|class|enum(?:\s+class)?|namespace)\s+(?<name>[A-Z]\w*)/g],
    consts: [/^[ \t]*(?:static\s+)?(?:constexpr|const)\s+[A-Za-z_][\w:<>]*\s*[&*]?\s*(?<name>[A-Za-z_]\w*)\s*=/gm],
    vars: [
      { re: /(?:^|[;{(])[ \t]*(?:const\s+|static\s+|constexpr\s+)?(?<type>(?:auto|std::[\w:<>]+|lyn::[\w:<>]+|char|int|long|short|int64_t|uint64_t|size_t|double|float|bool|[A-Z][\w:<>]*)(?:\s*[&*]+)?)(?:\s+|\s*[&*]+\s*)(?<names>[A-Za-z_]\w*)\s*(?=[;,{]|=(?![=>])|:(?!:))/gm, multi: true },
      { re: /\bauto\s*[&*]*\s*\[(?<names>[^\]\n]*)\]/g },
      { re: /\bcatch\s*\(\s*(?:const\s+)?[\w:<>]+\s*[&*]*\s*(?<names>[A-Za-z_]\w*)\s*\)/g },
    ],
    inner: [/\[[^\]\n]*\]\s*\((?<names>[^()\n]*)\)/g, /\((?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)\s*=>/g],
  },
  lynpa: {
    exts: ['.lynpa', '.pas', '.pp', '.lpr'], line: ['//'], block: ['(*', '*)'], body: 'pascal', params: 'pascal',
    functions: [/^[ \t]*(?:function|procedure)\s+(?<name>[A-Za-z_]\w*)\s*(?:\(|:|;)/gim],
    classes: [/^[ \t]*(?<name>[A-Z]\w*)\s*=\s*(?:record|class|interface|object)\b/gm],
    consts: [/^[ \t]*const\s+(?<name>[A-Za-z_]\w*)\s*=/gim],
    vars: [
      { re: /^[ \t]+(?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*:\s*(?<type>[A-Za-z_][\w.[\]]*)\s*;/gm },
      { re: /\b(?:let|const|var)\s+(?<names>[A-Za-z_]\w*)\s*(?::=|=)/g },
    ],
    inner: [/\bprocedure\s*\((?<names>[^()]*)\)/gi, /\((?<names>[A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\)\s*=>/g, /(?<names>\b[A-Za-z_]\w*)\s*=>/g],
  },
  lynroc: {
    exts: ['.lynroc', '.roc'], line: ['#'], triple: ['"""'], charQuote: true, interpolate: '${', body: 'roc', params: 'plain',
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
    exts: ['.lynmojo', '.mojo'], line: ['#'], triple: ['"""', "'''"], body: 'indent', params: 'plain', tstring: true,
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

/** The framework's own helpers, read from the checkout the language's CLI runs from (first file: unqualified names). */
const FRAMEWORK_FILES = {
  lyn: ['src', 'src/Db', 'src/Runtime'],
  lyncs: ['src/Lyn.Cs/Runtime'],
  lynj: ['src/main/java/dev/lyn/runtime'],
  lynpy: ['lyn/runtime'],
  lynr: ['lib/lyn/runtime'],
  lynp: ['lib/Lyn/Runtime'],
  lynl: ['lua/lyn/runtime'],
  lyng: ['lyn'],
  lynrs: ['src'],
  lynd: ['lib/src'],
  lynx: ['lib/lyn'],
  lyne: ['src'],
  lyno: ['lib'],
  lyns: ['Sources/LynSwift'],
  lynt: ['lib/lyn'],
  lyngl: ['src/lyn'],
  lync: ['include', 'src'],
  lyncpp: ['include', 'src'],
  lynpa: ['src'],
  lynroc: ['platform', 'src'],
  lynmojo: ['pkg/lyn'],
};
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
    + `return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false NULL ${JS_WORDS}`,
  lyncpp: 'alignas alignof and asm auto bool break case catch char class const constexpr const_cast continue decltype default '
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
const KEYWORDS_OF = Object.fromEntries(Object.entries(RESERVED).map(([id, words]) => [id, new Set(words.split(/\s+/))]));
for (const w of [...KEYWORDS_OF.lynpa]) KEYWORDS_OF.lynpa.add(w[0].toUpperCase() + w.slice(1)).add(w.toUpperCase());
/** The reserved words of a language; a language added later without a list gets those of JavaScript. */
const keywordsOf = (langId) => KEYWORDS_OF[langId] || (KEYWORDS_OF[langId] = new Set(JS_WORDS.split(' ')));

const CODE = 0;
const LITERAL = 1; // strings and comments
const TEXT = 2; // words between tags
const TAG = 3; // tag and attribute names

/**
 * Splits a file into code, literals, markup text and tags.
 * @returns {{kinds: Uint8Array, code: string, tags: Array<object>, unclosed: Array<object>, stray: Array<object>}}
 * `code` is the text with everything but code blanked out (same length, newlines kept).
 */
function scan(langId, text, byIndent = false) {
  const spec = SPECS[langId];
  const n = text.length;
  const kinds = new Uint8Array(n);
  const tags = [];
  const unclosed = [];
  const stray = [];
  const stack = []; // open elements, outermost first
  let i = 0;
  let depth = 0;
  let holes = 0; // open { } around the place that is read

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
    for (const mark of spec.line.concat(spec.lineString || [])) {
      if (!text.startsWith(mark, i)) continue;
      if (mark === '#' && ((langId === 'lyn' && text[i + 1] === '[') || text[i - 1] === '$')) continue;
      let to = text.indexOf('\n', i);
      if (to < 0) to = n;
      fill(i, to, LITERAL);
      i = to;
      return true;
    }
    for (const q of spec.triple || []) {
      if (!text.startsWith(q, i)) continue;
      const end = text.indexOf(q, i + 3);
      const to = end < 0 ? n : end + 3;
      fill(i, to, LITERAL);
      i = to;
      return true;
    }
    if (c === spec.rawQuote) {
      const end = text.indexOf(c, i + 1);
      const to = end < 0 ? n : end + 1;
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
        codeUntilParen(true);
        if (text[i - 1] === ')') kinds[i - 1] = LITERAL;
        continue;
      }
      if (text[i] === '\\') { fill(i, i + 2, LITERAL); i += 2; continue; }
      if (text[i] === c) { kinds[i++] = LITERAL; return true; }
      if (open && text.startsWith(open, i) && !(open === '{' && text[i + 1] === '{')) {
        fill(i, i + open.length, LITERAL);
        i += open.length;
        codeUntilBrace(true);
        if (text[i - 1] === '}') kinds[i - 1] = LITERAL; // its partner is blanked out too, so braces stay balanced
        continue;
      }
      if (open === '{' && text.startsWith('{{', i)) { fill(i, i + 2, LITERAL); i += 2; continue; }
      kinds[i++] = LITERAL;
    }
    return true;
  }

  /**
   * Whether a string that passes the end of its line really goes on there, as PHP, Perl and Ruby allow, or just
   * lacks its quote: the next quote must look like a closing one, not like the start of another string.
   */
  function closesLater(quote, opening) {
    let j = i;
    while (j < n && text[j] !== quote) j += text[j] === '\\' ? 2 : 1;
    return j < n && !/\w/.test(text[j + 1] || '') && (/\s/.test(text[opening + 1]) || !/[=(,\[]\s*$/.test(text.slice(i, j)));
  }

  /** Markup starts at `<` only where an expression can: after `(`, `return`, `=>`, ... and never after a name or `)`. */
  function startsElement() {
    if (!/[A-Za-z>]/.test(text[i + 1] || '')) return false;
    if (text[i - 1] === '<') return false; // Erlang binary literal <<...>> or bitshift <<
    let j = i - 1;
    while (j >= 0 && (/\s/.test(text[j]) || (kinds[j] === LITERAL && !/["'`]/.test(text[j])))) j--;
    if (j < 0) return false;
    const before = text.slice(Math.max(0, j - 7), j + 1);
    if (before.endsWith('::')) return false; // Rust turbofish ::<Vec<_>>
    if (langId === 'lynd' && /^<(?:[A-Z]\w*|int|double|num|bool|dynamic)(?:<[^>]*>)?(?:\s*,\s*[\w?,\s<>]+>\s*\{|\s*>\s*\[)/.test(text.slice(i, i + 100))) return false; // Dart typed map/list literal <String, dynamic>{...} / <String>[...]
    if (/[({[,?:;=]$|&&$|\|\|$|=>$|->$|}$|\|$/.test(before)) return true;
    if (/(?:^|\W)(?:return|else|then|and|or|do|in|of|yield)$/.test(before)) return true;
    if ((langId === 'lynx' || langId === 'lynroc') && text.slice(j + 1, i).includes('\n')) return true; // Elixir/Roc implicit-return JSX line
    return before.endsWith(')') && langId === 'lynz'; // Zig: if (cond) <a/> else <b/>
  }

  function codeUntilParen(oneLine = false) {
    let open = 1;
    while (i < n) {
      const c = text[i];
      if (oneLine && c === '\n') return;
      if (literal()) continue;
      if (c === '(') open++;
      else if (c === ')' && --open === 0) { i++; return; }
      i++;
    }
  }

  function codeUntilBrace(oneLine = false) {
    holes++;
    codeInBraces(oneLine);
    holes--;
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
      if (c === '}' && (langId !== 'lynmojo' || holes)) return giveUp(); // Lyn Mojo takes a } as text, unless a { is open around the markup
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
  return { kinds, code, tags, unclosed, stray };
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
    for (let i = after; i < code.length; i++) {
      if (code[i] === ';') return i + 1; // an expression body, or a declaration without one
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
    const m = /\n(?:let|type|module|open|exception)\b/.exec(rest);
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
    const m = /^(?:\/\/\/?|\/\*\*?|\*\/|\*|##?(?!\[)|--(?!\[)|%|\(\*|\*>)\s?(.*)$/.exec(t);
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
 * The declarations in one file. Positions are offsets; `from`/`to` is the range in which a local name is visible.
 * @returns {{symbols: Array<object>, scan: object, text: string, pkg: string}}
 */
function indexText(langId, text, file = '') {
  const spec = SPECS[langId];
  const KEYWORDS = keywordsOf(langId);
  const scanned = scan(langId, text);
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
    symbols.push(Object.assign({ file, line, col: s.start - lineStarts[line], type: '', owner: '' }, s));
    return symbols[symbols.length - 1];
  };
  const groupStart = (m, name) => (m.indices ? m.indices.groups[name][0] : m.index + m[0].lastIndexOf(m.groups[name]));

  const classes = [];
  for (const re of spec.classes || []) {
    for (const m of code.matchAll(re)) {
      const start = groupStart(m, 'name');
      const decl = m.index + m[0].length - m[0].trimStart().length;
      classes.push(add({ name: m.groups.name, kind: 'class', start, decl, to: langId === 'lynp' ? text.length : bodyEnd(spec, text, code, decl, m.index + m[0].length) }));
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

  const functions = [];
  for (const re of spec.functions) {
    for (const m of code.matchAll(re)) {
      if (KEYWORDS.has(m.groups.name) || /^(?:return|new|else|throw|if|for|while|switch|catch|await|yield)\b/.test((m.groups.type || ''))) continue;
      const decl = m.index + m[0].length - m[0].trimStart().length;
      let after = m.index + m[0].length;
      let params = [];
      let paramText = '';
      if (m.groups.rawparams !== undefined) {
        const rpOff = m.index + m[0].lastIndexOf(m.groups.rawparams);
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
      const to = bodyEnd(spec, text, code, decl, after);
      let sigEnd = (spec.body === 'indent' || spec.body === 'ocaml' || spec.body === 'cobol' || spec.body === 'roc') ? after
        : spec.body === 'pascal' ? (code.indexOf(';', after) >= 0 ? code.indexOf(';', after) : after)
          : spec.body === 'dot' ? after + Math.max(0, code.slice(after, to).indexOf('->'))
            : code.slice(after, to).search(/[{;]|=>/);
      if (spec.body === 'brace') sigEnd = sigEnd < 0 ? after : after + sigEnd;
      else if (langId === 'lynpy' || langId === 'lynmojo') sigEnd = Math.max(after, code.indexOf(':', after));
      const start = langId === 'lynroc' ? decl : groupStart(m, 'name');
      const erlComp = langId === 'lyne' && /(?:^|\n)-(?:component|page)\b[^\n]*\n\s*$/.test(text.slice(0, decl));
      const component = (/^[A-Z]/.test(m.groups.name) || erlComp) && (langId !== 'lyng' || /\blyn\.Node\b/.test(text.slice(after, sigEnd)) || (lynDotImport(text) && /(?:^|\))\s*Node\s*$/.test(text.slice(after, sigEnd))))
        && path.extname(file || `x${spec.exts[0]}`) === spec.exts[0];
      const fn = add({
        name: m.groups.name, kind: component ? 'component' : 'function', start, decl, bodyFrom: after, to,
        type: m.groups.type || '', owner: m.groups.owner || ownerAt(start), params: paramText,
        signature: text.slice(decl, sigEnd).replace(/\s+/g, ' ').trim(), doc: docAbove(spec, lines, lineAt(decl), langId),
      });
      functions.push(fn);
      if (langId === 'lynmojo') {
        const above = mojo.decorators(lines, lineAt(decl));
        const page = above.some((d) => /^(?:component|page|layout|not_found)$/.test(d)) && path.extname(file || '.lynmojo') === '.lynmojo';
        Object.assign(fn, { kind: page ? 'component' : 'function', tag: page ? mojo.tagName(fn.name) : '', reusable: above.includes('component') });
        fn.signature = fn.signature.replace(/([(\[]) /g, '$1').replace(/,? ([)\]])/g, '$1');
        fn.doc = mojo.docstring(text, sigEnd) || fn.doc;
        if (m.groups.comptime) params.push(...mojo.parameters(m.groups.comptime.slice(1, -1), m.indices.groups.comptime[0] + 1));
      }
      for (const p of params) add({ name: p.name, kind: 'parameter', type: p.type, start: p.start, from: decl, to });
    }
  }
  const within = (at) => functions.filter((f) => f.bodyFrom <= at && at < f.to);

  for (const kind of ['fields', 'consts']) {
    for (const re of spec[kind] || []) {
      for (const m of code.matchAll(re)) {
        const start = groupStart(m, 'name');
        if (KEYWORDS.has(m.groups.name) || within(start).length || symbols.some((s) => s.start === start)) continue;
        const line = lineAt(start);
        add({ name: m.groups.name, kind: 'field', type: (m.groups.type || '').trim(), start, owner: ownerAt(start), doc: docAbove(spec, lines, line, langId) });
      }
    }
  }

  const locals = new Set(symbols.map((s) => s.start));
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
  for (const { re, first, style, multi } of spec.vars) {
    for (const m of code.matchAll(re)) {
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
  for (const { re, name, type } of spec.implicit || []) {
    for (const m of code.matchAll(re)) {
      const open = m.index + m[0].length - 1;
      const close = matchClose(code, open, '{', '}');
      if (close > 0 && within(m.index).length) add({ name, kind: 'variable', type, start: m.index, from: open, to: close });
    }
  }
  for (const entry of spec.inner) {
    const { re, style } = entry instanceof RegExp ? { re: entry } : entry;
    for (const m of code.matchAll(re)) {
      const fns = within(groupStart(m, 'names'));
      if (!fns.length) continue;
      const before = symbols.length;
      addNames(m, fns, false, style);
      for (const s of symbols.slice(before)) s.kind = 'lambda';
    }
  }
  if (langId === 'lynmojo') for (const n of mojo.localNames(code, text, functions)) add(n);
  const pkg = langId === 'lyng' ? (/^package\s+(\w+)/m.exec(code) || [])[1] || '' : '';
  return { langId, symbols, scan: scanned, text, pkg, file, lines, module: langId === 'lynmojo' ? mojo.moduleOf(file) : '' };
}

const SKIP_DIRS = new Set(['node_modules', 'vendor', 'bin', 'obj', 'target', 'build', 'dist', 'public', 'storage', 'cache',
  'tmp', 'log', '__pycache__', 'zig-out', 'zig-cache', 'site-packages', 'test', 'tests', 't', 'spec']);

/** The declarations of a project's files, kept up to date by modification time. */
class ProjectIndex {
  constructor(langId, root, frameworkRoot = null, { recurse = true } = {}) {
    this.langId = langId;
    this.root = root;
    this.recurse = recurse; // false outside a project: only the files next to the open one
    this.visited = 0;
    this.frameworkRoot = frameworkRoot;
    this.files = new Map(); // path -> { mtime, index }
    this.listed = 0;
    this.paths = [];
    this.framework = null;
  }

  list(dir, depth, out) {
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      if (out.length >= 2000 || ++this.visited > 20000) return;
      if (e.name.startsWith('.')) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (this.recurse && depth < 8 && !SKIP_DIRS.has(e.name)) this.list(full, depth + 1, out);
      } else if (e.isFile() && SPECS[this.langId].exts.includes(path.extname(e.name))) out.push(full);
    }
  }

  /** @param {Map<string, string>} open  unsaved text of open editors, by path */
  all(open = new Map()) {
    const now = Date.now();
    if (this.root && now - this.listed > 3000) {
      this.paths = [];
      this.visited = 0;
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

  file(p, unsavedText) {
    const had = this.files.get(p);
    if (unsavedText !== undefined) {
      if (had && had.index.text === unsavedText) return had.index;
      const index = indexText(this.langId, unsavedText, p);
      this.files.set(p, { mtime: -1, index });
      return index;
    }
    try {
      const st = fs.statSync(p);
      if (had && had.mtime === st.mtimeMs) return had.index;
      if (st.size > 512 * 1024) return null;
      const text = fs.readFileSync(p, 'utf8');
      const index = had && had.index.text === text ? had.index : indexText(this.langId, text, p);
      this.files.set(p, { mtime: st.mtimeMs, index });
      return index;
    } catch {
      this.files.delete(p);
      return null;
    }
  }

  /** Lyn's own helpers; read once. */
  frameworkFiles() {
    if (this.framework) return this.framework;
    this.framework = [];
    for (const rel of (this.frameworkRoot && FRAMEWORK_FILES[this.langId]) || []) {
      const dir = path.join(this.frameworkRoot, rel);
      let names = [];
      try { names = fs.readdirSync(dir); } catch { continue; }
      for (const name of names) {
        if (!SPECS[this.langId].exts.includes(path.extname(name)) || /_test\.|\.test\./.test(name)) continue;
        const idx = this.file(path.join(dir, name));
        if (idx) this.framework.push(idx);
      }
    }
    return this.framework;
  }
}

/** What stands before a name: `CoopStore.` -> "CoopStore", `Coop::Store->` -> "Coop::Store", `$member->` -> "$member". */
function qualifierBefore(langId, code, at) {
  const before = code.slice(Math.max(0, at - 160), at);
  const m = langId === 'lynp' || langId === 'lyn'
    ? /(\$?[A-Za-z_\\][\w\\]*(?:::\w+)*)\s*(?:->|::)$/.exec(before)
    : langId === 'lynr' ? /([A-Za-z_][\w:]*)\s*&?\.$|([A-Z]\w*)::$/.exec(before)
      : langId === 'lynmojo' ? /(\w+)\s*\.$/.exec(before)
        : /(\w+)\s*[?!]?[.:]$/.exec(before);
  if (m) return m[1] || m[2];
  return /(?:->|::|[^\s.]\s*\??\.)$/.test(before) && !/\d\.$/.test(before) ? '' : null; // '': the result of an expression
}

const lastPart = (name) => name.split(/::|\\|\./).pop();

/** A Go file that imports lyn with a dot writes lyn's names bare: `func Page() Node`, `State(0)` (lyn-go 0.8). */
const lynDotImport = (text) => /(?:^|\n)\s*(?:import\s+)?\.\s+"github\.com\/lynjsx\/lyn-go\/lyn"/.test(text);

/** lyn-go 0.8: a plain tag names a component of any package; its own file, then its own package, come first. */
function pickComponent(comps, file) {
  return comps.find((s) => s.file === file) || comps.find((s) => path.dirname(s.file) === path.dirname(file)) || comps[0];
}

/** Members reachable through `qualifier.`: a class, a module, a package, or a variable whose type is a project class. */
function membersOf(project, doc, qualifier, at, open) {
  const langId = project.langId;
  if (!qualifier) return [];
  const files = project.all(open).concat(project.frameworkFiles());
  const spec = SPECS[langId];
  const isMember = (s) => s.kind === 'function' || s.kind === 'component' || s.kind === 'field';
  const ofClass = (name) => files.flatMap((f) => f.symbols.filter((s) => isMember(s) && s.owner && (s.owner === name || lastPart(s.owner) === lastPart(name))));

  if (qualifier === 'self' || qualifier === 'this' || qualifier === '$this' || qualifier === '$self' || qualifier === 'cls' || qualifier === 'static') {
    const c = doc.symbols.filter((s) => s.kind === 'class' && s.start < at && at < s.to).pop();
    return c ? ofClass(c.name) : [];
  }
  if (langId === 'lyng') {
    const pkg = files.filter((f) => f.pkg === qualifier && f !== doc).flatMap((f) => f.symbols.filter((s) => /^[A-Z]/.test(s.name) && !s.owner && s.kind !== 'parameter' && s.from === undefined));
    if (pkg.length) return pkg;
  }
  const bound = langId === 'lynl' ? new RegExp(String.raw`\blocal\s+${qualifier}\s*=\s*require\s*\(?\s*["']([\w./-]+)["']`).exec(doc.text)
    : langId === 'lynz' ? new RegExp(String.raw`\bconst\s+${qualifier}\s*=\s*@import\("([\w./-]+)"\)`).exec(doc.text) : null;
  if (bound) {
    const rel = langId === 'lynl' ? bound[1].replace(/\./g, '/') : bound[1].replace(/\.zig$/, '');
    const f = files.find((x) => x.file.replace(/(?:\/init)?\.\w+$/, '').endsWith(`/${rel.replace(/^(?:\.\.?\/)+/, '')}`));
    if (f) return f.symbols.filter((s) => (isMember(s) || s.kind === 'class') && s.from === undefined);
  }
  const direct = ofClass(qualifier);
  if (direct.length) return direct;
  const v = findLocal(doc, qualifier, at);
  const type = v && v.type ? v.type.replace(/[?*&\[\]]|<.*$/g, '').trim() : '';
  if (type && /^[A-Za-z_]/.test(type) && type !== 'var') {
    const own = ofClass(type);
    if (own.length) return own;
  }
  // `store = CoopStore.new` / `var store = new CoopStore()`
  if (v) {
    const made = /=\s*(?:new\s+)?([A-Z][\w:]*)(?:\.new|->new)?\b/.exec(doc.lines[v.line].slice(v.col));
    if (made) return ofClass(made[1]);
  }
  return spec.sigil ? [] : direct;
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

/** A Go package as a symbol: its `package` clause, with the comment above it. */
function packageSymbol(doc) {
  const line = doc.lines.findIndex((l) => l.startsWith('package '));
  return { name: doc.pkg, kind: 'module', file: doc.file, line, col: 8, type: '', owner: '', signature: `package ${doc.pkg}`, doc: docAbove(SPECS.lyng, doc.lines, line, 'lyng') };
}

/** @returns {{symbol: object, word: object, framework: boolean}|null} */
function resolveAt(project, file, text, at, others = new Map()) {
  const open = new Map(others).set(file, text);
  const doc = project.file(file, text);
  const { langId } = project;
  const word = wordAt(langId, doc, at);
  if (!word) return null;
  const hit = (symbol, framework = false) => (symbol ? { symbol, word, framework } : null);
  if (langId === 'lynmojo') {
    const symbol = mojo.resolve(mojo.context(project, doc, open), word);
    return hit(symbol, !!symbol && project.frameworkFiles().some((f) => f.file === symbol.file));
  }
  if (word.tag) {
    if (!/^[A-Z]/.test(word.name) && !/\.$/.test(text.slice(0, word.start))) return null;
    const comps = project.all(open).flatMap((f) => f.symbols.filter((s) => s.kind === 'component' && s.name === word.name));
    return hit(pickComponent(comps, file));
  }
  if (langId === 'lynp') {
    if (text[word.start - 1] === '{' && text[word.end] === '}' && /[\w>\]}]/.test(text[word.start - 2] || '')) return null; // a hash key
    const full = /[\w:]*$/.exec(text.slice(Math.max(0, word.start - 120), word.start))[0] + word.name;
    const tail = /^(?:::\w+)*/.exec(text.slice(word.end, word.end + 120))[0];
    const pkg = project.all(open).flatMap((f) => f.symbols).find((s) => s.kind === 'class' && s.name === full + tail);
    if (pkg) return hit(pkg);
  }
  if (langId === 'lyng' && text[word.end] === '.' && !findLocal(doc, word.name, at)) {
    const own = project.all(open).find((f) => f.pkg === word.name);
    const pkg = own || project.frameworkFiles().find((f) => f.pkg === word.name);
    if (pkg) return hit(packageSymbol(pkg), !own);
  }
  const at0 = doc.symbols.find((s) => s.start === word.start && s.name === word.name);
  if (at0) return hit(at0);
  const qualifier = word.name.startsWith('$') ? null : qualifierBefore(langId, text, word.start);
  if (qualifier !== null && !(langId === 'lynl' && text[word.start - 1] === ':' && qualifier === '')) {
    const m = membersOf(project, doc, qualifier, at, open).find((s) => s.name === word.name || s.name === `$${word.name}`);
    return hit(m, !!m && project.frameworkFiles().some((f) => f.file === m.file));
  }
  let local = findLocal(doc, word.name, at);
  if (!local && langId === 'lynp') { // $items[0] and $h{k} are elements of @items and %h
    const alt = { '[': '@', '{': '%' }[text[word.end]];
    if (alt) local = findLocal(doc, alt + word.name.slice(1), at);
  }
  if (local) return hit(local);
  if (/^[$@%]/.test(word.name)) return null;
  const here = doc.symbols.find((s) => s.from === undefined && s.name === word.name)
    || (langId === 'lynroc' ? doc.symbols.find((s) => s.from === undefined && s.name === `${word.name}!`) : null);
  if (here) return hit(here);
  const files = project.all(open);
  const visible = (f, s) => s.from === undefined && (s.name === word.name || (langId === 'lynroc' && s.name === `${word.name}!`)) && (s.kind === 'class' || (!s.owner && (langId !== 'lyng' || path.dirname(f.file) === path.dirname(file))));
  for (const f of files) {
    const s = f.symbols.find((x) => visible(f, x) || (x.kind === 'class' && lastPart(x.name) === word.name));
    if (s) return hit(s);
  }
  for (const f of project.frameworkFiles()) {
    if (!HELPER_FILE.test(path.basename(f.file)) && langId !== 'lyng') continue;
    const s = f.symbols.find((x) => x.name === word.name && x.kind !== 'parameter' && x.from === undefined);
    if (s && langId !== 'lyng') return hit(s, true);
    if (s && f.pkg === 'lyn' && !s.owner && /^[A-Z]/.test(s.name) && lynDotImport(text)) return hit(s, true);
  }
  const cls = project.frameworkFiles().flatMap((f) => f.symbols).find((s) => s.kind === 'class' && s.name === word.name);
  return hit(cls, true);
}

/**
 * What fits at an offset.
 * @returns {{mode: 'none'|'tag'|'props'|'attributes'|'member'|'code', qualifier: string, from: number, items: Array<object>}}
 * `from` is where the name being typed starts. An item is a symbol, `{name, kind: 'html'}` or `{name, kind: 'prop'}`.
 */
function completeAt(project, file, text, at, others = new Map()) {
  const open = new Map(others).set(file, text);
  const doc = project.file(file, text);
  const { langId } = project;
  const KEYWORDS = keywordsOf(langId);
  let from = at;
  while (from > 0 && (/\w/.test(text[from - 1]) || (langId === 'lyncb' && text[from - 1] === '-'))) from--;
  const dedupe = (list) => {
    const seen = new Set();
    return list.filter((s) => !KEYWORDS.has(s.name) && !seen.has(s.name) && seen.add(s.name));
  };
  const reply = (mode, items, extra = {}) => Object.assign({ mode, qualifier: '', from, items: dedupe(items) }, extra);
  const kinds = doc.scan.kinds;
  const before = text.slice(Math.max(0, from - 80), from);

  if (/<\/?$/.test(before) && (kinds[from - 1] === TAG || kinds[from - 1] === TEXT || from === at)) {
    if (before.endsWith('</')) {
      const t = doc.scan.tags.filter((x) => x.start < from - 2 && x.end > x.nameEnd - 1 && (x.close === undefined || x.close >= from - 2) && !VOID_TAGS.has(x.name) && text.slice(x.end - 2, x.end) !== '/>').pop();
      return reply('tag', t ? [{ name: t.name, kind: 'html' }] : []);
    }
    const comps = langId === 'lynmojo' ? mojo.tags(mojo.context(project, doc, open))
      : project.all(open).flatMap((f) => f.symbols.filter((s) => s.kind === 'component'));
    if (langId === 'lyng') comps.sort((a, b) => (path.dirname(b.file) === path.dirname(file)) - (path.dirname(a.file) === path.dirname(file)));
    return reply('tag', [...comps, ...HTML_TAGS.map((name) => ({ name, kind: 'html' }))]);
  }
  const kind = from > 0 ? kinds[from - 1] : CODE;
  const sigil = SPECS[langId].sigil && /[$@%]/.test(text[from - 1] || '') ? text[from - 1] : '';
  if (kind === TAG) {
    const tag = doc.scan.tags.filter((t) => t.start < from && from <= t.end).pop();
    if (!tag || !/\s$/.test(before)) return reply('none', []);
    if (!/^[A-Z]/.test(lastPart(tag.name))) return reply('attributes', []);
    if (langId === 'lynmojo') return reply('props', mojo.propsOf(mojo.context(project, doc, open), tag.name));
    const comp = pickComponent(project.all(open).flatMap((f) => f.symbols).filter((s) => s.kind === 'component' && s.name === lastPart(tag.name)), file);
    const params = comp ? parseParams(SPECS[langId].params, comp.params, 0, keywordsOf(langId)) : [];
    return reply('props', params.filter((p) => !/^\$?children$/i.test(p.name)).map((p) => ({ name: p.name.replace(/^\$/, ''), kind: 'prop', type: p.type })));
  }
  const inTemplate = langId === 'lynmojo' && from < at && text[from - 1] === '{' && kinds[from] === CODE; // t"{name}"
  if (kind === TEXT || (kind === LITERAL && !sigil && !inTemplate)) return reply('none', []);

  if (langId === 'lynmojo') {
    const ctx = mojo.context(project, doc, open);
    const dot = mojo.dotBefore(text, from);
    if (dot < 0) return reply('code', mojo.names(ctx, at, from));
    return reply('member', mojo.membersBefore(ctx, dot).filter((s) => !s.name.startsWith('__')), { qualifier: qualifierBefore(langId, text, from) || '' });
  }

  const nameFrom = from - sigil.length;
  const qualifier = sigil ? null : qualifierBefore(langId, text, from);
  if (qualifier !== null) {
    return reply('member', membersOf(project, doc, qualifier, at, open).filter((s) => !s.name.startsWith('__')), { qualifier });
  }
  const locals = doc.symbols.filter((s) => s.from !== undefined && s.from <= at && at <= s.to && s.start < nameFrom)
    .sort((a, b) => b.start - a.start);
  if (sigil) return reply('code', locals.filter((s) => s.name.startsWith(sigil)), { from: nameFrom });
  const top = doc.symbols.filter((s) => s.from === undefined && (!s.owner || path.extname(file) !== SPECS[langId].exts[0]));
  const elsewhere = project.all(open).filter((f) => f !== doc).flatMap((f) => f.symbols.filter((s) => s.from === undefined
    && (s.kind === 'class' || (!s.owner && s.kind !== 'field' && (langId !== 'lyng' || path.dirname(f.file) === path.dirname(file))))));
  const helpers = project.frameworkFiles().filter((f) => HELPER_FILE.test(path.basename(f.file)))
    .flatMap((f) => f.symbols.filter((s) => s.kind === 'function' && !s.name.startsWith('_') && !/\bprivate\b/.test(s.signature)));
  if (langId === 'lyng' && lynDotImport(text)) {
    helpers.push(...project.frameworkFiles().filter((f) => f.pkg === 'lyn')
      .flatMap((f) => f.symbols.filter((s) => /^[A-Z]/.test(s.name) && !s.owner && s.from === undefined && s.kind !== 'parameter')));
  }
  return reply('code', [...locals, ...top, ...elsewhere, ...helpers], { from: nameFrom });
}

/** Whether the name at an offset stands in code, a tag or a comment (not between tags), and what is before its dot. */
function qualifierAt(project, file, text, at) {
  const doc = project.file(file, text);
  let start = at;
  while (start > 0 && /\w/.test(text[start - 1])) start--;
  const word = /^\w*/.exec(text.slice(start, start + 100))[0];
  return { word, code: doc.scan.kinds[start] !== TEXT, qualifier: qualifierBefore(project.langId, text, start) };
}

/** One line of code that shows a symbol: a function's signature, or the line that declares a variable. */
function describe(index, s) {
  if (s.signature) return s.signature;
  if (index && index.langId === 'lynmojo' && s.type && (s.kind === 'parameter' || s.kind === 'lambda')) return `${s.name}: ${s.type}`;
  const line = index ? index.lines[s.line].trim().replace(/\s*[{(]\s*$/, '') : '';
  if (s.kind === 'parameter' || s.kind === 'lambda') return s.type ? `${s.type} ${s.name}` : s.name;
  if (index && index.langId === 'lynmojo' && s.kind === 'class') return line.replace(/\s*:.*$/, '');
  return line.length > 160 ? `${line.slice(0, 157)}...` : line || s.name;
}

module.exports = { SPECS, keywordsOf, scan, tagProblems, indexText, ProjectIndex, resolveAt, completeAt, describe, qualifierAt };
