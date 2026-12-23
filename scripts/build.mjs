// node scripts/build.mjs: writes every generated file of the plugins from data/. Says which files it writes; don't change those by hand.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const { languages } = JSON.parse(read('data/languages.json'));
const version = JSON.parse(read('package.json')).version;
const REPO = 'https://github.com/lynjsx/lyn-editors';
const rev = read('data/grammar-rev').trim();
const VOID = 'area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr';
const NOT_TAGS = 'class|typename|int|num|bool|double|dynamic|void|String|Object';
const MADE = 'Made by scripts/build.mjs';
// The two extensions of a language: .lynpy and .lpy
const exts = (l) => [l.ext, l.ext2];
let count = 0;

function write(file, text) {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), text.endsWith('\n') ? text : text + '\n');
  count++;
}
const re = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const quote = (s) => JSON.stringify(s);
const pascal = (l) => l.name.replace('C#', 'CSharp').replace('C++', 'Cpp').replace(/\s/g, '');
const command = (l) => (l.id === 'lyn' ? ['php', 'vendor/bin/lyn', 'lsp'] : [l.cli, 'lsp']);

// ---- Property lists, for Sublime Text and TextMate
function plist(value, pad = '') {
  if (Array.isArray(value)) return value.length ? `${pad}<array>\n${value.map((v) => plist(v, pad + '  ')).join('')}${pad}</array>\n` : `${pad}<array/>\n`;
  if (value && typeof value === 'object') return `${pad}<dict>\n${Object.entries(value).map(([k, v]) => `${pad}  <key>${xml(k)}</key>\n${plist(v, pad + '  ')}`).join('')}${pad}</dict>\n`;
  if (typeof value === 'boolean') return `${pad}<${value}/>\n`;
  if (typeof value === 'number') return `${pad}<integer>${value}</integer>\n`;
  return `${pad}<string>${xml(String(value))}</string>\n`;
}
const plistFile = (value) => `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n${plist(value)}</plist>\n`;
// The same id for the same thing in every build
function uuid(text) {
  let a = 0x811c9dc5, out = '';
  for (let i = 0; i < 32; i++) { for (const ch of text + i) a = Math.imul(a ^ ch.charCodeAt(0), 0x01000193) >>> 0; out += (a % 16).toString(16); }
  return `${out.slice(0, 8)}-${out.slice(8, 12)}-4${out.slice(13, 16)}-a${out.slice(17, 20)}-${out.slice(20)}`.toUpperCase();
}
// ${1|a,b|} is only known to some editors: the first choice is what stays
const plain = (body) => [].concat(body).join('\n').replace(/\$\{(\d+)\|([^,|]*)[^|]*\|\}/g, '${$1:$2}');

// ---- tree-sitter queries, for Zed and Helix
const any = (words) => words.map(quote).join(' ');
function highlights(l) {
  const { keyword, type, constant, builtin } = l.words, ident = `(identifier) @`;
  const known = [...keyword, ...type, ...constant, ...builtin].filter((w) => /^[A-Z]/.test(w));
  const set = (capture, words) => (words.length ? `(${ident}${capture}\n  (#any-of? @${capture} ${any(words)}))\n` : '');
  const self = keyword.filter((w) => !l.define.includes(w));
  return `; ${MADE}
${l.id === 'lyncb' ? '' : `(${ident}type
  (#match? @type "^[A-Z]")${known.length ? `\n  (#not-any-of? @type ${any(known)})` : ''})
`}${set('keyword', self)}${set('type.builtin', type)}${set('constant.builtin', constant)}${set('function.builtin', builtin)}
(definer) @keyword
(definition_name) @function
${l.var ? '(variable) @variable\n' : ''}(annotation) @attribute
${l.id === 'lyn' || l.id === 'lynrs' ? '(attribute_list ["#[" "]"] @punctuation.bracket)\n' : ''}(string) @string
${l.char ? '(character) @string\n' : ''}${['c', 'cpp'].includes(l.host) ? '(preprocessor) @keyword.directive\n' : ''}(number) @number
(comment) @comment
(operator) @operator
(block ["{" "}"] @punctuation.bracket)
(parenthesized ["(" ")"] @punctuation.bracket)
(bracketed ["[" "]"] @punctuation.bracket)

(tag_bracket) @punctuation.bracket
(tag_name) @tag
(component_name) @type
(attribute_name) @attribute
(event_name) @attribute
(attribute "=" @operator)
`;
}
const BRACKETS = `; ${MADE}\n("{" @open "}" @close)\n("(" @open ")" @close)\n("[" @open "]" @close)\n`;

for (const l of languages) {
  const q = highlights(l);
  write(`tree-sitter/${l.id}/queries/highlights.scm`, q);
  write(`helix/runtime/queries/${l.id}/highlights.scm`, q);
  write(`helix/runtime/queries/${l.id}/indents.scm`, `; ${MADE}\n[(block) (parenthesized) (bracketed) (open_tag)] @indent\n["}" ")" "]" (close_tag)] @outdent\n`);
  write(`helix/runtime/queries/${l.id}/textobjects.scm`, `; ${MADE}\n(comment) @comment.inside\n(comment)+ @comment.around\n(element) @class.around\n(attribute) @parameter.around\n`);
  const zed = `zed/languages/${l.id}`;
  write(`${zed}/highlights.scm`, q);
  write(`${zed}/brackets.scm`, BRACKETS);
  write(`${zed}/indents.scm`, `; ${MADE}\n(block "}" @end) @indent\n(parenthesized ")" @end) @indent\n(bracketed "]" @end) @indent\n(element (close_tag) @end) @indent\n`);
  write(`${zed}/outline.scm`, `; ${MADE}\n(definition (definer) @context name: (definition_name) @name) @item\n`);
  const pairs = [['{', '}'], ['[', ']'], ['(', ')'], ['"', '"']];
  write(`${zed}/config.toml`, `# ${MADE}
name = ${quote(l.name)}
grammar = ${quote(l.id)}
path_suffixes = [${exts(l).map(quote).join(', ')}]
${l.line.length ? `line_comments = [${l.line.map((c) => quote(c + ' ')).join(', ')}]\n` : ''}${l.block.length ? `block_comment = { start = ${quote(l.block[0][0])}, prefix = "", end = ${quote(l.block[0][1])}, tab_size = 0 }\n` : ''}brackets = [
${pairs.map(([a, b]) => `  { start = ${quote(a)}, end = ${quote(b)}, close = true, newline = ${a !== '"'}${a === '"' ? ', not_in = ["string", "comment"]' : ''} },`).join('\n')}
]
tab_size = 4
`);
  write(`zed/snippets/${l.name.toLowerCase()}.json`, read(`data/snippets/${l.id}.json`));
}

write('zed/extension.toml', `# ${MADE}
id = "lyn"
name = "Lyn"
version = ${quote(version)}
schema_version = 1
authors = ["Lyn <https://lynjsx.com>"]
description = "Lyn's JSX in ${languages.length} backend languages: highlighting, outline, snippets and the languages' own servers."
repository = ${quote(REPO)}
snippets = [
${languages.map((l) => `  ${quote(`./snippets/${l.name.toLowerCase()}.json`)},`).join('\n')}
]

${languages.map((l) => `[grammars.${l.id}]\nrepository = ${quote(REPO)}\nrev = ${quote(rev)}\npath = ${quote(`tree-sitter/${l.id}`)}\n\n[language_servers.${l.id}-lsp]\nname = ${quote(l.name)}\nlanguages = [${quote(l.name)}]\n`).join('\n')}`);
write('zed/src/languages.rs', `// ${MADE}
/// The id of the server, the command, and where a project has its own copy of it
pub const SERVERS: &[(&str, &str, &[&str])] = &[
${languages.map((l) => `    (${quote(`${l.id}-lsp`)}, ${quote(l.cli)}, &[${l.projectBins.map(quote).join(', ')}]),`).join('\n')}
];
`);

write('helix/languages.toml', `# ${MADE}
# Lyn's ${languages.length} languages for Helix. Merge it into ~/.config/helix/languages.toml, see README.md.

${languages.map((l) => `[language-server.${l.id}-lsp]
command = ${quote(command(l)[0])}
args = [${command(l).slice(1).map(quote).join(', ')}]

[[language]]
name = ${quote(l.id)}
scope = ${quote(l.scope)}
file-types = [${exts(l).map(quote).join(', ')}]
roots = [${['lyn.json', ...l.markers].map(quote).join(', ')}]
${l.line.length ? `comment-tokens = [${l.line.map(quote).join(', ')}]\n` : ''}${l.block.length ? `block-comment-tokens = { start = ${quote(l.block[0][0])}, end = ${quote(l.block[0][1])} }\n` : ''}indent = { tab-width = 4, unit = "    " }
${l.id === 'lyn' ? '# This server is a file in the project. Take the # away if you trust the projects you open.\n# ' : ''}language-servers = [${quote(`${l.id}-lsp`)}]

[[grammar]]
name = ${quote(l.id)}
source = { git = ${quote(REPO)}, rev = ${quote(rev)}, subpath = ${quote(`tree-sitter/${l.id}`)} }
`).join('\n')}`);

// ---- Vim and Neovim
// Vim knows a file type lynx already, the settings of the Lynx browser
const ft = (l) => (l.id === 'lynx' ? 'lynelixir' : l.id);
const vimString = (s) => `'${s.replace(/'/g, "''")}'`;
const vimValue = (v) => (Array.isArray(v) ? `[${v.map(vimValue).join(', ')}]` : typeof v === 'number' ? String(v) : vimString(v));
// Vim gives these to other languages already (Lex, Elsa): they are Lyn's only in a project with a lyn.json
const taken = ['lex', 'lc'];
const detect = (l, ext) => `autocmd BufNewFile,BufRead *.${ext} ${taken.includes(ext) ? `if findfile('lyn.json', expand('<afile>:p:h') . ';') !=# '' | set filetype=${ft(l)} | endif` : `setfiletype ${ft(l)}`}`;
write('vim/ftdetect/lyn.vim', `" ${MADE}\n${languages.flatMap((l) => exts(l).map((e) => detect(l, e))).join('\n')}\n`);
for (const l of languages) {
  const spec = { line: l.line, block: l.block, strings: l.strings, long: l.long || [], raw: l.rawStrings ? 1 : 0, char: l.char ? 1 : 0, var: l.var || '', dash: l.ident || '', define: l.define.map((d) => d.replace('.', '')), icase: l.ignoreCase ? 1 : 0, ...l.words };
  write(`vim/syntax/${ft(l)}.vim`, `" ${MADE}\nif exists('b:current_syntax') | finish | endif\ncall lyn#syntax#load('${l.id}', {\n${Object.entries(spec).map(([k, v]) => `\\ '${k}': ${vimValue(v)},`).join('\n')}\n\\ })\nlet b:current_syntax = '${ft(l)}'\n`);
  write(`vim/ftplugin/${ft(l)}.vim`, `" ${MADE}\nif exists('b:did_ftplugin') | finish | endif\nlet b:did_ftplugin = 1\ncall lyn#ftplugin(${vimValue(exts(l))}, ${vimValue(l.line)}, ${vimValue(l.block)})\n`);
}
write('vim/autoload/lyn/servers.vim', `" ${MADE}\nlet lyn#servers#all = {\n${languages.map((l) => `\\ '${ft(l)}': {'id': '${l.id}', 'name': ${vimString(l.name)}, 'cli': '${l.cli}', 'project': ${vimValue(l.projectBins)}, 'markers': ${vimValue(l.markers)}},`).join('\n')}\n\\ }\n`);
const lua = (v) => (Array.isArray(v) ? `{ ${v.map(lua).join(', ')} }` : `'${v}'`);
write('vim/lua/lyn/servers.lua', `-- ${MADE}\nreturn {\n${languages.map((l) => `  ${ft(l)} = { id = '${l.id}', name = '${l.name}', cli = '${l.cli}', project = ${lua(l.projectBins)}, markers = ${lua(l.markers)} },`).join('\n')}\n}\n`);

// ---- Emacs
const el = (v) => (Array.isArray(v) ? `(${v.map(el).join(' ')})` : quote(v));
write('emacs/lyn-languages.el', `;;; lyn-languages.el --- The languages of lyn-mode  -*- lexical-binding: t; -*-
;; ${MADE}
;;; Code:
(defconst lyn-languages
  '(${languages.map((l) => `(${l.id} :name ${quote(l.name)} :ext ${el(exts(l))} :cli ${quote(l.cli)} :project ${el(l.projectBins)} :markers ${el(l.markers)}
     :line ${el(l.line)} :block ${el(l.block[0] || [])} :strings ${el(l.strings)} :char ${l.char ? 't' : 'nil'} :raw ${l.rawStrings ? 't' : 'nil'} :var ${quote(l.var || '')}
     :define ${el(l.define)}
     :keyword ${el(l.words.keyword)}
     :type ${el(l.words.type)}
     :constant ${el(l.words.constant)}
     :builtin ${el(l.words.builtin)})`).join('\n    ')})
  "Every Lyn language: its words, its comments and strings, and its command.")
(provide 'lyn-languages)
;;; lyn-languages.el ends here
`);

// ---- Sublime Text and TextMate: the grammars of the VS Code extension as property lists
const bundle = 'textmate/Lyn.tmbundle';
write(`${bundle}/info.plist`, plistFile({ name: 'Lyn', uuid: uuid('bundle'), contactName: 'Lyn', description: `Lyn's JSX in ${languages.length} backend languages.` }));
for (const l of languages) {
  const g = JSON.parse(read(`data/syntaxes/${l.id}.tmLanguage.json`));
  delete g.$schema;
  const grammar = plistFile({ ...g, name: l.name, fileTypes: exts(l), uuid: uuid(`grammar ${l.id}`) });
  write(`sublime/Lyn/${l.name}.tmLanguage`, grammar);
  write(`${bundle}/Syntaxes/${l.name}.tmLanguage`, grammar);
  const comments = [];
  for (const c of l.line.slice(0, 1)) comments.push({ name: 'TM_COMMENT_START', value: `${c} ` });
  for (const [a, b] of l.block.slice(0, 1)) { const n = comments.length ? '_2' : ''; comments.push({ name: `TM_COMMENT_START${n}`, value: `${a} ` }, { name: `TM_COMMENT_END${n}`, value: ` ${b}` }); }
  const prefs = plistFile({ name: `Comments (${l.name})`, scope: l.scope, settings: { shellVariables: comments }, uuid: uuid(`comments ${l.id}`) });
  write(`sublime/Lyn/Comments (${l.name}).tmPreferences`, prefs);
  write(`${bundle}/Preferences/Comments (${l.name}).tmPreferences`, prefs);
  const snippets = JSON.parse(read(`data/snippets/${l.id}.json`));
  write(`sublime/Lyn/${l.name}.sublime-completions`, JSON.stringify({ scope: l.scope, completions: Object.entries(snippets).map(([name, s]) => ({ trigger: s.prefix, contents: plain(s.body), details: xml(s.description || name), kind: 'snippet' })) }, null, 2));
  // A renamed or removed snippet doesn't stay behind
  fs.rmSync(path.join(root, bundle, 'Snippets', l.name), { recursive: true, force: true });
  for (const [name, s] of Object.entries(snippets)) {
    const file = name.replace(/[^A-Za-z0-9 .+#-]/g, '-');
    write(`${bundle}/Snippets/${l.name}/${file}.tmSnippet`, plistFile({ name, scope: l.scope, tabTrigger: s.prefix, content: plain(s.body), uuid: uuid(`snippet ${l.id} ${name}`) }));
  }
}
write('sublime/LSP.sublime-settings', JSON.stringify({ clients: Object.fromEntries(languages.map((l) => [`lyn-${l.id}`, { enabled: l.id !== 'lyn', command: command(l), selector: l.scope }])) }, null, 2));

// ---- Visual Studio: it reads these grammars as they are
for (const l of languages) write(`visual-studio/Lyn/Syntaxes/${l.id}.tmLanguage.json`, JSON.stringify({ ...JSON.parse(read(`data/syntaxes/${l.id}.tmLanguage.json`)), name: l.name, fileTypes: exts(l) }, null, 2));

// ---- Kate, KWrite and KDevelop: markup and code take turns on a stack
const katePart = (l) => {
  const item = (w) => `        <item>${xml(w)}</item>`, rx = (s) => xml(s);
  const lists = Object.entries({ ...l.words, keyword: [...new Set([...l.words.keyword, ...l.define.map((d) => d.replace('.', ''))])] }).filter(([, w]) => w.length);
  const str = (q, i) => `      <context name="String${i}" attribute="String" lineEndContext="#stay">
${l.rawStrings || q === '`' || (l.long || []).some(([a]) => a === q) ? '' : `        <HlCStringChar attribute="Escape" context="#stay"/>\n        <RegExpr attribute="String" context="#stay" String="\\\\."/>\n`}        <StringDetect attribute="String" context="#pop" String="${rx((l.long || []).find(([a]) => a === q)?.[1] || q)}"/>
      </context>`;
  const opens = [...(l.long || []).map(([a]) => a), ...l.strings];
  const name = '[A-Za-z][A-Za-z0-9_.:\\-]*';
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE language>
<!-- ${MADE} -->
<language name="${xml(l.name)}" section="Sources" version="1" kateversion="5.79" extensions="${exts(l).map((e) => `*.${e}`).join(';')}" license="MIT" author="Lyn">
  <highlighting>
${lists.map(([k, w]) => `    <list name="${k}">\n${w.map(item).join('\n')}\n    </list>`).join('\n')}
    <contexts>
      <context name="Code" attribute="Normal Text" lineEndContext="#stay">
        <IncludeRules context="Common"/>
      </context>
      <context name="Block" attribute="Normal Text" lineEndContext="#stay">
        <DetectChar attribute="Symbol" context="#pop" char="}"/>
        <IncludeRules context="Common"/>
      </context>
      <context name="Common" attribute="Normal Text" lineEndContext="#stay">
        <DetectSpaces/>
${l.id === 'lyn' ? '        <StringDetect attribute="Directive" context="#stay" String="#["/>\n' : ''}${['c', 'cpp'].includes(l.host) ? '        <RegExpr attribute="Directive" context="Preprocessor" String="#\\s*(include|define|undef|ifdef|ifndef|if|else|elif|endif|pragma|error)\\b"/>\n' : ''}${l.block.map(([a]) => `        <StringDetect attribute="Comment" context="BlockComment" String="${rx(a)}" beginRegion="Comment"/>\n`).join('')}${l.line.map((c) => `        <StringDetect attribute="Comment" context="LineComment" String="${rx(c)}"/>\n`).join('')}        <RegExpr attribute="Tag" context="VoidTag" String="(?&lt;![A-Za-z0-9_\\)\\]:&lt;])&lt;(${VOID})(?=[\\s/&gt;]|$)"/>
        <RegExpr attribute="Tag" context="Tag" String="(?&lt;![A-Za-z0-9_\\)\\]:&lt;])&lt;(?!([A-Z]|${NOT_TAGS})\\b)${name}(?=[\\s/&gt;]|$)" beginRegion="Element"/>
        <RegExpr attribute="Tag" context="Children" String="(?&lt;![A-Za-z0-9_\\)\\]:&lt;])&lt;&gt;(?=\\s*(&lt;[^&lt;]|\\{${['lynx', 'lyno', 'lyngl'].includes(l.id) ? '' : '|$'}))" beginRegion="Element"/>
        <DetectChar attribute="Symbol" context="Block" char="{"/>
${l.char ? `        <RegExpr attribute="String" context="#stay" String="'(\\\\[^']{1,9}|[^'\\\\])'"/>\n` : ''}${opens.map((q, i) => `        <StringDetect attribute="String" context="String${i}" String="${rx(q)}"/>`).join('\n')}
${lists.map(([k]) => `        <keyword attribute="${k[0].toUpperCase() + k.slice(1)}" context="#stay" String="${k}"/>`).join('\n')}
${l.var ? `        <RegExpr attribute="Variable" context="#stay" String="[${l.var}]+[A-Za-z_][A-Za-z0-9_]*"/>\n` : ''}        <RegExpr attribute="Directive" context="#stay" String="@+[A-Za-z_][A-Za-z0-9_.]*"/>
        <RegExpr attribute="Number" context="#stay" String="\\b[0-9][A-Za-z0-9_]*(\\.[0-9]+)?"/>
        <DetectIdentifier/>
      </context>
      <context name="LineComment" attribute="Comment" lineEndContext="#pop">
        <RegExpr attribute="Directive" context="#stay" String="(@|lyn:)[A-Za-z]+"/>
      </context>
${l.block.map(([, b]) => `      <context name="BlockComment" attribute="Comment" lineEndContext="#stay">\n        <StringDetect attribute="Comment" context="#pop" String="${rx(b)}" endRegion="Comment"/>\n      </context>\n`).join('')}${['c', 'cpp'].includes(l.host) ? '      <context name="Preprocessor" attribute="Directive" lineEndContext="#pop">\n        <LineContinue attribute="Directive" context="#stay"/>\n      </context>\n' : ''}${opens.map(str).join('\n')}
      <context name="Tag" attribute="Normal Text" lineEndContext="#stay">
        <StringDetect attribute="Tag" context="#pop" String="/&gt;" endRegion="Element"/>
        <DetectChar attribute="Tag" context="#pop!Children" char="&gt;"/>
        <IncludeRules context="Attributes"/>
      </context>
      <context name="VoidTag" attribute="Normal Text" lineEndContext="#stay">
        <RegExpr attribute="Tag" context="#pop" String="/?&gt;"/>
        <IncludeRules context="Attributes"/>
      </context>
      <context name="Attributes" attribute="Normal Text" lineEndContext="#stay">
        <DetectChar attribute="Symbol" context="Block" char="{"/>
        <DetectChar attribute="String" context="DoubleQuoted" char="&quot;"/>
        <DetectChar attribute="String" context="SingleQuoted" char="'"/>
        <RegExpr attribute="Event" context="#stay" String="on[A-Z][A-Za-z]*"/>
        <RegExpr attribute="Attribute" context="#stay" String="[A-Za-z_@:][A-Za-z0-9_:.@\\-]*"/>
      </context>
      <context name="DoubleQuoted" attribute="String" lineEndContext="#stay">
        <DetectChar attribute="String" context="#pop" char="&quot;"/>
      </context>
      <context name="SingleQuoted" attribute="String" lineEndContext="#stay">
        <DetectChar attribute="String" context="#pop" char="'"/>
      </context>
      <context name="Children" attribute="Normal Text" lineEndContext="#stay">
        <RegExpr attribute="Tag" context="#pop" String="&lt;/(${name})?\\s*&gt;" endRegion="Element"/>
        <StringDetect attribute="Comment" context="HtmlComment" String="&lt;!--"/>
        <RegExpr attribute="Tag" context="VoidTag" String="&lt;(${VOID})(?=[\\s/&gt;]|$)"/>
        <RegExpr attribute="Tag" context="Tag" String="&lt;${name}" beginRegion="Element"/>
        <StringDetect attribute="Tag" context="Children" String="&lt;&gt;" beginRegion="Element"/>
        <DetectChar attribute="Symbol" context="Block" char="{"/>
      </context>
      <context name="HtmlComment" attribute="Comment" lineEndContext="#stay">
        <StringDetect attribute="Comment" context="#pop" String="--&gt;"/>
      </context>
    </contexts>
    <itemDatas>
${Object.entries({ 'Normal Text': 'dsNormal', Keyword: 'dsKeyword', Type: 'dsDataType', Constant: 'dsConstant', Builtin: 'dsBuiltIn', Variable: 'dsVariable', Directive: 'dsAttribute', Number: 'dsDecVal', String: 'dsString', Escape: 'dsSpecialChar', Comment: 'dsComment', Symbol: 'dsOperator', Tag: 'dsFunction', Attribute: 'dsOthers', Event: 'dsAttribute' }).map(([n, d]) => `      <itemData name="${n}" defStyleNum="${d}"/>`).join('\n')}
    </itemDatas>
  </highlighting>
  <general>
    <comments>
${l.line.length ? `      <comment name="singleLine" start="${rx(l.line[0])}"/>\n` : ''}${l.block.length ? `      <comment name="multiLine" start="${rx(l.block[0][0])}" end="${rx(l.block[0][1])}"/>\n` : ''}    </comments>
    <keywords casesensitive="${l.ignoreCase ? 0 : 1}"${l.ident ? ' weakDeliminator="-"' : ''}/>
  </general>
</language>
`;
};
for (const l of languages) write(`kate/${l.id}.xml`, katePart(l));

// ---- Editors that color line by line: micro, nano and Kakoune
const words = (list) => list.map(re).join('|');
const single = (l) => l.strings.includes("'");
const SQ = `'([^'\\\\]|\\\\.)*'`;
for (const l of languages) {
  const all = [...new Set([...l.words.keyword, ...l.define.map((d) => d.replace('.', ''))])];
  const lists = [['statement', all], ['type', l.words.type], ['constant', l.words.constant], ['identifier', l.words.builtin]].filter(([, w]) => w.length);
  const y = (s) => `'${s.replace(/'/g, "''")}'`;
  const region = (group, start, end, skip) => `    - ${group}:\n        start: ${y(start)}\n        end: ${y(end)}\n${skip ? `        skip: ${y(skip)}\n` : ''}        rules: []\n`;
  const multi = [...(l.long || []), ...l.strings.filter((q) => q !== "'").map((q) => [q, q])];
  write(`micro/${l.id}.yaml`, `# ${MADE}
filetype: ${l.id}

detect:
    filename: ${y(`\\.(${exts(l).join('|')})$`)}

rules:
${lists.map(([g, w]) => `    - ${g}: ${y(`${l.ignoreCase ? '(?i)' : ''}\\b(${words(w)})\\b`)}\n`).join('')}${l.var ? `    - preproc: ${y(`[${l.var}]+[A-Za-z_][A-Za-z0-9_]*`)}\n` : ''}    - special: '@+[A-Za-z_][A-Za-z0-9_.]*'
    - constant.number: '\\b[0-9][0-9a-zA-Z_]*(\\.[0-9]+)?\\b'
    - type.keyword: '\\s[A-Za-z][A-Za-z0-9_:-]*='
    - symbol.tag: '</?[a-z][A-Za-z0-9_-]*|/?>'
    - type: '</?[A-Z][A-Za-z0-9_.:-]*'
${l.char ? `    - constant.string: ${y("'([^'\\\\]|\\\\.[^']{0,8})'")}\n` : ''}${single(l) ? `    - constant.string: ${y(`(^|[\\s(\\[{=,:?>|&])${SQ}`)}\n` : ''}${multi.map(([a, b]) => region('constant.string', re(a), re(b), l.rawStrings || a === '`' || a.length > 1 ? '' : '\\\\.')).join('')}${l.block.map(([a, b]) => region('comment', re(a), re(b))).join('')}${l.line.map((c) => region('comment', l.id === 'lyn' && c === '#' ? '#([^\\[]|$)' : l.id === 'lynt' ? '(^|;)\\s*#' : re(c), '$')).join('')}    - comment:
        start: '<!--'
        end: '-->'
        rules: []
`);
  const n = (s) => `"${s}"`, ere = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const chunks = (w) => { const out = []; for (let i = 0; i < w.length; i += 40) out.push(w.slice(i, i + 40)); return out; };
  const nano = (color, w) => chunks(w).map((c) => `${l.ignoreCase ? 'icolor' : 'color'} ${color} ${n(`\\<(${c.map(ere).join('|')})\\>`)}\n`).join('');
  write(`nano/${l.id}.nanorc`, `## ${MADE}
syntax ${n(l.id)} ${n(`\\.(${exts(l).join('|')})$`)}
${l.line[0] ? `comment ${n(l.line[0])}` : `comment ${n(`${l.block[0][0]}|${l.block[0][1]}`)}`}

color brightmagenta "\\<[0-9][0-9a-zA-Z_]*(\\.[0-9]+)?\\>"
${nano('brightblue', all)}${nano('green', l.words.type)}${nano('magenta', l.words.constant)}${nano('cyan', l.words.builtin)}${l.var ? `color brightred "[${l.var}][A-Za-z_][A-Za-z0-9_]*"\n` : ''}color brightyellow "@+[A-Za-z_][A-Za-z0-9_.]*"
color brightcyan "[[:space:]][A-Za-z][A-Za-z0-9_:-]*="
color blue "</?[a-z][A-Za-z0-9_-]*|/?>"
color brightgreen "</?[A-Z][A-Za-z0-9_.:-]*"
${l.char ? `color yellow "'([^'\\]|\\\\[^']{1,9})'"\n` : ''}color yellow ""([^"\\]|\\\\.)*""
${single(l) ? `color yellow "(^|[[:space:](=,:?>|&{]|\\[)'([^'\\]|\\\\.)*'"\n` : ''}${l.strings.includes('"""') ? 'color yellow start="""""" end=""""""\n' : ''}${l.line.map((c) => `color brightblack "${l.id === 'lyn' && c === '#' ? '#([^[].*)?$' : l.id === 'lynt' ? '(^|;)[[:space:]]*#.*' : `${ere(c)}.*`}"\n`).join('')}${l.block.map(([a, b]) => `color brightblack start="${ere(a)}" end="${ere(b)}"\n`).join('')}`);
}

// Kakoune takes no backslash in front of a slash
const kre = (s) => re(s).replaceAll('\\/', '/');
write('kakoune/lyn.kak', `# ${MADE}
# Lyn's ${languages.length} languages for Kakoune

# Kakoune's own comment.kak declares these too, unless your autoload folder replaces Kakoune's
try %{ declare-option -docstring 'characters to insert at the beginning of a commented line' str comment_line '#' }
try %{ declare-option -docstring 'characters to insert before a commented block' str comment_block_begin }
try %{ declare-option -docstring 'characters to insert after a commented block' str comment_block_end }

${languages.map((l) => {
    const all = [...new Set([...l.words.keyword, ...l.define.map((d) => d.replace('.', ''))])], r = `shared/${l.id}`;
    const strs = [...(l.long || []), ...l.strings.filter((q) => q !== "'").map((q) => [q, q])];
    const kq = (s) => `'${s.replace(/'/g, "''")}'`;
    return `hook global BufCreate .*\\.(?:${exts(l).map(re).join('|')}) %{ set-option buffer filetype ${l.id} }
hook global WinSetOption filetype=${l.id} %{
    require-module ${l.id}
    add-highlighter window/${l.id} ref ${l.id}
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/${l.id} }
}
hook global BufSetOption filetype=${l.id} %{
${l.line.length ? `    set-option buffer comment_line ${kq(l.line[0])}\n` : ''}${l.block.length ? `    set-option buffer comment_block_begin ${kq(l.block[0][0])}\n    set-option buffer comment_block_end ${kq(l.block[0][1])}\n` : ''}}
provide-module ${l.id} %§
add-highlighter ${r} regions
add-highlighter ${r}/code default-region group
add-highlighter ${r}/html_comment region '<!--' '-->' fill comment
${l.block.map(([a, b], i) => `add-highlighter ${r}/block${i} region ${kq(kre(a))} ${kq(kre(b))} fill comment\n`).join('')}${l.line.map((c, i) => `add-highlighter ${r}/line${i} region ${kq(l.id === 'lyn' && c === '#' ? '#(?!\\[)' : l.id === 'lynt' ? '^\\h*#' : kre(c))} '$' fill comment\n`).join('')}${strs.map(([a, b], i) => `add-highlighter ${r}/string${i} region ${kq(kre(a))} ${kq(l.rawStrings || a === '`' || a !== b ? re(b) : a.length > 1 ? re(b) : `(?<!\\\\)(\\\\\\\\)*${b}`)} fill string\n`).join('')}add-highlighter ${r}/code/ regex ${kq(`\\b(${words(all)})\\b`)} 0:keyword
${[['type', l.words.type], ['value', l.words.constant], ['builtin', l.words.builtin]].filter(([, w]) => w.length).map(([f, w]) => `add-highlighter ${r}/code/ regex ${kq(`\\b(${words(w)})\\b`)} 0:${f}\n`).join('')}${l.var ? `add-highlighter ${r}/code/ regex ${kq(`[${l.var}]+[A-Za-z_]\\w*`)} 0:variable\n` : ''}add-highlighter ${r}/code/ regex '@+[A-Za-z_][\\w.]*' 0:meta
add-highlighter ${r}/code/ regex '\\b[0-9]\\w*(\\.[0-9]+)?\\b' 0:value
add-highlighter ${r}/code/ regex '(?<=\\s)[A-Za-z][\\w:-]*(?==)' 0:attribute
add-highlighter ${r}/code/ regex '</?[a-z][\\w-]*|/?>' 0:keyword
add-highlighter ${r}/code/ regex '</?([A-Z][\\w.:-]*)' 1:type
${single(l) || l.char ? `add-highlighter ${r}/code/ regex ${kq(single(l) ? `(?<![A-Za-z])'([^'\\\\\\n]|\\\\.)*'` : `'([^'\\\\]|\\\\[^']{1,9})'`)} 0:string\n` : ''}§
`;
  }).join('\n')}`);

// ---- Notepad++
for (const l of languages) {
  const kw = (n, w) => `            <Keywords name="Keywords${n}">${xml(w.join(' '))}</Keywords>\n`;
  const lc = l.line[0] || '', [bo, bc] = l.block[0] || ['', ''];
  const styles = { DEFAULT: ['000000', 0], COMMENTS: ['008000', 2], 'LINE COMMENTS': ['008000', 2], NUMBERS: ['FF8000', 0], KEYWORDS1: ['0000FF', 1], KEYWORDS2: ['8000FF', 0], KEYWORDS3: ['800000', 1], KEYWORDS4: ['0080C0', 0], OPERATORS: ['000080', 0], DELIMITERS1: ['A31515', 0], DELIMITERS2: ['A31515', 0] };
  write(`notepad++/${l.id}.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<!-- ${MADE} -->
<NotepadPlus>
    <UserLang name="${xml(l.name)}" ext="${exts(l).join(' ')}" udlVersion="2.1">
        <Settings>
            <Global caseIgnored="${l.ignoreCase ? 'yes' : 'no'}" allowFoldOfComments="no" foldCompact="no" forcePureLC="0" decimalSeparator="0"/>
            <Prefix Keywords1="no" Keywords2="no" Keywords3="no" Keywords4="no" Keywords5="no" Keywords6="no" Keywords7="no" Keywords8="no"/>
        </Settings>
        <KeywordLists>
            <Keywords name="Comments">${xml(lc ? `00${lc} 01 02 03${bo} 04${bc}` : `00 01 02 03${bo} 04${bc}`)}</Keywords>
            <Keywords name="Operators1">${xml('< > / = + - * % & | ! ? : ; , . ( ) [ ] { }')}</Keywords>
            <Keywords name="Folders in code1, open">{</Keywords>
            <Keywords name="Folders in code1, middle"></Keywords>
            <Keywords name="Folders in code1, close">}</Keywords>
${kw(1, [...new Set([...l.words.keyword, ...l.define.map((d) => d.replace('.', ''))])])}${kw(2, l.words.type)}${kw(3, l.words.constant)}${kw(4, l.words.builtin)}            <Keywords name="Delimiters">${xml(`00" 01${l.rawStrings ? '' : '\\'} 02"${single(l) ? ` 03' 04${l.rawStrings ? '' : '\\'} 05'` : ' 03 04 05'} 06 07 08 09 10 11 12 13 14 15 16 17 18 19 20 21 22 23`)}</Keywords>
        </KeywordLists>
        <Styles>
${Object.entries(styles).map(([n, [c, f]]) => `            <WordsStyle name="${n}" fgColor="${c}" bgColor="FFFFFF" fontStyle="${f}" nesting="0"/>`).join('\n')}
        </Styles>
    </UserLang>
</NotepadPlus>
`);
}

const small = (svg) => svg.replace('width="32" height="32"', 'width="16" height="16"');
// ---- JetBrains: the grammars and one line for each language
for (const l of languages) {
  const res = 'jetbrains/src/main/resources';
  write(`${res}/textmate/lyn/syntaxes/${l.id}.tmLanguage.json`, JSON.stringify({ ...JSON.parse(read(`data/syntaxes/${l.id}.tmLanguage.json`)), name: l.name, fileTypes: exts(l) }, null, 2));
  write(`${res}/textmate/lyn/${l.id}.configuration.json`, JSON.stringify({
    comments: { ...(l.line.length ? { lineComment: l.line[0] } : {}), ...(l.block.length ? { blockComment: l.block[0] } : {}) },
    brackets: [['{', '}'], ['[', ']'], ['(', ')']],
    autoClosingPairs: [['{', '}'], ['[', ']'], ['(', ')'], ['"', '"']].map(([open, close]) => ({ open, close })),
    surroundingPairs: [['{', '}'], ['[', ']'], ['(', ')'], ['"', '"']],
  }, null, 2));
  write(`${res}/textmate/lyn/snippets/${l.id}.json`, JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(read(`data/snippets/${l.id}.json`))).map(([k, s]) => [k, { ...s, body: plain(s.body).split('\n') }])), null, 2));
  write(`${res}/icons/${l.id}.svg`, small(read(`data/icons/${l.id}-light.svg`)));
  write(`${res}/icons/${l.id}_dark.svg`, small(read(`data/icons/${l.id}-dark.svg`)));
}
write('jetbrains/src/main/resources/textmate/lyn/package.json', JSON.stringify({
  name: 'lyn', version, engines: { vscode: '*' }, contributes: {
    languages: languages.map((l) => ({ id: l.id, aliases: [l.name], extensions: exts(l).map((e) => `.${e}`), configuration: `./${l.id}.configuration.json` })),
    grammars: languages.map((l) => ({ language: l.id, scopeName: l.scope, path: `./syntaxes/${l.id}.tmLanguage.json` })),
    snippets: languages.map((l) => ({ language: l.id, path: `./snippets/${l.id}.json` })),
  },
}, null, 2));
const servers4ij = (l) => `        <server id="lyn.${l.id}" name="${xml(l.name)}" factoryClass="com.lynjsx.editor.LynServers$${pascal(l)}">
            <description>${xml(`The ${l.cli} command's own server for .${exts(l).join(' and .')} files.`)}</description>
        </server>
        <fileNamePatternMapping patterns="${exts(l).map((e) => `*.${e}`).join(';')}" serverId="lyn.${l.id}" languageId="${l.id}"/>`;
write('jetbrains/src/main/java/com/lynjsx/editor/LynServers.java', `package com.lynjsx.editor;

/** ${MADE}: one factory for each language, since LSP4IJ doesn't say which server it asks for. */
public final class LynServers {
    private LynServers() {}
${languages.map((l) => `\n    public static final class ${pascal(l)} extends LynServerFactory {\n        public ${pascal(l)}() {\n            super("${l.id}");\n        }\n    }`).join('\n')}
}
`);
write('jetbrains/src/main/resources/META-INF/plugin.xml', `<!-- ${MADE} -->
<idea-plugin>
    <id>com.lynjsx.editor</id>
    <name>Lyn</name>
    <vendor url="https://lynjsx.com">Lyn</vendor>
    <description><![CDATA[
        <p>Support for <a href="https://lynjsx.com">Lyn</a>, server-first JSX in ${languages.length} backend languages: ${languages.map((l) => l.name.replace('Lyn ', '')).join(', ')}.</p>
        <ul>
            <li>Colors for the language and for the markup in it</li>
            <li>Errors, hover, completion, definitions and outline from each language's own server, as far as that server has them</li>
            <li>Snippets, and an icon for each kind of file</li>
        </ul>
    ]]></description>
    <depends>com.intellij.modules.platform</depends>
    <depends>org.jetbrains.plugins.textmate</depends>
    <depends>com.redhat.devtools.lsp4ij</depends>
    <extensions defaultExtensionNs="com.intellij">
        <textmate.bundleProvider implementation="com.lynjsx.editor.LynBundle"/>
        <fileIconProvider implementation="com.lynjsx.editor.LynIcons" order="first"/>
        <applicationConfigurable parentId="tools" id="com.lynjsx.editor" displayName="Lyn" instance="com.lynjsx.editor.LynConfigurable"/>
    </extensions>
    <extensions defaultExtensionNs="com.redhat.devtools.lsp4ij">
${languages.map(servers4ij).join('\n')}
    </extensions>
</idea-plugin>
`);
write('jetbrains/src/main/resources/lyn-languages.tsv', languages.map((l) => [l.id, l.name, exts(l).join(','), l.cli, l.projectBins.join(',')].join('\t')).join('\n'));

console.log(`${count} files for ${languages.length} languages`);
