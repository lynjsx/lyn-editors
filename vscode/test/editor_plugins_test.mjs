import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const extDir = path.resolve(__dirname, '..');
// Where the checkouts of the 22 languages are: next to lyn-editors, or the folder LYN_DEV names.
const devRoot = process.env.LYN_DEV || path.resolve(extDir, '..', '..');

const multilang = require(path.join(extDir, 'multilang.js'));
const intel = require(path.join(extDir, 'intel.js'));

const EXPECTED_LANGS = [
  'lyn', 'lyng', 'lynr', 'lynp', 'lynpy', 'lynj', 'lyncs', 'lynl', 'lynz',
  'lynrs', 'lynd', 'lynx', 'lyne', 'lyno', 'lyncb', 'lyns', 'lynt', 'lyngl', 'lync', 'lyncpp', 'lynpa', 'lynroc',
];
const EXPECTED_EXTS = EXPECTED_LANGS.map((l) => `.${l}`);

let passed = 0;
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    console.error(`  FAIL  ${name}\n        ${err.stack || err.message}`);
    process.exitCode = 1;
  }
}

console.log('=== Lyn Unified 22-Language VS Code Extension Verification ===');

// 1. package.json manifest & all referenced files
await test('package.json v0.9.9 registers all 22 Lyn languages + host tcl, grammars, snippets, icons, breakpoints, menus, settings', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(extDir, 'package.json'), 'utf8'));
  assert.equal(pkg.version, '0.9.9');

  const lynLangs = pkg.contributes.languages.filter((l) => EXPECTED_LANGS.includes(l.id));
  assert.deepEqual(lynLangs.map((l) => l.id), EXPECTED_LANGS);
  assert.deepEqual(lynLangs.flatMap((l) => l.extensions), EXPECTED_EXTS);

  const tclLang = pkg.contributes.languages.find((l) => l.id === 'tcl');
  assert.ok(tclLang && tclLang.extensions.includes('.tcl'), 'Missing host tcl language registration');

  for (const lang of pkg.contributes.languages) {
    assert.ok(fs.existsSync(path.join(extDir, lang.configuration)), `Missing config: ${lang.configuration}`);
    JSON.parse(fs.readFileSync(path.join(extDir, lang.configuration), 'utf8'));
    assert.ok(fs.existsSync(path.join(extDir, lang.icon.light)), `Missing light icon: ${lang.icon.light}`);
    assert.ok(fs.existsSync(path.join(extDir, lang.icon.dark)), `Missing dark icon: ${lang.icon.dark}`);
    const svgL = fs.readFileSync(path.join(extDir, lang.icon.light), 'utf8');
    const svgD = fs.readFileSync(path.join(extDir, lang.icon.dark), 'utf8');
    assert.match(svgL, /<svg\b/);
    assert.match(svgD, /<svg\b/);
    if (EXPECTED_LANGS.includes(lang.id)) {
      assert.ok(pkg.activationEvents.includes(`onLanguage:${lang.id}`), `Missing activationEvent for ${lang.id}`);
    }
  }

  const lynGrammarLangs = pkg.contributes.grammars.filter((g) => EXPECTED_LANGS.includes(g.language)).map((g) => g.language);
  assert.deepEqual(lynGrammarLangs, EXPECTED_LANGS);
  assert.ok(pkg.contributes.grammars.some((g) => g.language === 'tcl' && g.scopeName === 'source.tcl'), 'Missing tcl grammar');
  for (const g of pkg.contributes.grammars) {
    const gp = path.join(extDir, g.path);
    assert.ok(fs.existsSync(gp), `Missing grammar: ${g.path}`);
    const parsed = JSON.parse(fs.readFileSync(gp, 'utf8'));
    assert.equal(parsed.scopeName, g.scopeName);
    assert.ok(parsed.repository && Object.keys(parsed.repository).length > 5);
  }

  const snippetLangs = pkg.contributes.snippets.map((s) => s.language);
  assert.deepEqual(snippetLangs, EXPECTED_LANGS);
  for (const s of pkg.contributes.snippets) {
    const sp = path.join(extDir, s.path);
    assert.ok(fs.existsSync(sp), `Missing snippets: ${s.path}`);
    const parsed = JSON.parse(fs.readFileSync(sp, 'utf8'));
    assert.ok(Object.keys(parsed).length >= 7, `Too few snippets in ${s.path}`);
  }

  const bpLangs = pkg.contributes.breakpoints.map((b) => b.language);
  assert.deepEqual(bpLangs, EXPECTED_LANGS);

  // Verify editor/title & commandPalette `when` regexes match all 18 languages and reject unrelated IDs
  for (const menu of [...pkg.contributes.menus['editor/title'], ...pkg.contributes.menus.commandPalette]) {
    const m = /editorLangId =~ \/([^/]+)\//.exec(menu.when);
    if (!m) continue;
    const re = new RegExp(m[1]);
    for (const id of EXPECTED_LANGS) assert.ok(re.test(id), `Menu when regex failed to match ${id}: ${menu.when}`);
    assert.equal(re.test('javascript'), false);
    assert.equal(re.test('lynfake'), false);
  }

  // Verify settings exist for all 17 non-PHP languages + PHP/LSP/autoClose
  const props = pkg.contributes.configuration.properties;
  for (const key of [
    'lyn.phpPath', 'lyn.lsp.enable', 'lyn.autoCloseTags',
    'lyn.go.binPath', 'lyn.rails.binPath', 'lyn.perl.binPath', 'lyn.python.binPath',
    'lyn.java.binPath', 'lyn.cs.binPath', 'lyn.lua.binPath', 'lyn.zig.binPath',
    'lyn.rust.binPath', 'lyn.dart.binPath', 'lyn.elixir.binPath', 'lyn.erlang.binPath',
    'lyn.ocaml.binPath', 'lyn.cobol.binPath', 'lyn.swift.binPath', 'lyn.tcl.binPath',
    'lyn.gleam.binPath', 'lyn.c.binPath', 'lyn.cpp.binPath', 'lyn.pascal.binPath', 'lyn.roc.binPath',
  ]) {
    assert.ok(props[key], `Missing config property: ${key}`);
  }
});

// 2. Validate every repository include & key directive/RBAC rules across all 22 Lyn grammars + host tcl grammar
await test('all 22 Lyn grammars + tcl grammar have valid repository includes and key directive/RBAC rules', () => {
  for (const langId of EXPECTED_LANGS) {
    const gp = path.join(extDir, 'syntaxes', `${langId}.tmLanguage.json`);
    const g = JSON.parse(fs.readFileSync(gp, 'utf8'));
    const repoKeys = new Set(Object.keys(g.repository));
    const text = JSON.stringify(g);

    for (const m of text.matchAll(/"include"\s*:\s*"#([^"]+)"/g)) {
      assert.ok(repoKeys.has(m[1]), `${langId}: broken #include #${m[1]}`);
    }
    assert.ok(text.includes('attribute-name.permission.'), `${langId}: missing permission attribute scope`);
    assert.ok(text.includes('attribute-name.event.'), `${langId}: missing event attribute scope`);
    assert.ok(text.includes('isAllowed'), `${langId}: missing isAllowed builtin highlight`);
  }
  const tclG = JSON.parse(fs.readFileSync(path.join(extDir, 'syntaxes', 'tcl.tmLanguage.json'), 'utf8'));
  const tclKeys = new Set(Object.keys(tclG.repository));
  for (const m of JSON.stringify(tclG).matchAll(/"include"\s*:\s*"#([^"]+)"/g)) {
    assert.ok(tclKeys.has(m[1]), `tcl: broken #include #${m[1]}`);
  }
});

// 3. Validate multilang.js & intel.js registries stay in lockstep for all 22 languages
await test('multilang.js and intel.js register all 22 languages identically', () => {
  assert.deepEqual(multilang.ALL_LANGUAGE_IDS, EXPECTED_LANGS);
  assert.deepEqual(Object.keys(intel.SPECS), EXPECTED_LANGS);
});

// 4. Validate CLI auto-discovery, fallback symbol extraction, and zero false-positive tag errors across all 22 repos
const sampleFiles = {
  lyn:   path.join(devRoot, 'phpeir', 'examples', 'kanban', 'ui', 'pages', 'index.lyn'),
  lyng:  path.join(devRoot, 'lyn-go', 'examples', 'roster', 'ui', 'pages', 'index.lyng'),
  lynr:  path.join(devRoot, 'lyn-rails', 'examples', 'taskboard', 'ui', 'pages', 'index.lynr'),
  lynp:  path.join(devRoot, 'lyn-perl', 'examples', 'taskboard', 'ui', 'pages', 'index.lynp'),
  lynpy: path.join(devRoot, 'lyn-python', 'examples', 'taskboard', 'ui', 'pages', 'index.lynpy'),
  lynj:  path.join(devRoot, 'lyn-java', 'examples', 'taskboard', 'ui', 'pages', 'index.lynj'),
  lyncs: path.join(devRoot, 'lyn-cs', 'examples', 'taskboard', 'ui', 'pages', 'index.lyncs'),
  lynl:  path.join(devRoot, 'lyn-lua', 'examples', 'kanban', 'ui', 'pages', 'index.lynl'),
  lynz:  path.join(devRoot, 'lyn-zig', 'examples', 'kanban', 'ui', 'pages', 'index.lynz'),
  lynrs: path.join(devRoot, 'lyn-rust', 'examples', 'coop', 'ui', 'pages', 'appliances.lynrs'),
  lynd:  path.join(devRoot, 'lyn-dart', 'examples', 'coop', 'ui', 'Pages', 'Appliances.lynd'),
  lynx:  path.join(devRoot, 'lyn-elixir', 'examples', 'board', 'ui', 'pages', 'index.lynx'),
  lyne:  path.join(devRoot, 'lyn-erlang', 'examples', 'board', 'ui', 'pages', 'index.lyne'),
  lyno:  path.join(devRoot, 'lyn-ocaml', 'examples', 'coop', 'ui', 'pages', 'appliances.lyno'),
  lyncb: path.join(devRoot, 'lyn-cobol', 'examples', 'coop', 'src', 'pages', 'Appliances.lyncb'),
  lyns:  path.join(devRoot, 'lyn-swift', 'examples', 'coop', 'ui', 'pages', 'login.lyns'),
  lynt:  path.join(devRoot, 'lyn-tcl', 'examples', 'coop', 'ui', 'pages', 'appliances.lynt'),
  lyngl: path.join(devRoot, 'lyn-gleam', 'examples', 'coop', 'ui', 'pages', 'appliances.lyngl'),
  lync:   path.join(devRoot, 'lyn-c', 'examples', 'coop', 'ui', 'pages', 'appliances.lync'),
  lyncpp: path.join(devRoot, 'lyn-cpp', 'examples', 'coop', 'ui', 'pages', 'Appliances.lyncpp'),
  lynpa:  path.join(devRoot, 'lyn-pascal', 'examples', 'board', 'ui', 'Pages', 'Index.lynpa'),
  lynroc: path.join(devRoot, 'lyn-roc', 'examples', 'board', 'ui', 'Pages', 'Index.lynroc'),
};

await test('resolveLanguageCli auto-discovers CLI binaries & extracts symbols across all 22 Lyn repos', () => {
  for (const [langId, fp] of Object.entries(sampleFiles)) {
    assert.ok(fs.existsSync(fp), `Sample file missing: ${fp}`);
    const cli = multilang.resolveLanguageCli(langId, fp, [devRoot], {});
    assert.ok(cli, `No CLI resolved for ${langId}`);
    assert.equal(cli.foundOnDisk, true, `CLI not found on disk for ${langId}: ${JSON.stringify(cli)}`);
    assert.ok(fs.existsSync(path.join(cli.cwd, 'lyn.json')), `Project root lyn.json not resolved for ${langId}: ${cli.cwd}`);

    const text = fs.readFileSync(fp, 'utf8');
    if (langId !== 'lyn') {
      const syms = multilang.extractSymbolsFallback(langId, text);
      assert.ok(syms.some((s) => s.isComponent), `Fallback symbol extractor found no component in ${fp}`);
    }
    const problems = intel.tagProblems(langId, text);
    assert.deepEqual(problems, [], `False-positive tagProblems on real sample ${fp}: ${JSON.stringify(problems)}`);
  }
});

// 5. Live LSP 3.17 stdio handshake test via LspBridge across all 17 stdio LSP servers (and graceful fallback for lyngl)
for (const [langId, fp] of Object.entries(sampleFiles)) {
  if (langId === 'lyngl') {
    await test('LspBridge handles one-shot lyngl lsp gracefully without hanging or throwing', async () => {
      const cli = multilang.resolveLanguageCli(langId, fp, [devRoot], {});
      const bridge = new multilang.LspBridge(cli, `file://${cli.cwd}`);
      try {
        const ok = await bridge.start();
        assert.equal(typeof ok, 'boolean');
      } finally {
        bridge.stop();
      }
    });
    continue;
  }

  await test(`LspBridge live stdio handshake + didOpen for ${langId}`, async () => {
    const cli = multilang.resolveLanguageCli(langId, fp, [devRoot], {});
    const bridge = new multilang.LspBridge(cli, `file://${cli.cwd}`);
    try {
      const ok = await bridge.start();
      assert.equal(ok, true, `LspBridge failed to initialize for ${langId}`);

      const uri = `file://${fp}`;
      const text = fs.readFileSync(fp, 'utf8');
      bridge.notify('textDocument/didOpen', {
        textDocument: { uri, languageId: langId, version: 1, text },
      });

      if (bridge.supports('textDocument/documentSymbol')) {
        const syms = await bridge.request('textDocument/documentSymbol', { textDocument: { uri } });
        assert.ok(syms === null || Array.isArray(syms), `${langId}: documentSymbol invalid response`);
      }
      if (bridge.supports('textDocument/completion')) {
        const comp = await bridge.request('textDocument/completion', {
          textDocument: { uri },
          position: { line: 0, character: 0 },
        });
        assert.ok(comp !== undefined, `${langId}: completion failed`);
      }
    } finally {
      bridge.stop();
    }
  });
}

// 6. Syntax-check extension.js via mock vscode activation covering all 22 languages
await test('extension.js activates cleanly for all 22 languages with mock vscode API', () => {
  const Module = require('node:module');
  const registeredCmds = [];
  const registeredProviders = [];
  const fakeVscode = {
    languages: {
      createDiagnosticCollection: () => ({ set() {}, delete() {}, dispose() {} }),
      registerDefinitionProvider: (sel) => { registeredProviders.push(['def', sel]); return { dispose() {} }; },
      registerHoverProvider: (sel) => { registeredProviders.push(['hover', sel]); return { dispose() {} }; },
      registerCodeActionsProvider: (sel) => { registeredProviders.push(['codeAction', sel]); return { dispose() {} }; },
      registerDocumentSymbolProvider: (sel) => { registeredProviders.push(['symbol', sel]); return { dispose() {} }; },
      registerCompletionItemProvider: (sel) => { registeredProviders.push(['completion', sel]); return { dispose() {} }; },
    },
    window: {
      createOutputChannel: () => ({ append() {}, appendLine() {}, clear() {}, show() {}, dispose() {} }),
      terminals: [],
      showInformationMessage: async () => undefined,
      showWarningMessage: async () => undefined,
      showErrorMessage: async () => undefined,
      onDidChangeWindowState: () => ({ dispose() {} }),
    },
    workspace: {
      isTrusted: true,
      onDidGrantWorkspaceTrust: () => ({ dispose() {} }),
      textDocuments: [],
      workspaceFolders: [],
      getConfiguration: () => ({ get: (_k, d) => d }),
      onDidOpenTextDocument: () => ({ dispose() {} }),
      onDidSaveTextDocument: () => ({ dispose() {} }),
      onDidChangeTextDocument: () => ({ dispose() {} }),
      onDidCloseTextDocument: () => ({ dispose() {} }),
    },
    commands: {
      registerCommand: (id) => { registeredCmds.push(id); return { dispose() {} }; },
    },
    CodeActionKind: { QuickFix: 'quickfix' },
  };
  const origLoad = Module._load;
  Module._load = function (req, parent, isMain) {
    if (req === 'vscode') return fakeVscode;
    return origLoad.apply(this, arguments);
  };
  try {
    const ext = require(path.join(extDir, 'extension.js'));
    const ctx = { subscriptions: [] };
    ext.activate(ctx);
    for (const cmd of ['lyn.compilePreview', 'lyn.build', 'lyn.serve', 'lyn.check', 'lyn.list', 'lyn.openStudio', 'lyn.openAdmin', 'lyn.restartLsp']) {
      assert.ok(registeredCmds.includes(cmd), `Missing command: ${cmd}`);
    }
    const multiDef = registeredProviders.find(([kind, sel]) => kind === 'def' && Array.isArray(sel));
    assert.ok(multiDef, 'Missing multi-language definition provider');
    const multiLangs = multiDef[1].map((s) => s.language);
    assert.deepEqual(multiLangs, multilang.NON_PHP_LANGUAGE_IDS);
    assert.equal(multiLangs.length, 21);
    ext.deactivate();
  } finally {
    Module._load = origLoad;
  }
});

console.log(`\nTotal passed: ${passed}`);
