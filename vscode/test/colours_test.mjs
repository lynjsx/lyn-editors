// Colours the way VS Code does it: its TextMate engine with the grammars of this extension. An operator, a list of types or a text block
// must not be taken for markup: every colour after it would be wrong, to the end of the file.
// The engine isn't part of the extension. LYN_TM names a folder with node_modules/vscode-textmate and node_modules/vscode-oniguruma:
//   npm install --no-save --prefix /some/folder vscode-textmate@9.4.1 vscode-oniguruma@2.0.1
// With LYN_DEV, the folder with the checkouts of the languages, every page file there is compared with what intel.js sees in it.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ext = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { SPECS, scan } = require(path.join(ext, 'intel.js'));
const { grammars } = JSON.parse(fs.readFileSync(path.join(ext, 'package.json'), 'utf8')).contributes;
if (!process.env.LYN_TM) {
  console.log('Colours not tested: LYN_TM names no folder with the engine (see the top of this file).');
  process.exit(process.env.CI ? 1 : 0);
}
const engine = createRequire(path.join(path.resolve(process.env.LYN_TM), 'node_modules', 'x.js'));
const tm = engine('vscode-textmate');
const onig = engine('vscode-oniguruma');
await onig.loadWASM(fs.readFileSync(path.join(path.dirname(engine.resolve('vscode-oniguruma')), 'onig.wasm')).buffer);
const files = Object.fromEntries(grammars.map((g) => [g.scopeName, path.join(ext, g.path)]));
const registry = new tm.Registry({
  onigLib: Promise.resolve({ createOnigScanner: (p) => new onig.OnigScanner(p), createOnigString: (s) => new onig.OnigString(s) }),
  loadGrammar: async (scope) => (files[scope] ? tm.parseRawGrammar(fs.readFileSync(files[scope], 'utf8'), files[scope]) : null),
});
const grammarOf = (id) => registry.loadGrammar(grammars.find((g) => g.language === id).scopeName);

/** The lines of a text as lists of [words, scopes]. The scope of the whole file is left out. */
function colour(grammar, text) {
  let state = tm.INITIAL;
  return text.split('\n').map((line) => {
    const r = grammar.tokenizeLine(line, state);
    state = r.ruleStack;
    return r.tokens.map((t) => [line.slice(t.startIndex, t.endIndex), t.scopes.slice(1).join(' ')]);
  });
}
/** Where tags start for the colours, as offsets; and what is still open after the last line. */
function tagStarts(grammar, text) {
  const lines = colour(grammar, text + '\n·'), starts = new Set();
  let at = 0;
  const open = lines.pop().map((t) => t[1]).join(' ');
  for (const line of lines) {
    for (const [words, scopes] of line) {
      if (/punctuation\.definition\.tag\.begin\S*$/.test(scopes) && words[0] === '<' && words[1] !== '/') starts.add(at);
      at += words.length;
    }
    at++;
  }
  return { starts, open };
}

let passed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log(`  PASS  ${name}`); } catch (err) { console.error(`  FAIL  ${name}\n        ${err.stack || err.message}`); process.exitCode = 1; }
}

// Code in which nothing is a tag. Nothing may stay open after it.
const CODE = {
  lyn: ["if ($a <> $b) {\n    $c = 1;\n}", "$t = <<<HTML\n<p>it's</p>\nHTML;", "Page::head(<<<'HEAD'\n<meta name=\"a\" content=\"it's\">\nHEAD);", "$x = [<<<A\n  one\n  A, 'b'];", '$n = $a <=> $b;', '$n = $a\n    <> $b;'],
  lyng: ['x := a << 2', 'ch <- 1', 'v := <-ch', 'if a < b && b > c {\n}'],
  lynr: ['class Page < Base', 'list << item', "text = <<~HTML\n  one\nHTML", 'a <=> b'],
  lynp: ['while (my $line = <STDIN>) { }', 'my $x = <>;', 'my @all = (<>);', 'my $n = $a <=> $b;'],
  lynpy: ['if a < b and b > c:', 'x = a << 2'],
  lynj: ['List<String> a = new ArrayList<>();', 'Map<String, List<Integer>> m = new HashMap<>(old);', 'return new TreeMap<>(mapOf("b", 1));', 'var a = Collections.<String>emptyList();', 'public static <T> List<T> of(T x) {\n}', 'public <T extends Comparable<T>> T max(List<T> all) {\n}', 'if (a < b && b > c) {\n}'],
  lyncs: ['var a = new Dictionary<string, List<int>>();', 'T Get<T>(string key) where T : class {\n}', 'if (a < b && b > c) {\n}'],
  lynl: ['if a < b then end', "local t = [[\n<p>it's</p>\n]]"],
  lynz: ['const a = x << 2;', 'if (a < b) {}'],
  lynrs: ['let a = Vec::<String>::new();', 'let n = "1".parse::<i32>();', 'let s = <String as From<&str>>::from("x");', 'let d = <T>::default();', 'impl<T> Page<T> where T: Fn(u8) -> u8 {\n}', 'let a = x << 2;'],
  lynd: ["final a = <String>['x'];", 'final b = <int>{};', 'final c = <int>{1, 2};', "final d = <String, List<int>>{'a': []};", 'var e = state(<dynamic>[]);', 'final f = <Map<String, dynamic>>[];', 'final g = <Row>[];', 'final h = <Row>{};', 'final i = <void Function()>[];',
    'final j = <int?>[];', "String k(m) => '\"${m['name'].replaceAll('\"', '\"\"')}\"';", "final l = 'Hello ${m['name']} and ${n[\"b\"]}';"],
  lynx: ['a = "x" <> b', 'a = "x" <>\n  "y" <> to_string(z)', 'a =\n  "x"\n  <> y', 'def f("p:" <> rest), do: rest', "c = [?\", ?', ?{, ?<]", 'a = <<>>', 'a = <<1, 2>>', 'x = if a, do: "b" <> c, else: d'],
  lyne: ['A = <<>>,', 'B = state(<<>>),', 'C = <<"alert-", Tone/binary>>,', 'D = maps:get(<<"a">>, M, <<>>),', 'E = <<X:8, Rest/binary>>,', 'F = [$", $\', $<, $%, ${],', 'G = $\\",', 'H = <<"\n  body { color: red }\n">>,', 'I = X =< Y,'],
  lyno: ['if a <> b then c', 'if who <> me then begin ignore () end', 'let l = List.filter (( <> ) "") names in', "let l = List.filter ((<>) \"\") names in", 'let x = if !answer <> "" then 1 else 2 in', "let s = \"role <> 'pending'\" in", 'let y = f x\n  <> z in'],
  lyncb: ['IF WS-A <> WS-B', 'IF WS-A < WS-B', 'IF A <> SPACES THEN DISPLAY "x"'],
  lyns: ['let a: [String: [Int]] = [:]', 'let b = Array<String>()', 'let c = "\\(m["a"] ?? "")"', 'if a < b && b > c {\n}', 'let d = a << 2'],
  lynt: ['set a [db {SELECT id FROM t WHERE a = ? AND id <> ? ORDER BY id} $b $c]', 'if {$a < $b} { }', 'set c [expr {$a << 2}]'],
  lyngl: ['let a = "x" <> b', 'let a =\n    "x"\n    <> b', 'let c = a |> f <> "y"'],
  lync: ['if (a < b && b > c) {\n}', 'int x = a << 2;', '#include <stdio.h>'],
  lyncpp: ['template <typename T> T one(T x) {\n}', 'template <class T, int N> struct A {\n};', 'std::vector<std::string> a;', 'auto c = std::less<>{};', 'template <> struct B<int> {\n};', 'std::cout << a << "b";', 'auto n = static_cast<int>(x);'],
  lynpa: ["if trimStr(draft) <> '' then begin\nend;", 'openIds := filter(openIds, oid => oid <> t);', "while (a <> b) and (c <> 'x') do Inc(I);", "if A\n  <> B then Exit;", 'if a < b then c := a;', "Ok := (Name <> '');"],
  lynroc: ['x = if a < b then 1 else 2', 'n = Num.shiftLeftBy(a, 2)'],
  lynmojo: ['if a < b and b > c:\n    pass', 'var x = a << 2', 'x <<= 1', 'def one[T: Copyable](x: T) -> T:\n    return x', 'var s = t"{a} < {b}"', "var q = \"it's <b>\"", 'if n <limit:\n    pass'],
};
// A component's markup in every language's form of returning it
const BLOCK = { lynr: 'end', lynx: 'end', lynl: 'end' };
const PAGE = {
  lyn: (m) => `function P(): mixed {\n    return (\n        ${m}\n    );\n}`, lyng: (m) => `func P() any {\n\treturn (\n\t\t${m}\n\t)\n}`, lynr: (m) => `def p\n  ${m}\nend`, lynp: (m) => `sub P {\n    return (\n        ${m}\n    );\n}`,
  lynpy: (m) => `def P():\n    return (\n        ${m}\n    )`, lynl: (m) => `local function P()\n  return (\n    ${m}\n  )\nend`, lynx: (m) => `defcomponent p(assigns) do\n  ${m}\nend`, lyne: (m) => `p(Props) ->\n    ${m}.`,
  lyno: (m) => `let p () =\n  ${m}`, lyngl: (m) => `pub fn p() {\n  ${m}\n}`, lynpa: (m) => `function P: TNode;\nbegin\n  Result := (\n    ${m}\n  );\nend;`, lynroc: (m) => `p = |model|\n    ${m}`, lynmojo: (m) => `def p() -> String:\n    return (\n        ${m}\n    )`,
};
const page = (id, m) => (PAGE[id] || ((x) => `P() {\n    return (\n        ${x}\n    );\n}`))(m);
// Markup, and how many tags start in it
const MARKUP = [
  ['<label>Date<input type="date" /></label>', 2], ['<p>Hello<b>you</b>, (x)<i>and</i> [y]<br /> 5<sup>2</sup></p>', 5], ['<div>a<div>b</div>c</div>', 2],
  ['<><p>one</p>two<b>three</b></>', 3], ['<ul>\n<><li>one</li></>\n</ul>', 3], ['<div>\n    <>\n        text\n    </>\n</div>', 2],
];

console.log('=== Colours ===');
const ids = Object.keys(SPECS);
await test('every language has code to try', () => assert.deepEqual(ids.filter((id) => !CODE[id]), []));
for (const id of ids) {
  const grammar = await grammarOf(id);
  await test(`${id}: operators, types and text blocks are no markup`, () => {
    for (const code of CODE[id] || []) {
      const { starts, open } = tagStarts(grammar, code);
      assert.equal([...starts].map((at) => code.slice(at, at + 20)).join(' | '), '', `a tag in:\n${code}`);
      assert.equal(open, '', `still open after:\n${code}`);
    }
  });
  await test(`${id}: a tag right after words, and fragments`, () => {
    for (const [m, count] of MARKUP) {
      const { starts, open } = tagStarts(grammar, page(id, m));
      assert.equal(starts.size, count, page(id, m));
      assert.equal(open, '', `still open after:\n${page(id, m)}`);
    }
  });
}

if (process.env.LYN_DEV) {
  const SKIP = new Set(['node_modules', 'vendor', 'target', 'build', 'dist', '_build', 'zig-out', 'zig-cache', 'deps', 'obj', 'bin', 'data', 'feedback']);
  const byExt = Object.fromEntries(ids.map((id) => [SPECS[id].exts[0], id]));
  const pages = [];
  const walk = (dir, depth) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.') || SKIP.has(e.name)) continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { if (depth < 10) walk(p, depth + 1); } else if (byExt[path.extname(e.name)] && fs.statSync(p).size < 4e5) pages.push(p);
    }
  };
  for (const repo of fs.readdirSync(process.env.LYN_DEV)) if (/^(?:lyn-(?!editors|vscode)[a-z-]+|phpeir)$/.test(repo) && fs.statSync(path.join(process.env.LYN_DEV, repo)).isDirectory()) walk(path.join(process.env.LYN_DEV, repo), 0);
  await test(`${pages.length} page files: the colours see the tags that the scanner sees, and nothing stays open`, async () => {
    const wrong = [];
    for (const file of pages) {
      const id = byExt[path.extname(file)], text = fs.readFileSync(file, 'utf8'), { starts, open } = tagStarts(await grammarOf(id), text);
      const known = new Set(scan(id, text).tags.map((t) => t.start)), line = (at) => text.slice(0, at).split('\n').length;
      const odd = [...starts].filter((at) => !known.has(at)).concat([...known].filter((at) => !starts.has(at)));
      if (odd.length || open) wrong.push(`${path.relative(process.env.LYN_DEV, file)}:${odd.length ? line(odd[0]) : 'end'}${open ? ` still open: ${open}` : ''}`);
    }
    assert.deepEqual(wrong, []);
  });
}
console.log(`\n${passed} passed${process.exitCode ? ', some failed' : ''}`);
