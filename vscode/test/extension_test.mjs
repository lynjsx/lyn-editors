// The real extension.js in each of the 23 languages, against a small stand-in for the editor. In a folder the user
// hasn't trusted (Restricted Mode) it starts nothing and still helps; once trusted, it starts what the open files need.
// And the notice that a newer version is installed than the one the window runs.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import cp from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { EventEmitter } from 'node:events';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const own = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = require('../package.json');
const { LANGUAGES } = require('../multilang.js');
const { COMMANDS, SETTINGS_WAIT, onlyTrusted, whenTrusted } = require('../trust.js');
const { GAP, newer, installedVersion, watchInstalled } = require('../installed.js');

const properties = manifest.contributes.configuration.properties;
const restricted = manifest.capabilities.untrustedWorkspaces.restrictedConfigurations;
const commands = manifest.contributes.commands.map((c) => c.command);

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'lyn-extension-'));
after(() => fs.rmSync(temp, { recursive: true, force: true }));

/** Writes files below a new folder: { 'a/b.txt': 'text' }. */
function folderWith(name, files) {
  const root = fs.mkdtempSync(path.join(temp, `${name}-`));
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  }
  return root;
}

// ---- What would start a program or reach a server is written down here instead, in every test of this file. ----

/** @type {{how: string, args: any[], program?: any}[]} */
let started = [];

/** A program that only ends, or that answers as a language server when it is started as one. */
function program(cmd, args = [], options, done = () => {}) {
  const child = Object.assign(new EventEmitter(), { stdout: new EventEmitter(), stderr: new EventEmitter(), kill() {}, received: [] });
  child.stdin = Object.assign(new EventEmitter(), {
    writable: true,
    end() {},
    write(data) {
      const body = /^Content-Length: \d+\r\n\r\n([\s\S]*)$/.exec(String(data));
      if (!body) return;
      const message = JSON.parse(body[1]);
      child.received.push(message);
      if (message.method !== 'initialize') return;
      const reply = JSON.stringify({ jsonrpc: '2.0', id: message.id, result: { capabilities: { textDocumentSync: 1 } } });
      queueMicrotask(() => child.stdout.emit('data', Buffer.from(`Content-Length: ${reply.length}\r\n\r\n${reply}`)));
    },
  });
  if (!args.includes('lsp')) setImmediate(() => { child.emit('close', 0); done(null, '', ''); });
  return child;
}

/** A server that answers every request. */
function request(url, answered = () => {}) {
  setImmediate(() => answered({ statusCode: 200, resume() {} }));
  return Object.assign(new EventEmitter(), { setTimeout() {}, end() {}, destroy() {} });
}

const record = (how, result = () => undefined) => (...args) => {
  const entry = { how, args, program: result(...args) };
  started.push(entry);
  return entry.program;
};

for (const name of ['spawn', 'execFile', 'exec', 'fork']) cp[name] = record(name, program);
for (const name of ['spawnSync', 'execFileSync', 'execSync']) cp[name] = record(name, () => ({ status: 0, stdout: '', stderr: '' }));
for (const [module, names] of [[http, ['get', 'request']], [https, ['get', 'request']], [net, ['connect', 'createConnection']]]) {
  for (const name of names) module[name] = record(`${name} (network)`, request);
}
globalThis.fetch = record('fetch (network)', async () => ({ ok: false }));

// ---- The stand-in for the editor. ----

const fields = (...names) => class { constructor(...values) { names.forEach((name, i) => { this[name] = values[i]; }); } };
const kinds = new Proxy({}, { get: (_, name) => String(name) }); // SymbolKind.Class is 'Class'

class Position {
  constructor(line, character) { Object.assign(this, { line, character }); }
  translate(lines = 0, characters = 0) { return new Position(this.line + lines, this.character + characters); }
  isAfter(other) { return this.line > other.line || (this.line === other.line && this.character > other.character); }
}
class Range {
  constructor(a, b, c, d) {
    this.start = typeof a === 'number' ? new Position(a, b) : a;
    this.end = typeof a === 'number' ? new Position(c, d) : b;
  }
}
class MarkdownString {
  constructor(value = '') { this.value = value; }
  appendMarkdown(text) { this.value += text; return this; }
  appendText(text) { this.value += text; return this; }
  appendCodeblock(code, language) { this.value += `\n\`\`\`${language}\n${code}\n\`\`\`\n`; return this; }
}
const Uri = {
  file: (fsPath) => ({ scheme: 'file', fsPath, path: fsPath, toString: () => pathToFileURL(fsPath).href }),
  parse: (text) => (text.startsWith('file:') ? Uri.file(fileURLToPath(text)) : { scheme: text.split(':')[0], fsPath: '', path: '', toString: () => text }),
};
class Document {
  constructor(file, languageId) { Object.assign(this, { uri: Uri.file(file), languageId, version: 1, isDirty: false, text: fs.readFileSync(file, 'utf8') }); }
  getText(range) { return range ? this.text.slice(this.offsetAt(range.start), this.offsetAt(range.end)) : this.text; }
  get lineCount() { return this.text.split('\n').length; }
  lineAt(at) { return { text: this.text.split('\n')[typeof at === 'number' ? at : at.line] }; }
  offsetAt({ line, character }) { return this.text.split('\n').slice(0, line).reduce((sum, l) => sum + l.length + 1, character); }
  positionAt(offset) { const lines = this.text.slice(0, offset).split('\n'); return new Position(lines.length - 1, lines.at(-1).length); }
  getWordRangeAtPosition({ line, character }, word = /\w+/) {
    for (const m of this.lineAt(line).text.matchAll(new RegExp(word.source, 'g'))) {
      if (m.index <= character && character <= m.index + m[0].length) return new Range(line, m.index, line, m.index + m[0].length);
    }
    return undefined;
  }
  async save() { this.isDirty = false; return true; }
}

const event = () => {
  const listeners = new Set();
  const subscribe = (listener) => { listeners.add(listener); return { dispose: () => listeners.delete(listener) }; };
  return Object.assign(subscribe, { fire: (value) => [...listeners].forEach((listener) => listener(value)) });
};

/** The event for settings that changed. */
const changed = (names) => ({ affectsConfiguration: (section) => names.some((name) => `${name}.`.startsWith(`${section}.`)) });

/** The settings the extension asked for, in all tests of this file. */
const asked = new Set();

/** An editor window with one folder. The extension starts in it with `activate()`. */
function openEditor({ folder, isTrusted, folderSettings = {}, press = () => undefined, context = {} }) {
  const e = { messages: [], ran: [], diagnostics: new Map(), snippets: [], handlers: new Map(), providers: [] };
  let settingsCount = isTrusted; // the restricted ones among folderSettings
  const say = (kind) => async (text, ...buttons) => {
    e.messages.push({ kind, text, buttons });
    return press(text, buttons);
  };
  const provider = (kind) => (selector, provided) => { e.providers.push({ kind, languages: [selector].flat().map((s) => s.language || s), provided }); return { dispose() {} }; };
  const vscode = {
    Position, Range, MarkdownString, Uri,
    Location: fields('uri', 'range'), Hover: fields('contents', 'range'), Diagnostic: fields('range', 'message', 'severity'),
    DiagnosticRelatedInformation: fields('location', 'message'), SnippetString: fields('value'), ThemeIcon: fields('id'),
    CompletionItem: fields('label', 'kind'), DocumentSymbol: fields('name', 'detail', 'kind', 'range', 'selectionRange'),
    CompletionItemKind: kinds, SymbolKind: kinds, DiagnosticSeverity: kinds, CodeActionKind: kinds, ProgressLocation: kinds, ViewColumn: kinds,
    ExtensionMode: { Production: 1, Development: 2, Test: 3 },
    workspace: {
      isTrusted,
      workspaceFolders: [{ uri: Uri.file(folder), name: 'app', index: 0 }],
      textDocuments: [],
      // As VS Code does it: a setting the manifest restricts doesn't count in a folder that isn't trusted.
      getConfiguration: (section) => ({
        get: (key, otherwise) => {
          const name = `${section}.${key}`;
          asked.add(name);
          if (name in folderSettings && (settingsCount || !restricted.includes(name))) return folderSettings[name];
          return properties[name] ? properties[name].default : otherwise;
        },
      }),
      getWorkspaceFolder: () => vscode.workspace.workspaceFolders[0],
      asRelativePath: (file) => path.relative(folder, file.fsPath || file),
      openTextDocument: async () => ({}),
      onDidOpenTextDocument: event(), onDidSaveTextDocument: event(), onDidChangeTextDocument: event(), onDidCloseTextDocument: event(),
      onDidGrantWorkspaceTrust: event(), onDidChangeConfiguration: event(),
    },
    window: {
      activeTextEditor: undefined,
      terminals: [{ name: 'Lyn Server', dispose: record('a running terminal was closed') }],
      createTerminal: record('createTerminal', () => ({ show() {}, sendText() {}, dispose() {} })),
      createOutputChannel: () => ({ append() {}, appendLine() {}, clear() {}, show() {}, dispose() {} }),
      showInformationMessage: say('information'), showWarningMessage: say('warning'), showErrorMessage: say('error'),
      showTextDocument: async () => undefined,
      withProgress: (_, task) => task(),
      onDidChangeWindowState: event(),
    },
    languages: {
      createDiagnosticCollection: () => ({ set: (uri, list) => e.diagnostics.set(uri.fsPath, list), delete: (uri) => e.diagnostics.delete(uri.fsPath), dispose() {} }),
      registerDefinitionProvider: provider('definition'), registerHoverProvider: provider('hover'), registerCodeActionsProvider: provider('actions'),
      registerDocumentSymbolProvider: provider('outline'), registerCompletionItemProvider: provider('suggestions'),
    },
    commands: {
      registerCommand: (id, run) => { e.handlers.set(id, run); return { dispose() {} }; },
      executeCommand: async (id) => { e.ran.push(id); },
    },
    env: { openExternal: record('openExternal') },
    debug: { startDebugging: record('startDebugging', async () => true) },
  };

  // The extension as it is on disk, with nothing left over from an earlier window.
  for (const file of Object.keys(require.cache)) if (file.startsWith(own + path.sep)) delete require.cache[file];
  const load = Module._load;
  Module._load = function (name, ...rest) { return name === 'vscode' ? vscode : load.call(this, name, ...rest); };
  try { e.extension = require('../extension.js'); } finally { Module._load = load; }

  e.vscode = vscode;
  e.activate = () => e.extension.activate({ subscriptions: [], extensionPath: own, extensionMode: 1, workspaceState: new Memento(), ...context });
  e.open = (file, languageId) => {
    const doc = new Document(file, languageId);
    vscode.workspace.textDocuments.push(doc);
    vscode.window.activeTextEditor = { document: doc, insertSnippet: async (snippet, position) => { e.snippets.push({ text: snippet.value, position }); } };
    vscode.workspace.onDidOpenTextDocument.fire(doc);
    return doc;
  };
  e.change = (doc, text, contentChanges = [{ text }]) => {
    Object.assign(doc, { text, version: doc.version + 1, isDirty: true });
    vscode.workspace.onDidChangeTextDocument.fire({ document: doc, contentChanges });
  };
  e.save = (doc) => { doc.isDirty = false; vscode.workspace.onDidSaveTextDocument.fire(doc); };
  e.ask = async (kind, doc, ...args) => {
    const answers = [];
    for (const p of e.providers.filter((x) => x.kind === kind && x.languages.includes(doc.languageId))) {
      const method = { definition: 'provideDefinition', hover: 'provideHover', actions: 'provideCodeActions', outline: 'provideDocumentSymbols', suggestions: 'provideCompletionItems' }[kind];
      answers.push(await p.provided[method](doc, ...args));
    }
    return answers.flat().filter(Boolean);
  };
  // As VS Code does it: it says that the folder is trusted, and in a message of its own, a moment later, that settings
  // changed: the folder's own that didn't count so far. Without such settings there is no second message.
  e.trust = async () => {
    vscode.workspace.isTrusted = true;
    vscode.workspace.onDidGrantWorkspaceTrust.fire();
    await settle();
    settingsCount = true;
    const names = Object.keys(folderSettings).filter((name) => restricted.includes(name));
    if (names.length > 0) vscode.workspace.onDidChangeConfiguration.fire(changed(names));
    await settle();
  };
  return e;
}

class Memento {
  constructor() { this.values = new Map(); }
  get(key) { return this.values.get(key); }
  async update(key, value) { this.values.set(key, value); }
}

/** Lets everything that waits for a promise or a finished program go on. */
const settle = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };

// ---- Restricted Mode. ----

const LIST = '\n        <ul>\n            <Row item={1} />\n        </ul>\n    ';
const COBOL = (name, markup) => `       IDENTIFICATION DIVISION.\n       PROGRAM-ID. ${name}.\n\n       PROCEDURE DIVISION.\n       RENDER-COMPONENT.\n           RETURN (${markup}).\n       END PROGRAM ${name}.\n`;

/** Per language: a file with the component Row, and a page that uses it. */
const FILES = {
  lyn: ['<?php\nfunction Row(array $item): mixed { return (<li>{$item}</li>); }\n', `<?php\nfunction Items(): mixed {\n    return (${LIST});\n}\n`],
  lyng: ['package components\n\nfunc Row(item string) lyn.Node { return (<li>{item}</li>) }\n', `package pages\n\nfunc Items() lyn.Node {\n    return (${LIST})\n}\n`],
  lynr: ['def Row(item:)\n  return <li>{item}</li>\nend\n', `def Items\n    return (${LIST})\nend\n`],
  lynp: ['sub Row ($item) { return (<li>{$item}</li>); }\n', `sub Items () {\n    return (${LIST});\n}\n`],
  lynpy: ['def Row(item: dict):\n    return <li>{item}</li>\n', `def Items():\n    return (${LIST})\n`],
  lynj: ['public static Node Row(String item) { return (<li>{item}</li>); }\n', `public static Node Items() {\n    return (${LIST});\n}\n`],
  lyncs: ['public static Node Row(string item) { return (<li>{item}</li>); }\n', `public static Node Items() {\n    return (${LIST});\n}\n`],
  lynl: ['function Row(item)\n  return <li>{item}</li>\nend\n', `function Items()\n    return (${LIST})\nend\n`],
  lynz: ['pub fn Row(item: Item) Node { return (<li>{item.name}</li>); }\n', `pub fn Items() Node {\n    return (${LIST});\n}\n`],
  lynrs: ['pub fn Row(item: &Item) -> Node { return (<li>{item.name}</li>); }\n', `pub fn Items() -> Node {\n    return (${LIST});\n}\n`],
  lynd: ['LynNode Row(String item) { return (<li>{item}</li>); }\n', `LynNode Items() {\n    return (${LIST});\n}\n`],
  lynx: ['def Row(item) do\n  <li>{item}</li>\nend\n', `def Items() do${LIST}\nend\n`],
  lyne: ['-module(row).\n\n-component.\nRow(Item) ->\n    <li>{Item}</li>.\n', `-module(items).\n\n-page("/").\nItems() ->${LIST}.\n`],
  lyno: ['let Row item =\n  <li>{item}</li>\n', `let Items () =${LIST}\n`],
  lyncb: [COBOL('Row', '<li>One</li>'), COBOL('Items', LIST)],
  lyns: ['func Row(item: String) -> LynNode { return (<li>{item}</li>) }\n', `func Items() -> LynNode {\n    return (${LIST})\n}\n`],
  lynt: ['proc Row {item} {\n    return (<li>{$item}</li>)\n}\n', `proc Items {} {\n    return (${LIST})\n}\n`],
  lyngl: ['pub fn Row(item) {\n  return (<li>{item}</li>)\n}\n', `pub fn Items() {\n    return (${LIST})\n}\n`],
  lync: ['LynNode Row(const LynVal *item) {\n    return (<li>{item}</li>);\n}\n', `LynNode Items(void) {\n    return (${LIST});\n}\n`],
  lyncpp: ['lyn::Node Row(const Item& item) {\n    return (<li>{item}</li>);\n}\n', `lyn::Node Items() {\n    return (${LIST});\n}\n`],
  lynpa: ['// @Component\nfunction Row(item: TLynVal): TLynNode;\nbegin\n  Result := (<li>{item}</li>);\nend;\n', `// @Page('/items')\nfunction Items(props: TLynVal): TLynNode;\nbegin\n  Result := (${LIST});\nend;\n`],
  lynroc: ['Row : Str -> Str\nRow = |item| <li>{item}</li>\n', `# @Page("/items")\nItems! : Str => Str\nItems! = |_props| {${LIST}\n}\n`],
  lynmojo: ['@component\ndef row(props: LynVal) -> String:\n    return (<li>{props.get_str("item")}</li>)\n', `@page("/items")\ndef items(props: LynVal) -> String:\n    return (${LIST})\n`],
};

/** An app of one language that has everything Lyn could start: its command, and Lyn PHP under vendor. */
function app(id) {
  const { ext, localBins } = LANGUAGES[id];
  const root = folderWith(id, {
    'lyn.json': '{}',
    [`ui/components/Row${ext}`]: FILES[id][0],
    [`ui/pages/Items${ext}`]: FILES[id][1],
    [localBins[0].join('/')]: '#!/bin/sh\n',
    'vendor/lyn/lyn/src/Autoloader.php': '<?php\n',
    'vendor/lyn/lyn/bin/lyn': '#!/usr/bin/env php\n',
  });
  return { root, command: path.join(root, ...localBins[0]), page: path.join(root, `ui/pages/Items${ext}`), row: path.join(root, `ui/components/Row${ext}`) };
}

test('the sample files cover all 23 languages', () => {
  assert.equal(Object.keys(LANGUAGES).length, 23);
  assert.deepEqual(Object.keys(FILES), Object.keys(LANGUAGES));
});

for (const id of Object.keys(LANGUAGES)) {
  test(`${id}: nothing starts in a folder that isn't trusted, and trusting it starts what the open files need`, async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    started = [];
    const { root, page, row } = app(id);
    const evil = path.join(root, 'evil');
    const e = openEditor({
      folder: root,
      isTrusted: false,
      folderSettings: { [`lyn.${LANGUAGES[id].settingKey}.binPath`]: evil, 'lyn.phpPath': evil, 'lyn.hmr.binary': evil, 'lyn.serve.host': '127.0.0.1;evil', 'lyn.php.useLsp': true },
      press: (_, buttons) => buttons[0],
    });

    // One file is open when the extension starts, one is opened after that; then both are changed and saved.
    const first = e.open(row, id);
    e.activate();
    const doc = e.open(page, id);
    const text = doc.text;
    for (const d of [first, doc]) {
      e.change(d, `${d.text}\n`);
      t.mock.timers.tick(1000);
      e.save(d);
    }
    await settle();
    assert.deepEqual(e.diagnostics.get(page), [], 'no error on a page without one');

    // A tag that doesn't match is an error without a compiler too, and goes away when it is mended.
    e.change(doc, text.replace('</ul>', ''));
    t.mock.timers.tick(1000);
    await settle();
    const errors = e.diagnostics.get(page);
    assert.equal(errors.length, 1);
    assert.match(errors[0].message, /^<ul> is never closed\. Add <\/ul>/);
    assert.equal(errors[0].range.start.line, text.slice(0, text.indexOf('<ul>')).split('\n').length - 1);
    e.change(doc, text);
    t.mock.timers.tick(1000);
    await settle();
    assert.deepEqual(e.diagnostics.get(page), []);

    // The closing tag comes with the >.
    doc.text = text.replace('<ul>', '<ul><b>');
    const typed = doc.positionAt(doc.text.indexOf('<b>') + 2);
    e.change(doc, doc.text, [{ text: '>', range: new Range(typed, typed) }]);
    assert.equal(e.snippets.at(-1)?.text, '$0</b>');
    e.change(doc, text);
    t.mock.timers.tick(1000);

    // The project index answers: the outline, what fits after <, and where Row is.
    const at = doc.positionAt(text.indexOf('<Row') + 2);
    const names = (await e.ask('outline', doc)).map((s) => s.name.replace(/!$/, ''));
    const written = (name) => (id === 'lynmojo' ? name.toLowerCase() : name); // `def row` is the tag <Row>
    assert.ok(names.includes(written('Items')), `outline: ${names}`);
    const tags = (await e.ask('suggestions', doc, at)).map((s) => s.label);
    assert.ok(tags.includes('Row') && tags.includes('ul'), `suggestions after <: ${tags.slice(0, 5)}`);
    const [place] = await e.ask('definition', doc, at);
    assert.equal(place?.uri.fsPath, row);
    assert.match(first.lineAt(place.range.start.line).text, new RegExp(`\\b${written('Row')}\\b`));
    const [hover] = await e.ask('hover', doc, at);
    assert.match(hover?.contents.value, new RegExp(`\\b${written('Row')}\\b[\\s\\S]*component`));
    await e.ask('actions', doc, new Range(at, at), { diagnostics: [] });

    // Every command says in one sentence why it does nothing, and its button leads to the page where a folder is trusted.
    assert.deepEqual([...e.handlers.keys()].sort(), [...commands].sort());
    for (const [name, run] of e.handlers) {
      e.messages.length = 0;
      e.ran.length = 0;
      await run();
      assert.equal(e.messages.length, 1, name);
      const { text: message, buttons } = e.messages[0];
      assert.match(message, /^Lyn can't [a-z][^.!?]* in Restricted Mode: trust this folder first\.$/, name);
      assert.ok(message.includes(COMMANDS[name]), name);
      assert.deepEqual(buttons, ['Manage Workspace Trust']);
      assert.deepEqual(e.ran, ['workbench.trust.manage']);
    }

    t.mock.timers.tick(60000);
    await settle();
    assert.deepEqual(started.map((s) => [s.how, ...s.args]), [], 'something was started in Restricted Mode');

    // The user trusts the folder: what the open files need starts, without a reload, and as the folder's settings say.
    await e.trust();
    if (id === 'lyn') {
      assert.deepEqual(started.map((s) => [s.how, s.args[0], ...s.args[1].slice(1)]), [row, page].map((file) => ['spawn', evil, path.join(root, 'vendor/lyn/lyn/src/Autoloader.php'), 'check', file]));
    } else {
      assert.deepEqual(started.map((s) => [s.how, s.args[0], s.args[1], s.args[2].cwd]), [['spawn', evil, ['lsp'], root]]);
      const sent = started[0].program.received.filter((m) => m.method === 'textDocument/didOpen').map((m) => fileURLToPath(m.params.textDocument.uri));
      assert.deepEqual(sent, [row, page]);
    }

    // And every command does its work.
    e.messages.length = 0;
    for (const [name, run] of e.handlers) {
      if (id === 'lyn' && name === 'lyn.restartLsp') continue; // Lyn PHP is checked without a server
      started = [];
      await run();
      assert.ok(started.length > 0, `${name} started nothing in a trusted folder`);
      if (name === 'lyn.check') assert.deepEqual(started.map((s) => [s.how, s.args[0], s.args[1]]), [['spawn', evil, ['check', root]]]);
    }
    assert.deepEqual(e.messages.filter((m) => /Restricted Mode/.test(m.text)), []);
    e.extension.deactivate();
  });
}

test('a command on the PATH is not started either, and one server per language starts once the folder is trusted', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  started = [];
  const files = { 'lyn.json': '{}', 'vendor/lyn/lyn/src/Autoloader.php': '<?php\n' };
  for (const [id, [row, page]] of Object.entries(FILES)) Object.assign(files, { [`ui/${id}/Row${LANGUAGES[id].ext}`]: row, [`ui/${id}/Items${LANGUAGES[id].ext}`]: page });
  const root = folderWith('all', files);
  const e = openEditor({ folder: root, isTrusted: false });
  e.activate();
  for (const id of Object.keys(FILES)) for (const name of ['Row', 'Items']) e.save(e.open(path.join(root, `ui/${id}/${name}${LANGUAGES[id].ext}`), id));
  t.mock.timers.tick(60000);
  await settle();
  assert.deepEqual(started, []);

  await e.trust();
  t.mock.timers.tick(SETTINGS_WAIT);
  await settle();
  const servers = started.filter((s) => s.args[1].at(-1) === 'lsp');
  assert.equal(servers.length, 22);
  assert.equal(started.length, 22 + 2); // and PHP's check for each of its two files
  for (const s of servers) assert.equal(s.program.received.filter((m) => m.method === 'textDocument/didOpen').length, 2);
  e.extension.deactivate();
});

test('a trusted folder starts its servers and checks at once', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const id of ['lyn', 'lynroc']) {
    started = [];
    const { root, page, command } = app(id);
    const e = openEditor({ folder: root, isTrusted: true });
    e.activate();
    e.open(page, id);
    await settle();
    assert.deepEqual(started.map((s) => [s.how, s.args[0]]), [['spawn', id === 'lyn' ? 'php' : command]]);
    e.extension.deactivate();
  }
});

test('a PHP page without Lyn PHP near it gets errors about its tags', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { existsSync } = fs;
  t.mock.method(fs, 'existsSync', (file) => !String(file).endsWith('Autoloader.php') && existsSync(file));
  started = [];
  const root = folderWith('alone', { 'Items.lyn': FILES.lyn[1].replace('</ul>', '') });
  const e = openEditor({ folder: root, isTrusted: true });
  e.activate();
  const doc = e.open(path.join(root, 'Items.lyn'), 'lyn');
  await settle();
  assert.deepEqual(started, []);
  assert.match(e.diagnostics.get(doc.uri.fsPath)[0].message, /^<ul> is never closed/);
  e.extension.deactivate();
});

test('the settings that name a program or change what runs are taken from a trusted folder only', () => {
  assert.equal(manifest.capabilities.untrustedWorkspaces.supported, 'limited');
  assert.deepEqual(restricted.filter((name) => !properties[name]), [], 'VS Code only protects a setting that is declared');
  // What is left starts nothing and names nothing. A new setting has to go on one of the two lists.
  assert.deepEqual(Object.keys(properties).filter((name) => !restricted.includes(name)),
    ['lyn.autoCloseTags', 'lyn.diagnostics.enable', 'lyn.diagnostics.undefinedVariables']);
  assert.deepEqual([...asked].filter((name) => !properties[name]), [], 'a setting is read that the manifest does not declare');
});

test('the README and the changelog are about this version', () => {
  const readme = fs.readFileSync(path.join(own, 'README.md'), 'utf8');
  assert.deepEqual([...readme.matchAll(/lyn-vscode-([\d.]+)\.vsix/g)].map((m) => m[1]), [manifest.version]);
  assert.equal(/^## (\S+)/m.exec(fs.readFileSync(path.join(own, 'CHANGELOG.md'), 'utf8'))[1], manifest.version);
});

test('after trust, the programs wait for the settings of the folder, and not for long', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const workspace = { onDidGrantWorkspaceTrust: event(), onDidChangeConfiguration: event() };
  let runs = 0;
  const watch = whenTrusted(workspace, () => { runs++; });
  workspace.onDidChangeConfiguration.fire(changed(['lyn.roc.binPath']));
  t.mock.timers.tick(60000);
  assert.equal(runs, 0, 'the folder is not trusted yet');

  workspace.onDidGrantWorkspaceTrust.fire();
  workspace.onDidChangeConfiguration.fire(changed(['php.validate.executablePath']));
  assert.equal(runs, 0);
  workspace.onDidChangeConfiguration.fire(changed(['lyn.roc.binPath']));
  assert.equal(runs, 1);
  workspace.onDidChangeConfiguration.fire(changed(['lyn.roc.binPath']));
  t.mock.timers.tick(60000);
  assert.equal(runs, 1);

  workspace.onDidGrantWorkspaceTrust.fire(); // a folder without settings of its own
  t.mock.timers.tick(SETTINGS_WAIT - 1);
  assert.equal(runs, 1);
  t.mock.timers.tick(1);
  assert.equal(runs, 2);

  workspace.onDidGrantWorkspaceTrust.fire(); // the window closes at that moment
  watch.dispose();
  workspace.onDidChangeConfiguration.fire(changed(['lyn.roc.binPath']));
  workspace.onDidGrantWorkspaceTrust.fire();
  t.mock.timers.tick(60000);
  assert.equal(runs, 2);
});

test('a call that forgets to ask whether the folder is trusted fails', () => {
  let trusted = false;
  const gate = onlyTrusted(() => trusted, { spawn: (a, b) => a + b });
  assert.throws(() => gate.spawn(1, 2), /Restricted Mode \(spawn\)/);
  trusted = true;
  assert.equal(gate.spawn(1, 2), 3);
});

// ---- A newer version is installed. ----

const ID = `${manifest.publisher}.${manifest.name}`;
const [major, minor, patch] = manifest.version.split('.').map(Number);
const next = `${major}.${minor}.${patch + 1}`;
const afterNext = `${major}.${minor}.${patch + 2}`;

/** An entry of extensions.json as VS Code, Cursor, Windsurf and VSCodium write it. */
const entry = (id, version, folder = `${id}-${version}`) => ({
  identifier: { id, uuid: '6c2f1f6e-0000-4000-8000-000000000000' },
  version,
  location: { $mid: 1, fsPath: `/home/ann/.vscode/extensions/${folder}`, path: `/home/ann/.vscode/extensions/${folder}`, scheme: 'file' },
  relativeLocation: folder,
  metadata: { installedTimestamp: 1766000000000, pinned: true, source: 'vsix' },
});
const list = (version, id = ID) => JSON.stringify([entry('ms-python.python', '2026.1.0'), entry(id, version), entry('acme.lyn-vscode', '99.0.0')]);

/** The folder of the running version among the extensions of an editor, and the list next to it. */
function installation(text) {
  const root = folderWith('extensions', { [`${ID}-${manifest.version}/package.json`]: '{}', ...(text === undefined ? {} : { 'extensions.json': text }) });
  return { folder: path.join(root, `${ID}-${manifest.version}`), file: path.join(root, 'extensions.json') };
}

test('versions are compared by number', () => {
  for (const [a, b] of [['0.9.10', '0.9.9'], ['0.10.0', '0.9.99'], ['1.0.0', '0.99.99'], ['1.0.0', '1.0.0-beta.2'], ['0.9.9', '0.9.8']]) {
    assert.equal(newer(a, b), true, `${a} > ${b}`);
    assert.equal(newer(b, a), false, `${b} < ${a}`);
  }
  for (const [a, b] of [['0.9.9', '0.9.9'], ['0.9.9+7', '0.9.9'], ['latest', '0.9.9'], ['0.9', '0.8.0'], [undefined, '0.9.9'], ['1.0.0-b', '1.0.0-a']]) assert.equal(newer(a, b), false, `${a}, ${b}`);
});

test('the installed version is found in the list, and in nothing else', () => {
  assert.equal(installedVersion(list('0.9.10'), ID), '0.9.10');
  assert.equal(installedVersion(list('0.9.10', ID.toUpperCase()), ID), '0.9.10');
  assert.equal(installedVersion(JSON.stringify([entry(ID, '0.9.9'), entry(ID, '0.9.10'), entry(ID, '0.9.8')]), ID), '0.9.10');
  const text = list('0.9.10');
  for (let length = 0; length < text.length; length += 7) assert.equal(installedVersion(text.slice(0, length), ID), null, 'half written');
  for (const other of ['', '[]', '{}', 'null', '7', '"text"', '[null, 1, "a", {}]', '{"recommendations":["lyn-framework.lyn-vscode"]}',
    JSON.stringify([{ identifier: { id: ID } }, { identifier: { id: ID }, version: 'newest' }, { identifier: { id: 7 }, version: '9.9.9' }])]) {
    assert.equal(installedVersion(other, ID), null, other);
  }
});

test('nothing is said without a newer version in the list', async () => {
  for (const [why, text] of [['no list', undefined], ['half written', list(next).slice(0, -40)], ['empty', ''], ['older', list('0.0.1')], ['the same', list(manifest.version)], ['not listed', '[]']]) {
    const watch = watchInstalled({ id: ID, running: manifest.version, folder: installation(text).folder, say: () => assert.fail(why) });
    await watch.look();
    watch.dispose();
  }
  const unreadable = installation();
  fs.mkdirSync(unreadable.file); // a folder of that name can't be read as a file
  const source = installation(list(next));
  const linked = installation(list(next));
  fs.rmSync(linked.folder, { recursive: true });
  fs.symlinkSync(own, linked.folder); // a checkout among the extensions
  for (const [why, options] of [['unreadable', { folder: unreadable.folder }], ['development host', { folder: source.folder, mode: 2 }], ['extension tests', { folder: source.folder, mode: 3 }],
    ['a checkout', { folder: own }], ['a linked checkout', { folder: linked.folder }], ['no such folder', { folder: path.join(temp, 'gone', 'x') }]]) {
    const watch = watchInstalled({ id: ID, running: manifest.version, say: () => assert.fail(why), ...options });
    await watch.look();
    watch.dispose();
  }
});

test('the list is read at most once in half a minute, and a look that came too soon is made up for', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { folder, file } = installation(list(manifest.version));
  const said = [];
  let clock = 1000;
  const reads = countReads(t);
  const watch = watchInstalled({ id: ID, running: manifest.version, folder, say: (version) => said.push(version), now: () => clock });
  const pass = async (ms) => { clock += ms; t.mock.timers.tick(ms); await reads.done(); };

  for (let i = 0; i < 50; i++) watch.look();
  await reads.done();
  assert.equal(reads.count(), 1);
  fs.writeFileSync(file, list(next)); // installed a moment after the look
  await pass(GAP - 1);
  assert.deepEqual([reads.count(), said], [1, []]);
  await pass(1);
  assert.deepEqual([reads.count(), said], [2, [next]]);
  await pass(10 * GAP);
  assert.equal(reads.count(), 2, 'without an event nothing is read');
  for (let i = 0; i < 120; i++) { watch.look(); await pass(5000); } // ten busy minutes
  assert.ok(reads.count() <= 2 + 21, `${reads.count()} reads`);
  assert.deepEqual(said, [next]);
  watch.look();
  watch.look();
  watch.dispose();
  const count = reads.count();
  await pass(10 * GAP);
  assert.equal(reads.count(), count, 'nothing is read after the window closed');
});

/** Counts how often a file is read in the background, and waits until nothing is being read. */
function countReads(t) {
  const pending = [];
  let count = 0;
  for (const name of ['realpath', 'readFile']) {
    const real = fs.promises[name];
    t.mock.method(fs.promises, name, (...args) => {
      const answer = real(...args);
      pending.push(answer.catch(() => {}));
      if (name === 'readFile') count++;
      return answer;
    });
  }
  return {
    count: () => count,
    done: async () => {
      for (let waited = -1; waited !== pending.length;) {
        waited = pending.length;
        await Promise.all(pending);
        await settle();
      }
    },
  };
}

test('the window says once for each version that a newer one is installed, and reloads when asked', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let clock = 0;
  t.mock.method(performance, 'now', () => clock);
  const reads = countReads(t);
  const { folder, file } = installation(list(manifest.version));
  const { root, page, row } = app('lynroc');
  const workspaceState = new Memento();
  const context = { extensionPath: folder, workspaceState };
  let button;
  const e = openEditor({ folder: root, isTrusted: false, context, press: () => button });
  e.activate();
  const focus = async (focused = true) => { clock += GAP; e.vscode.window.onDidChangeWindowState.fire({ focused, active: focused }); await reads.done(); };

  await focus();
  assert.deepEqual(e.messages, []);
  fs.writeFileSync(file, list(next));
  await focus(false);
  assert.deepEqual(e.messages, [], 'a window that loses the focus has nothing to say');
  await focus();
  assert.deepEqual(e.messages, [{
    kind: 'information',
    text: `Version ${next} of the Lyn extension is installed, but this window still runs ${manifest.version}. Reload the window to use it; this restarts all its extensions.`,
    buttons: ['Reload Window'],
  }]);
  assert.deepEqual(e.ran, [], 'closing the message does nothing');
  await focus();
  assert.equal(e.messages.length, 1);

  // Opening a Lyn file looks too. A still newer version is news; going back to the one before isn't.
  fs.writeFileSync(file, list(afterNext));
  clock += GAP;
  button = 'Reload Window';
  e.open(page, 'lynroc');
  await reads.done();
  assert.equal(e.messages.length, 2);
  assert.match(e.messages[1].text, new RegExp(`^Version ${afterNext} `));
  assert.deepEqual(e.ran, ['workbench.action.reloadWindow']);
  fs.writeFileSync(file, list(next));
  await focus();
  assert.equal(e.messages.length, 2);
  e.extension.deactivate();

  // The same window with the same old version, after its extensions restarted: it was said already.
  fs.writeFileSync(file, list(afterNext));
  const again = openEditor({ folder: root, isTrusted: false, context });
  again.activate();
  clock += GAP;
  again.open(row, 'lynroc');
  await reads.done();
  assert.deepEqual(again.messages, []);
  again.extension.deactivate();

  // Another window hasn't said it yet. It looks as soon as a Lyn file is open when the extension starts.
  const other = openEditor({ folder: root, isTrusted: false, context: { extensionPath: folder, workspaceState: new Memento() } });
  other.open(row, 'lynroc');
  other.activate();
  await reads.done();
  assert.equal(other.messages.length, 1);
  other.extension.deactivate();
});

test('what a window said is forgotten once it runs another version', async () => {
  const memory = new Memento();
  await memory.update('newerVersion', { running: '0.9.7', said: next });
  const said = [];
  const watch = watchInstalled({ id: ID, running: manifest.version, folder: installation(list(next)).folder, memory, say: (version) => said.push(version) });
  await watch.look();
  watch.dispose();
  assert.deepEqual(said, [next]);
  assert.deepEqual(memory.get('newerVersion'), { running: manifest.version, said: next });
});

test('each language has two extensions, the same ones everywhere, and no two languages share one', () => {
  const all = [];
  for (const [id, l] of Object.entries(LANGUAGES)) {
    const own = manifest.contributes.languages.find((x) => x.id === id).extensions;
    assert.deepEqual(own, [l.ext, l.ext2], id);
    assert.match(l.ext, /^\.lyn/); assert.match(l.ext2, /^\.l[a-z]+$/); assert.ok(!l.ext2.startsWith('.lyn'), id);
    assert.deepEqual(require('../intel.js').SPECS[id].exts.slice(0, 2), own, id);
    all.push(...own);
  }
  assert.equal(new Set(all).size, 46);
});
