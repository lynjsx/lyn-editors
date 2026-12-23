'use strict';

// Connects intel.js (what a name is, what fits here, which tag is open) to the editor, for all 18 languages.
// The language servers know Lyn's own helpers (state, context, Page.title, ...) and whether a file compiles; the
// index knows the project: variables, parameters, functions, components and classes.

const vscode = require('vscode');
const path = require('path');
const { LANGUAGES, JSX_EVENTS, SHARED_HOVERS, findProjectRootPath } = require('./multilang');
const { SPECS, ProjectIndex, resolveAt, completeAt, describe, tagProblems, qualifierAt } = require('./intel');

const ATTRIBUTES = ['class', 'id', 'key', 'style', 'href', 'type', 'name', 'value', 'placeholder', 'disabled', 'checked',
  'title', 'for', 'src', 'alt', 'role', 'required'];

/** How long suggestions wait for the language server: what the index knows shows up anyway. */
const HELPERS_WAIT = 1200;

/** Errors that come from markup that doesn't nest, as the nine compilers word them. */
const TAG_ERROR = /closing (?:JSX )?tag|never closed|\bunclosed\b|\bunterminated\b/i;

const KIND_NAMES = { component: 'component', function: 'function', class: 'class', module: 'package', field: 'field', parameter: 'parameter', lambda: 'parameter', variable: 'variable' };

/** @type {Map<string, ProjectIndex>} */
const projects = new Map();

/**
 * @param {vscode.TextDocument} doc
 * @param {string | null} frameworkRoot the checkout or package Lyn itself is in
 * @param {string | null} [appRoot] the project's directory, when the caller knows it
 */
function projectFor(doc, frameworkRoot, appRoot = null) {
  const found = appRoot || findProjectRootPath(doc.uri.fsPath);
  const root = found || path.dirname(doc.uri.fsPath);
  const key = `${doc.languageId}::${root}::${frameworkRoot || ''}`;
  if (!projects.has(key)) projects.set(key, new ProjectIndex(doc.languageId, root, frameworkRoot, { recurse: !!found }));
  return projects.get(key);
}

/** Text of the files that are being edited: what is on screen counts, not what is on disk. */
function unsaved(project) {
  const open = new Map();
  for (const doc of vscode.workspace.textDocuments) {
    const file = doc.uri.fsPath;
    if (doc.isDirty && doc.uri.scheme === 'file' && SPECS[project.langId].exts.includes(path.extname(file))
      && file.startsWith(project.root + path.sep)) open.set(file, doc.getText());
  }
  return open;
}

/** What the index knows about the name at a position. */
function lookup(project, doc, position) {
  return resolveAt(project, doc.uri.fsPath, doc.getText(), doc.offsetAt(position), unsaved(project));
}

function locationOf(doc, hit) {
  const { symbol } = hit;
  const uri = symbol.file === doc.uri.fsPath ? doc.uri : vscode.Uri.file(symbol.file);
  const start = new vscode.Position(symbol.line, symbol.col);
  return new vscode.Location(uri, new vscode.Range(start, start.translate(0, symbol.name.length)));
}

/** "Component", its declaration, the comment above it, and where it is. */
function hoverOf(project, doc, hit) {
  const { symbol, word } = hit;
  const index = symbol.file === doc.uri.fsPath ? project.file(symbol.file, doc.getText()) : project.file(symbol.file);
  const md = new vscode.MarkdownString();
  md.appendCodeblock(describe(index, symbol), LANGUAGES[doc.languageId].previewLang);
  const where = symbol.file === doc.uri.fsPath ? `line ${symbol.line + 1}` : `${vscode.workspace.asRelativePath(symbol.file)}:${symbol.line + 1}`;
  md.appendMarkdown(`${hit.framework ? 'Lyn ' : ''}${symbol.label || KIND_NAMES[symbol.kind]}${symbol.owner ? ` of \`${symbol.owner}\`` : ''}, ${where}`);
  if (symbol.doc) {
    md.appendMarkdown('\n\n');
    md.appendText(symbol.doc);
  }
  return new vscode.Hover(md, new vscode.Range(doc.positionAt(word.start), doc.positionAt(word.end)));
}

/**
 * Whether a language server's hover text, found by the bare word, is about the name at this position: not for words
 * between tags, and not for `loan.title` when the text is about `Page.title`.
 */
function serverHoverFits(project, doc, position, text) {
  const at = qualifierAt(project, doc.uri.fsPath, doc.getText(), doc.offsetAt(position));
  return at.code && text.includes(at.word) && (at.qualifier === null || (at.qualifier !== '' && text.includes(at.qualifier)));
}

function sharedHover(project, doc, position) {
  const range = doc.getWordRangeAtPosition(position, /[A-Za-z_][A-Za-z0-9_]*/);
  const word = range ? doc.getText(range) : '';
  if (!Object.prototype.hasOwnProperty.call(SHARED_HOVERS, word)) return null;
  const at = qualifierAt(project, doc.uri.fsPath, doc.getText(), doc.offsetAt(position));
  if (!at.code || (at.qualifier !== null && at.qualifier !== 'lyn')) return null;
  const md = new vscode.MarkdownString();
  md.appendMarkdown(`**${LANGUAGES[doc.languageId].name}** — \`${word}\`\n\n${SHARED_HOVERS[word]}`);
  return new vscode.Hover(md, range);
}

const ITEM_KINDS = () => ({
  component: vscode.CompletionItemKind.Class,
  function: vscode.CompletionItemKind.Function,
  class: vscode.CompletionItemKind.Class,
  module: vscode.CompletionItemKind.Module,
  field: vscode.CompletionItemKind.Field,
  parameter: vscode.CompletionItemKind.Variable,
  lambda: vscode.CompletionItemKind.Variable,
  variable: vscode.CompletionItemKind.Variable,
  html: vscode.CompletionItemKind.Property,
  prop: vscode.CompletionItemKind.Property,
});

/**
 * Suggestions at a position.
 * @param {() => Promise<vscode.CompletionItem[]>} helpers Lyn's own helpers, as the language server lists them;
 *   asked for only where a helper can stand
 * @returns {Promise<{mode: string, items: vscode.CompletionItem[]}>}
 */
async function suggestions(project, doc, position, helpers) {
  const text = doc.getText();
  const at = doc.offsetAt(position);
  const found = completeAt(project, doc.uri.fsPath, text, at, unsaved(project));
  const range = new vscode.Range(doc.positionAt(found.from), position);
  const kinds = ITEM_KINDS();
  const closing = text.slice(found.from - 2, found.from) === '</';
  const listed = () => Promise.race([helpers(), new Promise((resolve) => { setTimeout(() => resolve([]), HELPERS_WAIT); })]);
  const items = [];
  const seen = new Set();
  const mojo = doc.languageId === 'lynmojo';
  const add = (item, rank) => {
    const label = mojo ? String(item.label).replace(/\(.*$/, '') : item.label; // its server lists `state(` beside `state`
    if (seen.has(label)) return;
    seen.add(label);
    item.sortText = `${rank}${String(items.length).padStart(5, '0')}`;
    if (!item.range) item.range = range;
    items.push(item);
  };

  for (const s of found.items) {
    const item = new vscode.CompletionItem(s.name, found.mode === 'member' && s.kind === 'function' ? vscode.CompletionItemKind.Method : kinds[s.kind]);
    const local = s.kind === 'variable' || s.kind === 'parameter' || s.kind === 'lambda';
    if (s.signature) item.detail = s.signature;
    else if (local || s.kind === 'field') item.detail = s.type && s.type !== 'var' ? (mojo ? `${s.name}: ${s.type}` : `${s.type} ${s.name}`) : KIND_NAMES[s.kind];
    else if (s.kind === 'prop') item.detail = s.type || 'prop';
    if (s.doc) item.documentation = s.doc;
    if (s.file && s.file !== doc.uri.fsPath && !item.documentation) item.documentation = vscode.workspace.asRelativePath(s.file);
    if (s.kind === 'prop') item.insertText = new vscode.SnippetString(`${s.name}={$0}`);
    if (found.mode === 'tag' && s.kind === 'component' && !closing) item.insertText = new vscode.SnippetString(`${s.name}$0 />`);
    add(item, local || s.kind === 'prop' ? 0 : s.file === doc.uri.fsPath ? 1 : 2);
  }

  if (found.mode === 'code' && !/^[$@%]/.test(text.slice(found.from, at))) { // not after a sigil: helpers have none
    for (const item of await listed()) add(item, 3);
  } else if (found.mode === 'member' && found.qualifier) {
    // The server lists `Page.title`; after `Page.` only `title` is missing.
    for (const item of await listed()) {
      const label = String(item.label);
      const m = /^(.*?)(?:\.|::|->|:)(\w+)/.exec(label);
      if (!m || m[1] !== found.qualifier) continue;
      const short = new vscode.CompletionItem(m[2], vscode.CompletionItemKind.Method);
      short.detail = item.detail || label;
      short.documentation = item.documentation;
      add(short, 1);
    }
  } else if (found.mode === 'props' || found.mode === 'attributes') {
    if (found.mode === 'attributes') {
      for (const name of ATTRIBUTES) {
        const item = new vscode.CompletionItem(name, vscode.CompletionItemKind.Property);
        item.insertText = new vscode.SnippetString(name === 'disabled' || name === 'checked' || name === 'required' ? name : `${name}="$0"`);
        add(item, 2);
      }
    }
    const { arrowStyle } = LANGUAGES[doc.languageId];
    const end = arrowStyle.includes('{') ? ' }'
      : (arrowStyle.startsWith('function(') || arrowStyle.startsWith('fn ') || arrowStyle.startsWith('fun(')) ? ' end'
      : '';
    for (const name of JSX_EVENTS) {
      const item = new vscode.CompletionItem(name, vscode.CompletionItemKind.Event);
      item.insertText = new vscode.SnippetString(`${name}={${arrowStyle.replace(/\$/g, '\\$')}$0${end}}`);
      add(item, 3);
    }
    const permission = new vscode.CompletionItem('permission', vscode.CompletionItemKind.Property);
    permission.detail = 'Granular RBAC permission key';
    permission.insertText = new vscode.SnippetString('permission="${1:resource.action}"');
    add(permission, 3);
  }
  return { mode: found.mode, items };
}

/**
 * Compilers point at the closing tag where they gave up, often one character wide. Put the error on the tag that
 * was never closed instead, and make every error wide enough to see.
 * @param {vscode.TextDocument} doc
 * @param {vscode.Diagnostic[]} found  what the compiler reported
 * @param {boolean} [compiled]  false when no compiler looked at the file: then the markup check stands alone
 * @returns {vscode.Diagnostic[]}
 */
function refineDiagnostics(doc, found, compiled = true) {
  const mojo = doc.languageId === 'lynmojo';
  if (mojo) found = found.filter((d, i) => i === found.findIndex((x) => x.message === d.message && x.range.start.line === d.range.start.line)); // its server says some errors twice
  const errors = found.filter((d) => d.severity === vscode.DiagnosticSeverity.Error);
  for (const d of found) d.range = visibleRange(doc, d.range);
  if (compiled && errors.length === 0 && !mojo) return found; // Lyn Mojo's server lets a second </main> pass
  const text = doc.getText();
  const problems = tagProblems(doc.languageId, text);
  if (problems.length === 0) return found;

  const marks = problems.map((p) => {
    const range = new vscode.Range(doc.positionAt(p.start), doc.positionAt(p.end));
    const label = p.name ? `<${p.name}>` : '<>';
    const message = p.kind === 'stray' ? `</${p.name}> closes nothing: no ${label} is open here.`
      : p.kind === 'outside' ? `${label} stands outside the markup: put it into the element before it, or behind return.`
      : p.kind === 'unfinished' ? `The ${label} tag has no closing >.`
        : `${label} is never closed. Add </${p.name}>, or end the tag with />.`;
    const d = new vscode.Diagnostic(range, message, vscode.DiagnosticSeverity.Error);
    d.source = 'lyn';
    d.code = 'tag';
    return d;
  });
  const replaced = errors.filter((d) => TAG_ERROR.test(d.message));
  // Where the compiler noticed, when that is further down; some report only the start of the block.
  const first = replaced.find((d) => d.range.start.isAfter(marks[0].range.end));
  if (first) {
    marks[0].relatedInformation = [new vscode.DiagnosticRelatedInformation(new vscode.Location(doc.uri, first.range), first.message)];
  }
  return [...marks, ...found.filter((d) => !replaced.includes(d))];
}

/** The structs and functions of a file with all their lines, for Lyn Mojo, whose server lists none. */
function outline(project, doc) {
  const Kind = vscode.SymbolKind;
  const kinds = { component: Kind.Class, class: Kind.Struct, function: Kind.Function, field: Kind.Constant };
  const top = [];
  const structs = new Map();
  const symbols = project.file(doc.uri.fsPath, doc.getText()).symbols.filter((s) => s.from === undefined && kinds[s.kind]);
  for (const s of symbols.sort((a, b) => a.start - b.start)) {
    const name = new vscode.Range(doc.positionAt(s.start), doc.positionAt(s.start + s.name.length));
    const range = s.decl === undefined ? new vscode.Range(s.line, 0, s.line, doc.lineAt(s.line).text.length) : new vscode.Range(doc.positionAt(s.decl), doc.positionAt(s.to));
    const kind = !s.owner ? kinds[s.kind] : s.kind === 'field' ? Kind.Field : Kind.Method;
    const item = new vscode.DocumentSymbol(s.name, s.params ? `(${s.params})` : s.type || '', kind, range, name);
    item.children = [];
    if (s.kind === 'class') structs.set(s.name, item);
    (structs.get(s.owner) ? structs.get(s.owner).children : top).push(item);
  }
  return top;
}

/** At least a word, or the line's text: a one-character mark in the margin is easy to miss. */
function visibleRange(doc, range) {
  const line = Math.min(range.start.line, doc.lineCount - 1);
  const text = doc.lineAt(line).text;
  if (range.end.line > range.start.line || range.end.character - range.start.character > 1) return range;
  const start = Math.min(range.start.character, text.length);
  const word = start > 0 && doc.getWordRangeAtPosition(new vscode.Position(line, start), /<\/?[A-Za-z][\w.-]*>?|[$@%]?[A-Za-z_]\w*/);
  if (word) return word;
  const from = start > 0 && text.slice(start).trim() ? start : text.length - text.trimStart().length;
  return new vscode.Range(line, from, line, Math.max(from + 1, text.trimEnd().length));
}

module.exports = { projectFor, lookup, locationOf, hoverOf, serverHoverFits, sharedHover, suggestions, refineDiagnostics, outline };
