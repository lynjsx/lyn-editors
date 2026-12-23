// Checks what can be checked without opening an editor. Run: node scripts/check.mjs
// It uses the .lyn* files of the Lyn repositories next to this one (or in the folder LYN_DEV names) as examples, and leaves out what isn't installed.
// TREE_SITTER names the tree-sitter command if it isn't on the PATH.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), dev = process.env.LYN_DEV || path.dirname(root);
const read = JSON.parse(fs.readFileSync(path.join(root, 'data/languages.json'), 'utf8')), languages = read.languages;
const run = (cmd, args, cwd = root) => new Promise((done) => execFile(cmd, args, { cwd, maxBuffer: 1e9 }, (error, out, err) => done({ missing: error?.code === 'ENOENT', ok: !error, code: error?.code, text: out + err })));
const skip = new Set(['node_modules', '.git', 'build', '_build', 'target', 'dist', 'vendor', 'deps', '.build']);
function* walk(dir, want) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const at = path.join(dir, e.name);
    if (e.isDirectory()) { if (!skip.has(e.name) && !e.name.startsWith('.')) yield* walk(at, want); } else if (e.isFile() && want(e.name)) yield at;
  }
}
let failed = 0;
const report = (name, problems, note = '') => { if (problems.length) failed++; console.log(`${problems.length ? 'FAIL' : 'ok  '} ${name}${note && `: ${note}`}`); for (const p of problems.slice(0, 8)) console.log(`     ${p.slice(0, 300)}`); };
const left = (name, why) => console.log(`--   ${name}: left out, ${why}`);

const examples = Object.fromEntries(languages.flatMap((l) => { const files = []; return [[l.ext, files], [l.ext2, files]]; }));
for (const e of fs.readdirSync(dev, { withFileTypes: true })) {
  if (e.isDirectory() && (e.name.startsWith('lyn-') || e.name === 'phpeir') && e.name !== path.basename(root)) {
    for (const f of walk(path.join(dev, e.name), (n) => examples[path.extname(n).slice(1)])) examples[path.extname(f).slice(1)].push(f);
  }
}

async function parsers() {
  const ts = process.env.TREE_SITTER || 'tree-sitter', tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lyn-check-'));
  const bad = [], badQueries = []; let files = 0, queries = 0; const todo = [...languages];
  const worker = async () => {
    for (let l; (l = todo.shift());) {
      const found = examples[l.ext], cwd = path.join(root, 'tree-sitter', l.id);
      if (!found.length) { left(`${l.name} examples`, 'there are none'); continue; }
      const list = path.join(tmp, l.id); fs.writeFileSync(list, found.join('\n'));
      const r = await run(ts, ['parse', '-q', '--paths', list], cwd);
      if (r.missing) return 'missing';
      files += found.length;
      const lines = r.text.split('\n').filter((x) => /ERROR|MISSING/.test(x));
      bad.push(...lines); if (!r.ok && !lines.length) bad.push(`${l.id}: ${r.text.slice(-250)}`);
      for (const dir of ['zed/languages', 'helix/runtime/queries']) for (const q of walk(path.join(root, dir, l.id), (n) => n.endsWith('.scm'))) {
        queries++; const o = await run(ts, ['query', '--captures', q, found[0]], cwd); if (!o.ok) badQueries.push(`${path.relative(root, q)}: ${o.text.slice(-200)}`);
      }
    }
  };
  const ended = await Promise.all(Array.from({ length: 4 }, worker));
  if (ended.includes('missing')) return left('tree-sitter', 'the command was not found');
  report('tree-sitter parses real files', bad, `${files} files`); report('Zed and Helix queries', badQueries, `${queries} queries`);
}
async function data() {
  const bad = [], json = [...walk(root, (n) => /\.(json|sublime-\w+)$/.test(n))];
  for (const f of json) try { JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { bad.push(`${path.relative(root, f)}: ${e.message}`); }
  report('JSON', bad, `${json.length} files`);
  const xml = [...walk(root, (n) => /\.(xml|tmLanguage|tmPreferences|tmSnippet|plist)$/.test(n))], r = await run('xmllint', ['--noout', '--nonet', ...xml]);
  if (r.missing) left('XML', 'xmllint was not found'); else report('XML', r.ok ? [] : r.text.split('\n'), `${xml.length} files`);
}
async function emacs() {
  const r = await run('emacs', ['-Q', '--batch', '-L', 'emacs', '-l', 'emacs/test/indent.el']);
  if (r.missing) left('Emacs', 'it was not found'); else report('Emacs indentation', r.ok ? [] : r.text.split('\n'));
}
await Promise.all([parsers(), data(), emacs()]);
process.exit(failed ? 1 : 0);
