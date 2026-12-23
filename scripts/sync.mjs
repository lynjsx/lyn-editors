// node scripts/sync.mjs [vscode]: takes the grammars, snippets, icons and words from the VS Code extension,
// which is where they are kept. Writes data/languages.json, data/syntaxes, data/snippets and data/icons.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const from = path.resolve(process.argv[2] || path.join(root, 'vscode'));
const { LANGUAGES } = createRequire(import.meta.url)(path.join(from, 'multilang.js'));
const hosts = JSON.parse(fs.readFileSync(path.join(root, 'data/hosts.json')));
const version = JSON.parse(fs.readFileSync(path.join(from, 'package.json'))).version;

const groups = [
  ['builtin', /^support\.function\.builtin/],
  ['type', /^(support\.type|storage\.type(?!\.(function|class)))/],
  ['constant', /^constant\.language/],
  ['keyword', /^(keyword\.(control|other)|storage\.)/],
];

// The words in the alternatives of a rule: \b(?:if|else)\b gives if and else
function words(pattern) {
  const out = [];
  for (const m of pattern.matchAll(/\((?:\?:)?((?:[A-Za-z_][\w?!-]*)(?:\|[A-Za-z_][\w?!\\-]*)+)\)/g)) {
    for (const w of m[1].split('|')) if (/^[A-Za-z_][\w-]*$/.test(w)) out.push(w);
  }
  return out;
}

function collect(grammar) {
  const found = { keyword: new Set(), type: new Set(), constant: new Set(), builtin: new Set() };
  const walk = (rule) => {
    if (!rule || typeof rule !== 'object') return;
    if (Array.isArray(rule)) return rule.forEach(walk);
    if (typeof rule.match === 'string') {
      const names = [rule.name, ...Object.values(rule.captures || {}).map((c) => c.name)].filter(Boolean);
      for (const [group, re] of groups) {
        if (!names.some((n) => re.test(n))) continue;
        words(rule.match).forEach((w) => found[group].add(w));
        break;
      }
    }
    for (const [key, value] of Object.entries(rule)) if (key !== 'captures') walk(value);
  };
  walk(grammar.repository);
  for (const w of found.constant) { found.keyword.delete(w); found.type.delete(w); }
  for (const w of found.type) found.keyword.delete(w);
  for (const g of ['keyword', 'type', 'constant']) for (const w of found[g]) found.builtin.delete(w);
  return Object.fromEntries(Object.entries(found).map(([k, v]) => [k, [...v].sort()]));
}

for (const dir of ['syntaxes', 'snippets', 'icons']) fs.mkdirSync(path.join(root, 'data', dir), { recursive: true });
const languages = Object.values(LANGUAGES).map((spec) => {
  const { id } = spec;
  if (!hosts[id]) throw new Error(`data/hosts.json doesn't know ${id}`);
  const grammar = JSON.parse(fs.readFileSync(path.join(from, `syntaxes/${id}.tmLanguage.json`)));
  fs.writeFileSync(path.join(root, `data/syntaxes/${id}.tmLanguage.json`), JSON.stringify(grammar, null, 2) + '\n');
  fs.copyFileSync(path.join(from, `snippets/${id}.json`), path.join(root, `data/snippets/${id}.json`));
  for (const mode of ['light', 'dark']) fs.copyFileSync(path.join(from, `icons/${id}-${mode}.svg`), path.join(root, `data/icons/${id}-${mode}.svg`));
  const name = spec.name.replace('Rails', 'Ruby');
  return {
    id, name, ext: spec.ext.slice(1), ext2: spec.ext2.slice(1), scope: grammar.scopeName, host: spec.previewLang, cli: spec.cliName,
    projectBins: id === 'lyn' ? ['vendor/bin/lyn', 'bin/lyn'] : spec.localBins.map((p) => p.join('/')).concat(id === 'lynpy' ? ['.venv/bin/lynpy', 'venv/bin/lynpy'] : []),
    ...hosts[id], words: collect(grammar),
  };
});
fs.writeFileSync(path.join(root, 'data/languages.json'), JSON.stringify({ from: `vscode ${version}`, languages }, null, 2) + '\n');
console.log(`${languages.length} languages from vscode ${version}`);
for (const l of languages) console.log(l.id.padEnd(7), Object.entries(l.words).map(([k, v]) => `${k} ${v.length}`).join(', '));
