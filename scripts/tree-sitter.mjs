// node scripts/tree-sitter.mjs [id ...]: writes and generates the parsers in tree-sitter/<id>. TREE_SITTER names the tree-sitter command.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { languages } = JSON.parse(fs.readFileSync(path.join(root, 'data/languages.json')));
const cli = process.env.TREE_SITTER || 'tree-sitter', run = promisify(execFile);
const pick = process.argv.slice(2);
const todo = languages.filter((l) => !pick.length || pick.includes(l.id));
const heredoc = { lyn: 'HEREDOC_PHP', lynr: 'HEREDOC_RUBY', lynp: 'HEREDOC_RUBY' };

async function make(l) {
  const dir = path.join(root, 'tree-sitter', l.id);
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  const { words, projectBins, markers, scope, name, cli: _, ext, ext2, ...syntax } = l;
  fs.writeFileSync(path.join(dir, 'grammar.js'), `// Made by scripts/tree-sitter.mjs\nmodule.exports = require('../common/grammar.js')(${JSON.stringify(syntax)});\n`);
  fs.writeFileSync(path.join(dir, 'src/scanner.c'), `// Made by scripts/tree-sitter.mjs\n#define LYN(name) tree_sitter_${l.id}_external_scanner_##name\n${heredoc[l.id] ? `#define HEREDOC ${heredoc[l.id]}\n` : ''}${fs.readFileSync(path.join(root, 'tree-sitter/common/scanner.h'), 'utf8')}`);
  fs.writeFileSync(path.join(dir, 'tree-sitter.json'), JSON.stringify({
    grammars: [{ name: l.id, scope: l.scope, path: '.', 'file-types': [l.ext, l.ext2], highlights: 'queries/highlights.scm' }],
    metadata: { version: '0.1.0', license: 'MIT', description: `${l.name} grammar`, links: { repository: 'https://github.com/lynjsx/lyn-editors' } }, bindings: {},
  }, null, 2) + '\n');
  await run(cli, ['generate', '--abi', '14'], { cwd: dir, maxBuffer: 1e8 });
  console.log(l.id, Math.round(fs.statSync(path.join(dir, 'src/parser.c')).size / 1024) + ' KB');
}
let bad = 0;
await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, async () => {
  for (let l; (l = todo.shift());) await make(l).catch((e) => { bad++; console.error(l.id, e.stderr || e.message); });
}));
process.exit(bad ? 1 : 0);
