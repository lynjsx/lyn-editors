// Code intelligence (intel.js) in each of the 23 languages. `¦` marks the cursor.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const { ProjectIndex, SPECS, resolveAt, completeAt, describe, tagProblems, qualifierAt, scan, indexText } = createRequire(import.meta.url)('../intel.js');

const folders = [];
test.after(() => { for (const f of folders) fs.rmSync(f, { recursive: true, force: true }); });

/** An empty folder for the files of a test; it is gone after the tests. */
function newFolder(name = 'lyn-intel-') {
  folders.push(fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), name)));
  return folders[folders.length - 1];
}

/** One page per language with the same shape: a server function, a component, a page with state and a loop. */
const PAGES = {
  lyn: {
    text: `<?php
/** Saves one item. */
function save_item(string $label): array { $cleaned = trim($label); return [$cleaned]; }
function Row(array $item): mixed { return (<li>{$item['name']}</li>); }
function Items(): mixed {
    $draft = state('');
    $items = load_items();
    return (
        <section class="items">
            <header>
                <h1>Items and draft</h1>
            </header>
            {array_map(fn($entry) => <Row item={$entry} />, $items)}
            <button onClick={(e) => { $saved = save_item($draft); }}>Save</button>
        </section>
    );
}
`, local: '$draft', param: '$label', lambda: '$entry', fn: 'save_item', helper: '$cleaned' },
  lyng: {
    text: `package pages

// Saves one item.
func SaveItem(label string) []string { cleaned := label; return []string{cleaned} }
func Row(item string) lyn.Node { return (<li>{item}</li>) }
func Items() lyn.Node {
	draft := state("")
	items := loadItems()
	return (
		<section class="items">
			<header>
				<h1>Items and draft</h1>
			</header>
			{map(items, func(entry string) lyn.Node { return <Row item={entry} /> })}
			<button onClick={(e) => { saved := SaveItem(draft) }}>Save</button>
		</section>
	)
}
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'SaveItem', helper: 'cleaned' },
  lynr: {
    text: `# Saves one item.
def save_item(label)
  cleaned = label.strip
  [cleaned]
end

def Row(item:)
  return <li>{item}</li>
end

def Items
  draft = state("")
  items = load_items
  return (
    <section class="items">
      <header>
        <h1>Items and draft</h1>
      </header>
      {items.map { |entry| <Row item={entry} /> }}
      <button onClick={-> (e) { saved = save_item(draft) }}>Save</button>
    </section>
  )
end
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'save_item', helper: 'cleaned' },
  lynp: {
    text: `# Saves one item.
sub save_item ($label) { my $cleaned = $label; return [$cleaned]; }
sub Row ($item) { return (<li>{$item}</li>); }
sub Items () {
    my $draft = state('');
    my $items = load_items();
    return (
        <section class="items">
            <header>
                <h1>Items and draft</h1>
            </header>
            {map_list($items, sub ($entry) { <Row item={$entry} /> })}
            <button onClick={sub ($e) { my $saved = save_item($draft); }}>Save</button>
        </section>
    );
}
`, local: '$draft', param: '$label', lambda: '$entry', fn: 'save_item', helper: '$cleaned' },
  lynpy: {
    text: `# Saves one item.
def save_item(label: str) -> list:
    cleaned = label.strip()
    return [cleaned]

def Row(item: dict):
    return <li>{item["name"]}</li>

def Items():
    draft = state("")
    items = load_items()
    return (
        <section class="items">
            <header>
                <h1>Items and draft</h1>
            </header>
            {[<Row item={entry} /> for entry in items]}
            <button onClick={lambda e: save_item(draft)}>Save</button>
        </section>
    )
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'save_item', helper: 'cleaned' },
  lynj: {
    text: `// Saves one item.
public static List<String> saveItem(String label) { String cleaned = label.trim(); return List.of(cleaned); }
public static Node Row(Map<String, Object> item) { return (<li>{item.get("name")}</li>); }
public static Node Items() {
    var draft = state("");
    List<Map<String, Object>> items = loadItems();
    return (
        <section class="items">
            <header>
                <h1>Items and draft</h1>
            </header>
            {map(items, entry -> <Row item={entry} />)}
            <button onClick={(e) -> { var saved = saveItem(draft); }}>Save</button>
        </section>
    );
}
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'saveItem', helper: 'cleaned' },
  lyncs: {
    text: `// Saves one item.
public static List<string> SaveItem(string label) { string cleaned = $"{label.Trim()}."; return new() { cleaned }; }
public static Node Row(Dict item) { return (<li>{get(item, "name")}</li>); }
public static Node Items() {
    var draft = state("");
    List<Dict> items = LoadItems();
    return (
        <section class="items">
            <header>
                <h1>Items and draft</h1>
            </header>
            {map(items, entry => <Row item={entry} />)}
            <button onClick={e => { var saved = SaveItem(draft); }}>Save</button>
        </section>
    );
}
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'SaveItem', helper: 'cleaned' },
  lynl: {
    text: `-- Saves one item.
function save_item(label)
  local cleaned = label
  return { cleaned }
end

function Row(item)
  return <li>{item.name}</li>
end

function Items()
  local draft = state("")
  local items = load_items()
  return (
    <section class="items">
      <header>
        <h1>Items and draft</h1>
      </header>
      {map(items, function(entry) return <Row item={entry} /> end)}
      <button onClick={function(e) local saved = save_item(draft) end}>Save</button>
    </section>
  )
end
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'save_item', helper: 'cleaned' },
  lynz: {
    text: `// Saves one item.
pub fn saveItem(label: []const u8) []const u8 {
    const cleaned = label;
    return cleaned;
}
pub fn Row(item: Item) Node { return (<li>{item.name}</li>); }
pub fn Items() Node {
    var draft = state("");
    const items = loadItems();
    return (
        <section class="items">
            <header>
                <h1>Items and draft</h1>
            </header>
            {items.map((entry) => <Row item={entry} />)}
            <button onClick={(e) => { saveItem(draft); }}>Save</button>
        </section>
    );
}
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'saveItem', helper: 'cleaned' },
  lynrs: {
    text: `// Saves one item.
pub fn save_item(label: &str) -> Vec<String> {
    let cleaned = label.trim().to_string();
    vec![cleaned]
}
pub fn Row(item: &Item) -> Node { return (<li>{item.name}</li>); }
pub fn Items() -> Node {
    let mut draft = state("");
    let items = load_items();
    return (
        <section class="items">
            <header>
                <h1>Items and draft</h1>
            </header>
            {items.iter().map(|entry| <Row item={entry} />)}
            <button onClick={|e| { save_item(draft); }}>Save</button>
        </section>
    );
}
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'save_item', helper: 'cleaned' },
  lynd: {
    text: `/// Saves one item.
List<String> saveItem(String label) {
  final cleaned = label.trim();
  return [cleaned];
}
LynNode Row(Map<String, dynamic> item) { return (<li>{item['name']}</li>); }
LynNode Items() {
  var draft = state('');
  final items = loadItems();
  return (
    <section class="items">
      <header>
        <h1>Items and draft</h1>
      </header>
      {items.map((entry) => <Row item={entry} />)}
      <button onClick={(e) => { saveItem(draft); }}>Save</button>
    </section>
  );
}
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'saveItem', helper: 'cleaned' },
  lynx: {
    text: `# Saves one item.
def save_item(label) do
  cleaned = String.trim(label)
  [cleaned]
end

def Row(item) do
  <li>{item["name"]}</li>
end

def Items() do
  draft = state("")
  items = load_items()
  <section class="items">
    <header>
      <h1>Items and draft</h1>
    </header>
    {Enum.map(items, fn entry -> <Row item={entry} /> end)}
    <button onClick={fn e -> save_item(draft) end}>Save</button>
  </section>
end
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'save_item', helper: 'cleaned' },
  lyne: {
    text: `-module(items_page).

% Saves one item.
save_item(Label) ->
    Cleaned = string:trim(Label),
    [Cleaned].

-component.
Row(Item) ->
    <li>{Item}</li>.

-page("/").
Items() ->
    Draft = state(<<>>),
    ItemsList = load_items(),
    <section class="items">
        <header>
            <h1>Items and draft</h1>
        </header>
        {lists:map(fun(Entry) -> <Row Item={Entry} /> end, ItemsList)}
        <button onClick={fun(_E) -> save_item(Draft) end}>Save</button>
    </section>.
`, local: 'Draft', param: 'Label', lambda: 'Entry', fn: 'save_item', helper: 'Cleaned' },
  lyno: {
    text: `(* Saves one item. *)
let save_item label =
  let cleaned = trim(label) in
  [cleaned]

let Row item =
  <li>{item.name}</li>

let Items () =
  let draft = state("") in
  let items = load_items() in
  <section class="items">
    <header>
      <h1>Items and draft</h1>
    </header>
    {map(items, fun entry -> <Row item={entry} />)}
    <button onClick={fun e -> save_item(draft)}>Save</button>
  </section>
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'save_item', helper: 'cleaned' },
  lyns: {
    text: `/// Saves one item.
func saveItem(_ label: String) -> [String] {
    let cleaned = label.trimmingCharacters()
    return [cleaned]
}
func Row(item: Item) -> LynNode { return (<li>{item.name}</li>) }
func Items() -> LynNode {
    var draft = state("")
    let items = loadItems()
    return (
        <section class="items">
            <header>
                <h1>Items and draft</h1>
            </header>
            {items.map { entry in <Row item={entry} /> }}
            <button onClick={(e) => { saveItem(draft) }}>Save</button>
        </section>
    )
}
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'saveItem', helper: 'cleaned' },
  lynt: {
    text: `# Saves one item.
proc save_item {label} {
    set cleaned [string trim $label]
    return $cleaned
}
proc Row {item} {
    return (<li>{$item}</li>)
}
proc Items {} {
    set draft [state ""]
    set items [load_items]
    return (
        <section class="items">
            <header>
                <h1>Items and draft</h1>
            </header>
            {($items).map(entry => <Row item={entry} />)}
            <button onClick={(e) => { save_item($draft); }}>Save</button>
        </section>
    )
}
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'save_item', helper: 'cleaned' },
  lyngl: {
    text: `// Saves one item.
pub fn save_item(label) {
  let cleaned = label
  return [cleaned]
}
pub fn Row(item) {
  return (<li>{item.name}</li>)
}
pub fn Items() {
  let draft = state("")
  let items = load_items()
  return (
    <section class="items">
      <header>
        <h1>Items and draft</h1>
      </header>
      {items.map(entry => <Row item={entry} />)}
      <button onClick={(e) => { save_item(draft); }}>Save</button>
    </section>
  )
}
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'save_item', helper: 'cleaned' },
  lync: {
    text: `#include "lyn.h"
// Saves one item.
LynVal *save_item(const char *label) {
    const char *cleaned = label;
    return lyn_str(cleaned);
}
LynNode Row(const LynVal *item) {
    return (<li>{item.name}</li>);
}
LynNode Items(void) {
    LynVal *draft = state("");
    LynVal *items = load_items();
    return (
        <section class="items">
            <header>
                <h1>Items and draft</h1>
            </header>
            {items.map(entry => <Row item={entry} />)}
            <button onClick={(e) => { save_item(draft); }}>Save</button>
        </section>
    );
}
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'save_item', helper: 'cleaned' },
  lyncpp: {
    text: `#include "lyn.hpp"
// Saves one item.
std::string save_item(const std::string& label) {
    auto cleaned = label;
    return cleaned;
}
lyn::Node Row(const Item& item) {
    return (<li>{item.name}</li>);
}
lyn::Node Items() {
    auto draft = lyn::state("");
    auto items = load_items();
    return (
        <section class="items">
            <header>
                <h1>Items and draft</h1>
            </header>
            {items.map([&](const Item& entry) { return <Row item={entry} />; })}
            <button onClick={[&](const lyn::Event& e) { save_item(draft); }}>Save</button>
        </section>
    );
}
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'save_item', helper: 'cleaned' },
  lynpa: {
    text: `// Saves one item.
// @Rpc
function save_item(const lbl: AnsiString): TLynVal;
var
  cleaned: AnsiString;
begin
  cleaned := lbl;
  Result := LynStr(cleaned);
end;
// @Component
function Row(item: TLynVal): TLynNode;
begin
  Result := (<li>{item['name']}</li>);
end;
// @Page('/items')
function Items(props: TLynVal): TLynNode;
var
  draft, items: TLynVal;
begin
  draft := state('');
  items := load_items();
  Result := (
    <section class="items">
      <header>
        <h1>Items and draft</h1>
      </header>
      {map(items, entry => <Row item={entry} />)}
      <button onClick={procedure(e) begin save_item(draft); end}>Save</button>
    </section>
  );
end;
`, local: 'draft', param: 'lbl', lambda: 'entry', fn: 'save_item', helper: 'cleaned' },
  lynroc: {
    text: `# Saves one item.
# @Rpc
save_item! : Str => Str
save_item! = |label| {
    cleaned = label.trim()
    Lyn.arr([Lyn.str(cleaned)])
}
Row : Str -> Str
Row = |item| <li>{Lyn.get_str(item, "name", "")}</li>
# @Page("/items")
Items! : Str => Str
Items! = |_props| {
    draft = State.use!("draft", Lyn.str(""))
    items = load_items!()
    <section class="items">
        <header>
            <h1>Items and draft</h1>
        </header>
        {Lyn.items(items).map(|entry| <Row item={entry} />)}
        <button onClick={|e| { $saved = save_item!(draft) }}>Save</button>
    </section>
}
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'save_item!', helper: 'cleaned' },
  lynmojo: {
    text: `# Saves one item.
@rpc
def save_item(label: String) -> LynVal:
    var cleaned = String(label.strip())
    return lyn_arr([lyn_str(cleaned)])

@component
def row(props: LynVal) -> String:
    return <li>{props.get("item").get_str("name", "")}</li>

@page("/items")
def Items(props: LynVal) -> String:
    var draft = state("")
    var items = load_items()
    return (
        <section class="items">
            <header>
                <h1>Items and draft</h1>
            </header>
            {map(items, lambda entry: <Row item={entry} />)}
            <button onClick={def(e): save_item(draft)}>Save</button>
        </section>
    )
`, local: 'draft', param: 'label', lambda: 'entry', fn: 'save_item', helper: 'cleaned' },
};

function project(langId, files = {}) {
  const root = newFolder();
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), text);
  }
  return { index: new ProjectIndex(langId, root), at: (name) => path.join(root, name) };
}

// LYN_EXT=2 runs every test with the second extension: page.lpy instead of page.lynpy
const page = (langId) => `page${SPECS[langId].exts[process.env.LYN_EXT === '2' ? 1 : 0]}`;
const lineOf = (text, at) => text.slice(0, at).split('\n').length - 1;

/** Resolves the name at `needle`'s last (or nth) place in the page. */
function resolve(langId, text, at, files) {
  const p = project(langId, files);
  return resolveAt(p.index, p.at(page(langId)), text, at);
}

function complete(langId, marked, files) {
  const p = project(langId, files);
  const at = marked.indexOf('¦');
  return completeAt(p.index, p.at(page(langId)), marked.slice(0, at) + marked.slice(at + 1), at);
}

/** The page with `typed¦` as a new statement right after the line that declares the items. */
function typing(langId, typed) {
  const { text } = PAGES[langId];
  const line = text.slice(0, text.search(/load_?items/i)).lastIndexOf('\n') + 1;
  const end = text.indexOf('\n', line);
  const indent = /^\s*/.exec(text.slice(line))[0];
  return `${text.slice(0, end + 1)}${indent}${typed}¦\n${text.slice(end + 1)}`;
}

for (const [langId, p] of Object.entries(PAGES)) {
  test(`${langId}: every name leads to its declaration`, () => {
    for (const name of [p.local, p.param, p.lambda, p.fn, p.helper]) {
      const first = langId === 'lynpy' && name === 'entry' ? p.text.indexOf('for entry') + 4 : p.text.indexOf(name);
      const last = langId === 'lynpy' && name === 'entry' ? p.text.indexOf('{entry}') + 1 : p.text.lastIndexOf(name);
      const hit = resolve(langId, p.text, last + 1);
      assert.ok(hit, `${name} is not known`);
      assert.equal(hit.symbol.name, name);
      assert.equal(hit.symbol.line, lineOf(p.text, first), `${name} is declared elsewhere`);
      assert.equal(hit.symbol.col, first - (p.text.lastIndexOf('\n', first) + 1));
    }
  });

  test(`${langId}: hover shows the signature and the comment above it`, () => {
    const { symbol } = resolve(langId, p.text, p.text.lastIndexOf(p.fn) + 1);
    assert.match(symbol.doc, /[Ss]aves one item\./);
    assert.ok(describe(null, symbol).includes(p.fn) && describe(null, symbol).includes(p.param.replace(/^\$/, '')), describe(null, symbol));
  });

  test(`${langId}: words between tags and in strings are not code`, () => {
    assert.equal(resolve(langId, p.text, p.text.indexOf('and draft') + 5), null);
    assert.equal(resolve(langId, p.text, p.text.indexOf('"items"') + 2), null);
  });

  test(`${langId}: local variables are suggested first, and only where they exist`, () => {
    const c = complete(langId, typing(langId, p.local.slice(0, 3)));
    assert.equal(c.mode, 'code');
    const names = c.items.map((i) => i.name);
    assert.ok(names.includes(p.local), names.join(' '));
    assert.ok(!names.includes(p.helper), 'a local of another function');
    assert.ok(!names.includes(p.param), 'a parameter of another function');
    if (!p.local.startsWith('$')) assert.ok(names.indexOf(p.local) < names.indexOf(p.fn) && names.includes(p.fn));
  });

  test(`${langId}: nothing is suggested in text, components are after <`, () => {
    assert.equal(complete(langId, p.text.replace('Items and dr', 'Items and dr¦')).mode, 'none');
    const tags = complete(langId, p.text.replace('</header>', '</header>\n<R¦')).items.map((i) => i.name);
    assert.ok(tags.includes('Row') && tags.includes('section'));
    const propName = langId === 'lyne' ? 'Item' : 'item';
    const props = complete(langId, p.text.replace(`<Row ${propName}`, `<Row ¦ ${propName}`));
    assert.equal(props.mode, 'props');
    assert.deepEqual(props.items.map((i) => i.name), [propName]);
    assert.equal(complete(langId, p.text.replace('<h1>', '<h1 ¦>')).mode, 'attributes');
    const close = complete(langId, p.text.replace('</header>', '</¦'));
    assert.deepEqual(close.items.map((i) => i.name), ['header']);
  });

  test(`${langId}: a tag without its end is the one that gets marked`, () => {
    assert.deepEqual(tagProblems(langId, p.text), []);
    for (const tag of ['header', 'h1', 'section', 'li', 'button']) {
      const problems = tagProblems(langId, p.text.replace(`</${tag}>`, ''));
      assert.deepEqual(problems.map((x) => [x.name, x.kind, x.start]), [[tag, 'unclosed', p.text.indexOf(`<${tag}`)]]);
    }
    const stray = tagProblems(langId, p.text.replace('</header>', '</header></b>'));
    assert.deepEqual(stray.map((x) => [x.name, x.kind]), [['b', 'stray']]);
  });
}

test('names from other files of the project, saved or not', () => {
  const store = 'namespace Coop;\npublic static class CoopStore {\n    // All members.\n    public static List<Dict> Members(string filter) { var hidden = 1; return new(); }\n    public static int Count = 0;\n}\n';
  const text = 'public static Node Page1() {\n    var a = CoopStore.Members("x");\n    return (<p>{a}</p>);\n}\n';
  const files = { 'store.cs': store };
  const hit = resolve('lyncs', text, text.indexOf('Members') + 1, files);
  assert.equal(path.basename(hit.symbol.file), 'store.cs');
  assert.equal(hit.symbol.line, 3);
  assert.equal(hit.symbol.doc, 'All members.');
  assert.equal(resolve('lyncs', text, text.indexOf('CoopStore') + 1, files).symbol.kind, 'class');
  assert.deepEqual(complete('lyncs', text.replace('Members("x")', '¦'), files).items.map((i) => i.name).sort(), ['Count', 'Members']);

  const p = project('lyncs', files);
  const open = new Map([[p.at('store.cs'), store.replace('Members', 'Everyone')]]);
  assert.equal(resolveAt(p.index, p.at('page.lyncs'), text, text.indexOf('Members') + 1, open), null);
});

test('Perl packages, Go packages and Ruby modules', () => {
  const pm = 'package Coop::Store;\nsub members ($class) { return []; }\n1;\n';
  const perl = 'sub P () { my $m = Coop::Store->members; return (<p>{$m}</p>); }\n';
  for (const w of ['Coop', 'Store']) assert.equal(resolve('lynp', perl, perl.indexOf(w) + 1, { 'lib/Coop/Store.pm': pm }).symbol.name, 'Coop::Store');
  assert.equal(resolve('lynp', perl, perl.indexOf('members') + 1, { 'lib/Coop/Store.pm': pm }).symbol.line, 1);

  const go = 'package pages\nfunc P() lyn.Node { return (<p>{data.Members()}</p>) }\n';
  const data = { 'data/store.go': 'package data\n\nfunc Members() []string { return nil }\nfunc hidden() {}\n' };
  assert.equal(resolve('lyng', go, go.indexOf('Members') + 1, data).symbol.line, 2);
  assert.equal(resolve('lyng', go, go.indexOf('data') + 1, data).symbol.kind, 'module');
  assert.deepEqual(complete('lyng', go.replace('Members()', '¦'), data).items.map((i) => i.name), ['Members']);

  const ruby = 'def P\n  m = CoopStore.members\n  return <p>{m}</p>\nend\n';
  const rb = { 'store.rb': 'module CoopStore\n  def self.members\n    []\n  end\nend\n' };
  assert.equal(resolve('lynr', ruby, ruby.indexOf('members') + 1, rb).symbol.line, 1);
});

test('strings over several lines are strings; an unfinished one ends with its line', () => {
  const css = "<?php\nfunction P(): mixed { return (<main><style>{'\n  a { color: red; }\n  b > c { }\n'}</style></main>); }\n";
  assert.deepEqual(tagProblems('lyn', css), []);
  const open = "<?php\nfunction P(): mixed {\n  $a = 'oops;\n  $b = ['x' => 'y'];\n  return (<p>{$b}</p>);\n}\n";
  assert.deepEqual(tagProblems('lyn', open), []);
  assert.ok(scan('lyn', open).code.includes('$b = ['));
});

test('comparisons and generics are not tags', () => {
  assert.deepEqual(tagProblems('lyncs', 'public static int F(int a, int b) { List<Dict> x = new List<Dict>(); if (a <b) return 1; return a < b ? 1 : 2; }'), []);
  assert.deepEqual(tagProblems('lynj', 'public static int f(int a) { Map<String, List<Object>> m = null; for (int i = 0; i <a; i++) {} return 0; }'), []);
  assert.deepEqual(tagProblems('lynrs', 'pub fn f<\'a>(x: &\'a str) -> Vec<String> { vec![x.to_string()] }'), []);
  assert.deepEqual(tagProblems('lyne', 'f() -> X = <<>>, Y = <<"ok">>, {X, Y}.'), []);
});

test('lyncb: COBOL PROGRAM-ID, WORKING-STORAGE WS- variables, lambda params, doc comments, and JSX tags', () => {
  const cobol = `*> BayaniCoop Items Page
       IDENTIFICATION DIVISION.
       PROGRAM-ID. Items.

       DATA DIVISION.
       WORKING-STORAGE SECTION.
       01 WS-DRAFT           PIC X(256) VALUE "" IS STATE.
       01 WS-ITEMS           PIC X(8192) VALUE "[]" IS JSON.

       PROCEDURE DIVISION.
       RENDER-COMPONENT.
           RETURN (
               <section class="items">
                   <header>
                       <h1>Items and WS-DRAFT</h1>
                   </header>
                   {WS-ITEMS.map((entry) => (
                       <li>{entry.name}</li>
                   ))}
                   <button onClick={(e) => { console.log(WS-DRAFT); }}>Save</button>
               </section>
           ).
       END PROGRAM Items.
`;
  const hitDraft = resolve('lyncb', cobol, cobol.lastIndexOf('WS-DRAFT') + 2);
  assert.ok(hitDraft, 'WS-DRAFT not resolved');
  assert.equal(hitDraft.symbol.name, 'WS-DRAFT');
  assert.equal(hitDraft.symbol.line, 6);

  const hitEntry = resolve('lyncb', cobol, cobol.lastIndexOf('entry') + 1);
  assert.ok(hitEntry, 'entry lambda param not resolved');
  assert.equal(hitEntry.symbol.name, 'entry');

  const hitProg = resolve('lyncb', cobol, cobol.indexOf('Items.') + 1);
  assert.ok(hitProg, 'Items PROGRAM-ID not resolved');
  assert.equal(hitProg.symbol.kind, 'component');
  assert.match(hitProg.symbol.doc, /BayaniCoop Items Page/);

  assert.equal(resolve('lyncb', cobol, cobol.indexOf('and WS-DRAFT') + 6), null);
  assert.deepEqual(tagProblems('lyncb', cobol), []);
  assert.deepEqual(tagProblems('lyncb', cobol.replace('</header>', '')).map((x) => [x.name, x.kind]), [['header', 'unclosed']]);
  assert.ok(complete('lyncb', cobol.replace('WS-DRAFT);', 'WS-¦);')).items.some((i) => i.name === 'WS-DRAFT'));
});

test('lyng (lyn-go 0.8): plain tags of any package and the dot import of lyn', () => {
  const badge = 'package components\n\nimport . "github.com/lynjsx/lyn-go/lyn"\n\n// A count.\nfunc StatBadge(label string, count int) Node {\n\treturn <span>{label}: {count}</span>\n}\n';
  const mine = 'package pages\n\nimport "github.com/lynjsx/lyn-go/lyn"\n\nfunc Panel(title string) lyn.Node { return <h2>{title}</h2> }\n';
  const other = 'package widgets\n\nimport "github.com/lynjsx/lyn-go/lyn"\n\nfunc Panel(note string) lyn.Node { return <p>{note}</p> }\n';
  // a lyn package with one page call, as in a lyn-go checkout
  const fw = newFolder('lyn-go-');
  fs.mkdirSync(path.join(fw, 'lyn'));
  fs.writeFileSync(path.join(fw, 'lyn', 'page.go'), 'package lyn\n\n// PageRequest is the request of the page being rendered.\nfunc PageRequest() *http.Request { return nil }\n');
  const files = { 'ui/components/badge.lyng': badge, 'ui/pages/panel.lyng': mine, 'ui/widgets/panel.lyng': other };
  const root = newFolder();
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), text);
  }
  const index = new ProjectIndex('lyng', root, fw);
  const pagePath = path.join(root, 'ui/pages/index.lyng');
  const pageText = 'package pages\n\nimport . "github.com/lynjsx/lyn-go/lyn"\n\nfunc Index() Node {\n\treq := PageRequest()\n\treturn <div><StatBadge label="x" count={1} /><Panel title="t" /></div>\n}\n';

  // a component that returns a bare Node under the dot import
  assert.equal(index.file(path.join(root, 'ui/components/badge.lyng')).symbols.find((s) => s.name === 'StatBadge').kind, 'component');
  assert.equal(index.file(pagePath, pageText).symbols.find((s) => s.name === 'Index').kind, 'component');
  // <StatBadge> of another package; <Panel> of its own package before the widgets one
  const badgeHit = resolveAt(index, pagePath, pageText, pageText.indexOf('StatBadge') + 1);
  assert.equal(path.basename(badgeHit.symbol.file), 'badge.lyng');
  assert.equal(path.dirname(resolveAt(index, pagePath, pageText, pageText.indexOf('Panel') + 1).symbol.file), path.join(root, 'ui/pages'));
  // tag and prop suggestions come from every package
  const at = pageText.indexOf('<StatBadge') + 1;
  const tags = completeAt(index, pagePath, pageText.slice(0, at) + pageText.slice(at + 'StatBadge'.length), at).items.map((i) => i.name);
  assert.ok(tags.includes('StatBadge') && tags.includes('Panel'), tags.join(','));
  const propAt = pageText.indexOf('label=');
  assert.deepEqual(completeAt(index, pagePath, pageText, propAt).items.map((i) => i.name), ['label', 'count']);
  // a bare lyn name leads to the lyn package, but only in a file that imports lyn with a dot
  const req = resolveAt(index, pagePath, pageText, pageText.indexOf('PageRequest') + 1);
  assert.equal(req.symbol.doc, 'PageRequest is the request of the page being rendered.');
  assert.equal(req.framework, true);
  const plain = pageText.replace('import . ', 'import ');
  assert.equal(resolveAt(new ProjectIndex('lyng', root, fw), pagePath, plain, plain.indexOf('PageRequest') + 1), null);
  const typed = pageText.replace('req := PageRequest()', 'req := PageR');
  const names = completeAt(index, pagePath, typed, typed.indexOf('PageR') + 'PageR'.length).items.map((i) => i.name);
  assert.ok(names.includes('PageRequest'), names.join(','));
});


// ---- Declarations of every kind, used in a nested block (an if inside the function) ----
// [the declaration, the name, 'self' when the declaration's own block uses it at ¦]; @ is one more indent.
const FORMS = {
  lyn: [['foreach ($rows as $key => $row) {\n@$k2 = $key;\n}', '$key'], ['[$first, $second] = explode(",", "a,b");', '$second'], ['list($aa, $bb) = [1, 2];', '$bb'], ['preg_match("/x/", "y", $matches);', '$matches'], ['static $cache = [];', '$cache'], ['global $config;', '$config']],
  lyng: [['for idx, val := range []int{1} {\n@_ = idx\n}', 'val', 'inloop'], ['var total int', 'total'], ['var (\n@aa = 1\n@bb = 2\n)', 'bb'], ['if res, err := f(); err != nil {\n@_ = res¦\n}', 'res', 'self'], ['switch kind := x.(type) {\ncase int:\n@_ = kind¦\n}', 'kind', 'self'], ['comment := "low"', 'comment']],
  lynr: [['items.each do |item, idx|\n@puts idx¦\nend', 'idx', 'self'], ['first, second = 1, 2', 'second'], ['total ||= 0', 'total'], ['begin\n@x = 1\nrescue StandardError => problem\n@puts problem¦\nend', 'problem', 'self'], ['comment = "low"', 'comment']],
  lynp: [['my ($first, $second) = (1, 2);', '$second'], ['foreach my $item (@list) {\n@print $item¦;\n}', '$item', 'self'], ['our $shared = 1;', '$shared'], ['my %by_id = ();', '%by_id'], ['my @rows = ();', '@rows']],
  lynpy: [['for idx, item in enumerate([]):\n@print(idx¦)', 'idx', 'self'], ['first, second = 1, 2', 'second'], ['with open("x") as handle:\n@print(handle¦)', 'handle', 'self'], ['try:\n@pass\nexcept Exception as problem:\n@print(problem¦)', 'problem', 'self'], ['actor = data', 'actor'], ['total: int = 0', 'total'], ['(walrus := 3)', 'walrus'], ['default = 1', 'default'], ['type = "x"', 'type']],
  lynj: [['String comment = "low";', 'comment'], ['int count2 = 0;', 'count2'], ['final var total = 3;', 'total'], ['for (String item : java.util.List.of("a")) {\n@System.out.println(item¦);\n}', 'item', 'self'], ['for (int idx = 0; idx < 3; idx++) {\n@System.out.println(idx¦);\n}', 'idx', 'self'], ['java.util.List<String> names = new java.util.ArrayList<>();', 'names'], ['java.util.Map<String, Integer> byId = new java.util.HashMap<>();', 'byId'], ['int aa = 1, bb = 2;', 'bb'], ['long[] arr = new long[3];', 'arr'], ['try (var in = open()) {\n@use(in¦);\n}', 'in', 'skip'], ['try {\n@x();\n} catch (Exception problem) {\n@log(problem¦);\n}', 'problem', 'self'], ['double record = 1;', 'record']],
  lyncs: [['string comment = "low";', 'comment'], ['var total = 3;', 'total'], ['foreach (var item in items) {\n@Use(item¦);\n}', 'item', 'self'], ['List<string> names = new();', 'names'], ['int aa = 1, bb = 2;', 'bb'], ['var (first, second) = (1, 2);', 'second'], ['if (x is string text) {\n@Use(text¦);\n}', 'text', 'self'], ['out var parsed', 'parsed', 'skip'], ['try { X(); } catch (Exception problem) {\n@Log(problem¦);\n}', 'problem', 'self']],
  lynl: [['local first, second = 1, 2', 'second'], ['for idx, item in ipairs({}) do\n@print(idx¦)\nend', 'idx', 'self'], ['for k = 1, 10 do\n@print(k¦)\nend', 'k', 'self'], ['local done = 0', 'done'], ['local function helper() return 1 end', 'helper']],
  lynz: [['var total: i32 = 0;', 'total'], ['const name = "x";', 'name'], ['for (items) |item, idx| {\n@_ = idx¦;\n}', 'idx', 'self'], ['if (maybe) |val| {\n@_ = val¦;\n}', 'val', 'self'], ['const res = f() catch |err| {\n@_ = err¦;\n};', 'err', 'self']],
  lynrs: [['let total = 0;', 'total'], ['let (first, second) = (1, 2);', 'second'], ['for (idx, item) in items.iter().enumerate() {\n@let _ = idx¦;\n}', 'idx', 'self'], ['if let Some(found) = maybe {\n@let _ = found¦;\n}', 'found', 'self'], ['match res {\n@Ok(value) => {\n@@let _ = value¦;\n@}\n@Err(err) => {\n@@let _ = err;\n@}\n}', 'value', 'self'], ['match res { Err(problem) => { let _ = problem¦; } _ => {} }', 'problem', 'self'], ['while let Some(top) = stack.pop() {\n@let _ = top¦;\n}', 'top', 'self'], ['let Point { x: px, y: py } = p;', 'py']],
  lynd: [['final actor = data;', 'actor'], ['String comment = "low";', 'comment'], ['final s = 3;', 's'], ['for (final item in items) {\n@print(item¦);\n}', 'item', 'self'], ['var (first, second) = (1, 2);', 'second'], ['try { x(); } catch (e, st) {\n@print(st¦);\n}', 'st', 'self'], ['late final int total;', 'total'], ['items.forEach((t) {\n@print(t¦);\n});', 't', 'self'], ['Map<String, dynamic> byId = {};', 'byId']],
  lynx: [['{first, second} = {1, 2}', 'second'], ['case x do\n@{:ok, value} ->\n@@value¦\n@_ -> nil\nend', 'value', 'self'], ['case x do\n@fv ->\n@@fv¦\nend', 'fv', 'self'], ['Enum.map(xs, fn {u, i} ->\n@i¦\nend)', 'i', 'self'], ['Enum.reduce(xs, 0, fn e, acc ->\n@acc¦\nend)', 'acc', 'self'], ['with {:ok, got} <- f() do\n@got¦\nend', 'got', 'self'], ['%{name: nm} = m', 'nm'], ['actor = data', 'actor']],
  lyne: [['{H, M, S} = calendar:local_time(),', 'M'], ['[First | Rest] = Xs,', 'Rest'], ['case X of\n@{ok, Value} -> Value¦;\n@_ -> ok\nend,', 'Value', 'self'], ['#{name := Nm} = Map,', 'Nm'], ['lists:map(fun({K, V}) -> V¦ end, L),', 'V', 'self']],
  lyno: [['let total = 3 in', 'total'], ['let (first, second) = (1, 2) in', 'second'], ['let id =\n@3 in', 'id'], ['let helper r = r + 1 in', 'helper'], ['match x with\n@| Some found -> ignore found¦\n@| None -> ();', 'found', 'self'], ['(try ignore 1 with Failure why -> ignore why¦);', 'why', 'self'], ['List.iter (fun (e : int) -> ignore e¦) [];', 'e', 'self']],
  lyns: [['let total = 3', 'total'], ['let (first, second) = (1, 2)', 'second'], ['for (idx, item) in items.enumerated() {\n@print(idx¦)\n}', 'idx', 'self'], ['if let found = maybe {\n@print(found¦)\n}', 'found', 'self'], ['guard let member = maybe else { return }', 'member'], ['do { try x() } catch {\n@print(error¦)\n}', 'error', 'self'], ['items.forEach { item in\n@print(item¦)\n}', 'item', 'self'], ['var actor = 1', 'actor']],
  lynt: [['set data [list 1 2]', 'data'], ['foreach item $items {\n@puts $item¦\n}', 'item', 'self'], ['lassign $pair first second', 'second'], ['dict for {key val} $d {\n@puts $val¦\n}', 'val', 'self'], ['set type 1', 'type']],
  lyngl: [['let total = 3', 'total'], ['let #(first, second) = #(1, 2)', 'second'], ['case x {\n@Ok(value) -> value¦\n@Error(_) -> 0\n}', 'value', 'self'], ['use item <- list.each(items)', 'item'], ['let assert Ok(got) = f()', 'got']],
  lync: [['int total = 0;', 'total'], ['const char *label = "x";', 'label'], ['LynVal *aa = NULL, *bb = NULL;', 'bb'], ['for (int idx = 0; idx < 3; idx++) {\n@use(idx¦);\n}', 'idx', 'self'], ['int64_t count3 = 0;', 'count3']],
  lyncpp: [['auto total = 0;', 'total'], ['const std::string monday = "a", weekLabel = "b";', 'weekLabel'], ['int64_t id2 = 0, project_id = 0;', 'project_id'], ['for (const auto& item : items) {\n@use(item¦);\n}', 'item', 'self'], ['auto [first, second] = pair;', 'second'], ['try { x(); } catch (const std::exception& err) {\n@use(err¦);\n}', 'err', 'self'], ['std::vector<int> nums;', 'nums']],
  lynmojo: [['var total: Int = 0', 'total'], ['comptime limit = 10', 'limit'], ['for idx, item in enumerate(items):\n@print(idx¦)', 'idx', 'self'], ['var out = lyn_arr()', 'out'], ['var (left, right) = pair()', 'right'], ['ref first = items[0]', 'first'], ['for ref entry in rows:\n@print(entry¦)', 'entry', 'self'], ['try:\n@pass\nexcept err:\n@print(err¦)', 'err', 'self'], ['with a() as one, b() as two:\n@print(two¦)', 'two', 'self'], ['var actor = load_actor()', 'actor'], ['try:\n@pass\nexcept Error as problem:\n@print(problem¦)', 'problem', 'self']],
};
// A block inside the function, where the name is typed (¦).
const NESTED = { lyn: 'if ($x > 2) { ¦ }', lyng: 'if x > 2 { ¦ }', lynr: 'if x > 2\n@¦\nend', lynp: 'if ($x > 2) { ¦ }', lynpy: 'if x > 2:\n@¦', lynj: 'if (x > 2) { ¦ }', lyncs: 'if (x > 2) { ¦ }', lynl: 'if x > 2 then\n@¦\nend', lynz: 'if (x > 2) { ¦ }', lynrs: 'if x > 2 { ¦ }', lynd: 'if (x > 2) { ¦ }', lynx: 'if x > 2 do\n@¦\nend', lyne: 'case X > 2 of true -> ¦; _ -> ok end,', lyno: 'if x > 2 then ¦ else ();', lyns: 'if x > 2 { ¦ }', lynt: 'if {$x > 2} { ¦ }', lyngl: 'case x > 2 { True -> ¦ False -> 0 }', lync: 'if (x > 2) { ¦ }', lyncpp: 'if (x > 2) { ¦ }', lynmojo: 'if x > 2:\n@¦' };

/** The page with the declaration and the block where the name is typed, right after the page's own local. */
function nestedUse(langId, decl, name, how) {
  const p = PAGES[langId];
  const lines = p.text.split('\n');
  const i = lines.findIndex((l) => new RegExp(`(^|[^\\w$])${p.local.replace(/[$]/g, '\\$')}\\b`).test(l));
  const indent = lines[i].match(/^\s*/)[0];
  const step = langId === 'lyng' ? '\t' : (langId === 'lynpy' || langId === 'lynmojo') ? '    ' : '  ';
  const bare = name.replace(/^[$@%]/, '');
  const typed = (name.match(/^[$@%]/) || [langId === 'lynt' ? '$' : ''])[0] + bare.slice(0, Math.max(1, bare.length - 1));
  const block = how === 'self' ? decl.replace(new RegExp(`${name.replace(/[$]/g, '\\$').replace(/^\\?[$@%]/, '[$@%]?')}¦`), `${typed}¦`)
    : `${decl}\n${NESTED[langId].replace('¦', `${typed}¦`)}`;
  const ins = block.split('\n').map((l) => indent + l.replace(/^@+/, (a) => step.repeat(a.length))).join('\n');
  return [...lines.slice(0, i + 1), ins, ...lines.slice(i + 1)].join('\n');
}

for (const [langId, forms] of Object.entries(FORMS)) {
  test(`${langId}: every kind of declaration is suggested inside a nested block`, () => {
    const missed = [];
    for (const [decl, name, how] of forms) {
      if (how === 'skip') continue;
      const names = complete(langId, nestedUse(langId, decl, name, how)).items.map((s) => s.name);
      if (!names.includes(name)) missed.push(name);
    }
    assert.deepEqual(missed, []);
  });
}

test('a word that is reserved in one language is a name in another', () => {
  for (const [langId, decl, name] of [['lynpy', 'actor = 1', 'actor'], ['lynd', 'final actor = 1;', 'actor'], ['lynl', 'local done = 0', 'done'],
    ['lynpy', 'type = 1', 'type'], ['lynj', 'double record = 1;', 'record'], ['lyns', 'var actor = 1', 'actor'], ['lynrs', 'let done = 1;', 'done']]) {
    const names = complete(langId, nestedUse(langId, decl, name)).items.map((s) => s.name);
    assert.ok(names.includes(name), `${langId}: ${name} (${names.slice(0, 8).join(' ')})`);
  }
  // and a reserved word is never one
  const py = complete('lynpy', nestedUse('lynpy', 'lambda_ = 1', 'lambda_')).items.map((s) => s.name);
  assert.ok(!py.includes('lambda') && !py.includes('def'));
});

test('a test or an expression is not a declaration', () => {
  const names = (langId, text) => indexText(langId, text, `/p/page.${langId}`).symbols.filter((s) => s.kind === 'variable' || s.kind === 'lambda').map((s) => s.name);
  // Elixir cond tests and calls before ->
  const ex = 'defmodule P do\n  def page(member, items) do\n    cond do\n      is_nil(member) -> 1\n      String.ends_with?(member, "0") -> 2\n      member["status"] in ["a"] -> 3\n    end\n    case items do\n      {:ok, got} -> got\n    end\n  end\nend\n';
  assert.deepEqual(names('lynx', ex), ['got']);
  // Erlang markup with fun() -> and comparisons before of
  const er = '-component.\nitems(Busy, Xs) ->\n    _ = <button disabled={Busy} onClick={fun() -> ok end}></button>,\n    case length(Xs) =:= 0 of true -> none; _ -> some end.\n';
  assert.deepEqual(names('lyne', er), []);
  // PHP: an element assignment is no destructuring
  const php = '<?php\nfunction Page($ticked) {\n    foreach ($ticked as $i => $t) { $ticked[$i] = !$t; }\n    return null;\n}\n';
  assert.deepEqual(names('lyn', php).sort(), ['$i', '$t']);
});

test('lynroc: mutable $vars, State.use!, string interpolation, RPC calls, and platform/*.roc modules', () => {
  const fw = newFolder('lyn-roc-');
  fs.mkdirSync(path.join(fw, 'platform'));
  fs.writeFileSync(path.join(fw, 'platform', 'Lyn.roc'), 'Lyn := [].{\n    ## Escape a Roc Str into JSON.\n    str : Str -> Str\n    str = |s| s\n}\n');
  fs.writeFileSync(path.join(fw, 'platform', 'State.roc'), 'State := [].{\n    ## Declare reactive island state.\n    use! : Str, Str => Str\n    use! = |name, init| init\n}\n');
  const root = newFolder('lyn-intel-roc-');
  const index = new ProjectIndex('lynroc', root, fw);
  const pagePath = path.join(root, 'ui/Pages/Index.lynroc');
  const text = `# @Rpc
# @Public
ping_server! : Str => Str
ping_server! = |args| {
    msg = Lyn.str(args)
    "Received: \${msg}"
}

# @Page("/")
Index! : Str => Str
Index! = |_props| {
    count = State.use!("count", Lyn.str("0"))
    var $pts = 0.I64
    for (k, v) in pairs {
        $pts = $pts + 1
    }
    <section>
        <p>{"Points: \${$pts.to_str()}"}</p>
        <button onClick={|| { $count = $count + 1; $reply = ping_server(count) }}>Go</button>
    </section>
}
`;
  // var $pts resolves from $pts inside string interpolation
  const ptsHit = resolveAt(index, pagePath, text, text.lastIndexOf('$pts') + 2);
  assert.ok(ptsHit, '$pts did not resolve');
  assert.equal(ptsHit.symbol.name, 'pts');
  assert.equal(ptsHit.symbol.line, 12);

  // $count mutation resolves back to State.use! binding
  const countHit = resolveAt(index, pagePath, text, text.lastIndexOf('$count') + 2);
  assert.ok(countHit, '$count did not resolve');
  assert.equal(countHit.symbol.name, 'count');
  assert.equal(countHit.symbol.line, 11);

  // ${msg} inside string resolves to msg
  const msgHit = resolveAt(index, pagePath, text, text.lastIndexOf('msg') + 1);
  assert.ok(msgHit, 'interpolated msg did not resolve');
  assert.equal(msgHit.symbol.name, 'msg');

  // Event handler call ping_server(count) (without !) resolves to ping_server!
  const rpcHit = resolveAt(index, pagePath, text, text.lastIndexOf('ping_server') + 2);
  assert.ok(rpcHit, 'ping_server RPC did not resolve to ping_server!');
  assert.equal(rpcHit.symbol.name, 'ping_server!');

  // Platform module members Lyn.str and State.use! resolve to platform/*.roc
  const lynStr = resolveAt(index, pagePath, text, text.indexOf('Lyn.str') + 5);
  assert.ok(lynStr && lynStr.framework, 'Lyn.str did not resolve from platform/Lyn.roc');
  assert.match(lynStr.symbol.doc, /Escape a Roc Str/);
  const stateUse = resolveAt(index, pagePath, text, text.indexOf('State.use!') + 7);
  assert.ok(stateUse && stateUse.framework, 'State.use! did not resolve from platform/State.roc');
  assert.equal(stateUse.symbol.name, 'use!');

  // Zero false-positive tag problems
  assert.deepEqual(tagProblems('lynroc', text), []);
});

// ---- Names after a module's name ----
// `page`: the open file, with @@ where a statement is put. `lyn`: files of Lyn itself. In `offers` each statement has the
// cursor ¦ and what must and must not be suggested there; in `leads` the cursor is in the name, and it leads to the line
// of a file that has the given text (null: to nothing). Some of them also have what hover says: the code and the comment.
const MODULES = {
  lynroc: {
    page: ['ui/Pages/Layout.lynroc', `# @Module(KanbanLayout)
import KanbanActions
import ForumUtil as Util
import pf.Html

# @Rpc
sign_out_user! : Str => Str
sign_out_user! = |_args| {
    @@
    Lyn.str("/login")
}
`],
    files: {
      'ui/Actions/KanbanActions.lynroc': '# @Module(KanbanActions)\n\n## What the pages of the board call.\n\n## The nth argument as text.\narg_str : Str, I64, Str, Str -> Str\narg_str = |args, at, name, other| {\n    other\n}\n\nsign_out_impl! : Str => Str\nsign_out_impl! = |_args| Lyn.str("")\n\nper_page = 20\n\n## The boxes of the board.\nBoard! : Str => Str\nBoard! = |props| {\n    <div>{props}</div>\n}\n',
      'ui/Lib/Util.lynroc': '# @Module(ForumUtil)\nqs_encode : Str -> Str\nqs_encode = |text| text\n',
      'ui/Data/Stock.lynroc': 'left! : Str => I64\nleft! = |sku| 3\n',
      'app/boot.roc': 'boot! : {} => {}\nboot! = |{}| {}\n',
    },
    lyn: { 'platform/Lyn.roc': '## The helpers of every page.\nLyn := [].{\n    ## Escapes a text.\n    str : Str -> Str\n    str = |s| s\n    query! : Str, Str => Str\n}\n', 'platform/Html.roc': 'Html := [].{\n    escape : Str -> Str\n    escape = |s| s\n}\n' },
    offers: [
      // After a module's name only the compiler's name of a component compiles: c_Board!
      ['KanbanActions.¦', ['arg_str', 'sign_out_impl!', 'per_page', 'c_Board!'], ['qs_encode', 'KanbanActions', 'Board!']],
      ['x = Lyn.str(KanbanActions.a¦)', ['arg_str'], []],
      ['x = "Hello ${KanbanActions.¦}"', ['arg_str'], []],
      ['Util.¦', ['qs_encode'], ['arg_str']],
      ['Stock.¦', ['left!'], []],
      ['Lyn.¦', ['str', 'query!'], ['escape']],
      ['Html.¦', ['escape'], []],
      ['Ka¦', ['KanbanActions', 'Util', 'Html', 'Lyn', 'Stock'], []],
      ['x = "Hello ${Ka¦}"', ['KanbanActions'], []],
    ],
    leads: [
      ['KanbanActions.arg_s¦tr(args, 0, "id", "")', 'ui/Actions/KanbanActions.lynroc', 'arg_str : ', 'arg_str : Str, I64, Str, Str -> Str arg_str = |args, at, name, other|', 'The nth argument as text.'],
      ['KanbanActions.sign_out¦_impl!({})', 'ui/Actions/KanbanActions.lynroc', 'sign_out_impl! : '],
      ['KanbanActions.per¦_page', 'ui/Actions/KanbanActions.lynroc', 'per_page = 20'],
      ['KanbanActions.c_Bo¦ard!("{}")', 'ui/Actions/KanbanActions.lynroc', 'Board! : ', 'Board! : Str => Str Board! = |props|', 'The boxes of the board.'],
      ['Kanban¦Actions.arg_str(args)', 'ui/Actions/KanbanActions.lynroc', '@Module(KanbanActions)', 'module KanbanActions', 'What the pages of the board call.'],
      ['Ut¦il.qs_encode("a")', 'ui/Lib/Util.lynroc', '@Module(ForumUtil)'],
      ['Util.qs¦_encode("a")', 'ui/Lib/Util.lynroc', 'qs_encode : '],
      ['Sto¦ck.left!("a")', 'ui/Data/Stock.lynroc', 'left! :'],
      ['L¦yn.str("a")', 'platform/Lyn.roc', 'Lyn := ', 'module Lyn', 'The helpers of every page.'],
      ['Lyn.qu¦ery!("a", "b")', 'platform/Lyn.roc', 'query! :', 'query! : Str, Str => Str', ''],
      ['KanbanActions.mis¦sing(1)', null],
    ],
  },

  lyne: {
    page: ['ui/pages/categories.lyne', `-module(forum_categories).

-page("/categories").
categories(_ReqParams) ->
    @@
    <h1>Categories</h1>.
`],
    files: {
      'ui/components/forum_ui.lyne': '-module(forum_ui).\n\n% What the pages of the forum share.\n\n-component.\navatar(Props) ->\n    <b>x</b>.\n\n% The page numbers under a list.\npagination(Page, Pages) ->\n    initial(Page).\n\ninitial(Name) -> Name.\n',
      'ui/lib/store.lyne': 'find(Id) ->\n    Id.\n',
      'src/forum_store.erl': '-module(forum_store).\n-export([threads/1,\n         category/2]).\n\n% The threads of a category.\nthreads(Slug) ->\n    rows(Slug).\n\nthreads(Slug, Page) ->\n    {Slug, Page}.\n\ncategory(Slug, #{<<"sort">> := Sort}) -> {Slug, Sort}.\n\nrows(Slug) -> [Slug].\n',
      'src/forum_job.erl': '-module(forum_job).\n-compile([export_all, nowarn_export_all]).\n\nrun(Job) -> Job.\n',
    },
    lyn: { 'src/lyn_json.erl': '-module(lyn_json).\n\n-export([encode/1]).\n\n%% Any value as JSON.\nencode(Term) ->\n    normalize(Term).\n\nnormalize(Term) -> Term.\n' },
    offers: [
      ['X = forum_store:¦,', ['threads', 'category'], ['rows', 'forum_store']],
      ['X = forum_store:th¦(1),', ['threads'], ['rows']],
      ['X = forum_ui:¦,', ['avatar', 'pagination', 'initial'], ['forum_ui']],
      ['X = store:¦,', ['find'], []],
      ['X = forum_job:¦,', ['run'], []],
      ['X = lyn_json:¦,', ['encode'], ['normalize']],
      ['X = fo¦,', ['forum_ui', 'forum_store', 'forum_job', 'store', 'lyn_json'], []],
    ],
    leads: [
      ['X = forum_store:thr¦eads(1),', 'src/forum_store.erl', 'threads(Slug) ->', 'threads(Slug)', 'The threads of a category.'],
      ['X = forum¦_store:threads(1),', 'src/forum_store.erl', '-module(forum_store)', '-module(forum_store).', ''],
      ['X = forum_ui:pagi¦nation(1, 2),', 'ui/components/forum_ui.lyne', 'pagination(Page, Pages) ->'],
      ['X = sto¦re:find(1),', 'ui/lib/store.lyne', 'find(Id) ->'],
      ['X = lyn_json:enc¦ode(1),', 'src/lyn_json.erl', 'encode(Term) ->', 'encode(Term)', 'Any value as JSON.'],
      ['X = lyn¦_json:encode(1),', 'src/lyn_json.erl', '-module(lyn_json)'],
      ['X = forum_store:ro¦ws(1),', null],
    ],
  },

  lyno: {
    page: ['ui/pages/index.lyno', `(* The board *)
open Ui.Actions

module M = Money

[@route "GET", "/"]
let Index ?(project = "SFL") () =
  @@
  <h1>Board</h1>
`],
    files: {
      'money.ml': '(* Amounts in cents *)\ntype amount = { cents : int; currency : string }\ntype kind = Paid | Owed of int\n\nlet limit = 500\n\n(* An amount as people write it. *)\nlet show ?(sign = "P") ~cents (places : int) () : string =\n  let whole = cents / 100 in\n  sign ^ string_of_int whole\n\nlet round = function 0 -> 0 | n -> n\n\nmodule Rates = struct\n  let find ~currency = 1\n  let base = "PHP"\nend\n',
      'board.ml': 'open Money\n\nlet active b = b\n',
      'ui/actions/tasks.lyno': '[@server]\nlet load_board (project : string) = Board.active project\n',
    },
    lyn: { 'lib/sql.ml': '(** The database of the app. *)\n\n(* The rows of a query. *)\nlet query sql (values : arg list) = []\n', 'lib/response.ml': 'include Http.Response\n', 'lib/http.ml': 'module Response = struct\n  let json ?(status = 200) (v : Json.t) = v\nend\n', 'lib/prelude.ml': 'module Sql = Sql\nmodule Response = Response\n' },
    offers: [
      ['let a = Money.¦ in', ['limit', 'show', 'round', 'Rates', 'Paid', 'Owed', 'cents', 'amount'], ['whole', 'find', 'active']],
      ['let a = Money.sh¦ in', ['show'], []],
      ['let a = M.¦ in', ['show', 'limit'], []],
      ['let a = Money.Rates.¦ in', ['find', 'base'], ['show']],
      ['let a = Tasks.¦ in', ['load_board'], []],
      ['let a = Sql.¦ in', ['query'], []],
      ['let a = Response.¦ in', ['json'], []],
      ['let a = Mo¦ in', ['Money', 'M', 'Tasks', 'Board', 'Sql'], []],
      ['let a = show ~cents:pro¦ in', ['project'], []],
    ],
    leads: [
      ['let a = Money.sh¦ow ~cents:5 2 () in', 'money.ml', 'let show', 'let show ?(sign = "P") ~cents (places : int) () : string =', 'An amount as people write it.'],
      ['let a = Money.lim¦it in', 'money.ml', 'let limit'],
      ['let a = Mon¦ey.limit in', 'money.ml', '(* Amounts', 'module Money', 'Amounts in cents'],
      ['let a = M.lim¦it in', 'money.ml', 'let limit'],
      ['let a = M¦.limit in', 'money.ml', '(* Amounts'],
      ['let a = Money.Ra¦tes.base in', 'money.ml', 'module Rates'],
      ['let a = Money.Rates.ba¦se in', 'money.ml', 'let base'],
      ['let a = { Money.cen¦ts = 5; currency = "PHP" } in', 'money.ml', 'type amount'],
      ['let a = Tasks.load¦_board project in', 'ui/actions/tasks.lyno', 'let load_board'],
      ['let a = Ta¦sks.load_board project in', 'ui/actions/tasks.lyno', '[@server]'],
      ['let a = Sql.que¦ry "SELECT 1" [] in', 'lib/sql.ml', 'let query', 'let query sql (values : arg list) =', 'The rows of a query.'],
      ['let a = Response.js¦on Json.Null in', 'lib/http.ml', 'let json'],
    ],
  },

  lyngl: {
    page: ['ui/pages/index.lyngl', `module shop/pages

import app/store
import app/money as cash
import lyn/json.{type JVal, JStr}
import shop/components.{CoMakerCheck}

pub fn Index() {
  @@
  return (<h1>Shop</h1>)
}
`],
    files: {
      'src/app/store.gleam': '//// The products of the shop.\n\nimport app/money\n\n/// A product by its id.\npub fn find(id: Int) -> Result(Product, Nil) {\n  row(id)\n}\n\nfn row(id: Int) { Error(Nil) }\n\npub fn delete(id: Int) -> Nil { Nil }\n\npub const limit = 20\n\npub type Product {\n  Product(name: String)\n  Gone\n}\n',
      'src/app/money.gleam': 'pub fn show(cents: Int) -> String { "" }\n',
      'ui/components/check.lyngl': 'module shop/components\n\n// Whether somebody may vouch.\npub fn CoMakerCheck() {\n  return (<b>x</b>)\n}\n',
      'ui/components/stat.lyngl': 'module shop/components\n\npub fn Stat(label) {\n  return (<b>{label}</b>)\n}\n',
    },
    lyn: { 'src/lyn/json.gleam': '//// JSON.\n\npub type JVal {\n  JNull\n  JStr(String)\n}\n\n/// A text of an object.\npub fn get_str(v: JVal, key: String) -> String { walk(v) }\n\nfn walk(v: JVal) { "" }\n', 'src/lyn/db.gleam': 'pub fn connect(dsn: String) -> Nil { Nil }\n' },
    offers: [
      ['let a = store.¦', ['find', 'delete', 'limit', 'Product', 'Gone'], ['row', 'show']],
      ['let a = store.fi¦(1)', ['find'], ['row']],
      ['let a = cash.¦', ['show'], ['find']],
      ['let a = json.¦', ['get_str', 'JNull', 'JStr'], ['walk']],
      ['let a = money.¦', [], ['show']], // it is imported under another name
      ['let a = db.¦', [], ['connect']], // it isn't imported
      ['let a = st¦', ['store', 'cash', 'json', 'JVal', 'JStr', 'CoMakerCheck'], ['money', 'db']],
      ['let store = 3\n  store.¦', [], ['find']],
      ['list.map(rows, fn(store) { store.¦ })', [], ['find']],
    ],
    leads: [
      ['store.fi¦nd(1)', 'src/app/store.gleam', 'pub fn find', 'pub fn find(id: Int) -> Result(Product, Nil)', 'A product by its id.'],
      ['sto¦re.find(1)', 'src/app/store.gleam', '//// The products', 'module app/store', 'The products of the shop.'],
      ['cash.sh¦ow(1)', 'src/app/money.gleam', 'pub fn show'],
      ['ca¦sh.show(1)', 'src/app/money.gleam', 'pub fn show'],
      ['json.get¦_str(v, "a")', 'src/lyn/json.gleam', 'pub fn get_str'],
      ['js¦on.get_str(v, "a")', 'src/lyn/json.gleam', '//// JSON', 'module lyn/json', 'JSON.'],
      ['JS¦tr("a")', 'src/lyn/json.gleam', 'JStr(String)'],
      ['CoMaker¦Check()', 'ui/components/check.lyngl', 'pub fn CoMakerCheck'],
      ['store.r¦ow(1)', null],
      ['let store = 3\n  st¦ore.find(1)', 'ui/pages/index.lyngl', 'let store = 3'],
    ],
  },

  lyncpp: {
    page: ['ui/pages/Store.lyncpp', `#include "shop.hpp"

namespace Db = lyn::Db;
using namespace shop::actions;

namespace shop::pages {

lyn::Node Store() {
    @@
    return (<h1>Shop</h1>);
}

}
`],
    files: {
      'shop.hpp': '#pragma once\n\nnamespace shop {\n\nstruct Order { int id; };\n\n// The orders of a member.\nstd::vector<Order> orders(int64_t member, bool open = true);\nint count();\n\nnamespace money {\ninline std::string peso(double amount) { return ""; }\n}\n\n}\n',
      'shop.cpp': '#include "shop.hpp"\n\nnamespace shop {\n\nnamespace {\nint cached() { return 1; }\n}\n\nstatic int hidden() { return 2; }\n\nstd::vector<Order> orders(int64_t member, bool open) {\n    return {};\n}\n\n}\n',
      'ui/actions/Actions.lyncpp': 'namespace shop::actions {\n\n// @Server\nbool place_order(int64_t id) { return true; }\n\n}\n',
    },
    lyn: { 'include/lyn/lyn.hpp': 'namespace lyn {\nclass Node {};\nnamespace Db {\n// The rows of a query.\nJson query(const std::string &sql, const Json &values = {});\n}\nnamespace rt {\n/* state(first): what a page keeps */\ntemplate <class T> T state(T first) { return first; }\n}\nnamespace detail { int secret(); }\n}\n' },
    offers: [
      ['auto a = shop::¦;', ['orders', 'count', 'Order', 'money', 'actions'], ['peso', 'cached', 'hidden', 'place_order']],
      ['auto a = shop::or¦;', ['orders'], []],
      ['auto a = shop::money::¦;', ['peso'], ['orders']],
      ['auto a = money::¦;', ['peso'], []],
      ['auto a = shop::actions::¦;', ['place_order'], []],
      ['auto a = Db::¦;', ['query'], []],
      ['auto a = lyn::¦;', ['Db', 'state', 'Node'], ['query', 'secret']],
      ['auto a = lyn::Db::¦;', ['query'], []],
      ['auto a = ::lyn::¦;', ['Db'], []],
      ['auto a = sh¦;', ['shop', 'lyn', 'Db', 'money', 'place_order'], []],
      ['namespace m = shop::money;\n    auto a = m::¦;', ['peso'], []],
    ],
    leads: [
      ['auto a = shop::ord¦ers(1);', 'shop.cpp', 'std::vector<Order> orders', 'std::vector<Order> orders(int64_t member, bool open)', 'The orders of a member.'],
      ['auto a = shop::money::pe¦so(1);', 'shop.hpp', 'peso(double'],
      ['auto a = shop::mon¦ey::peso(1);', 'shop.hpp', 'namespace money', 'namespace shop::money', ''],
      ['auto a = Db::que¦ry("");', 'include/lyn/lyn.hpp', 'Json query'],
      ['auto a = D¦b::query("");', 'include/lyn/lyn.hpp', 'namespace Db'],
      ['auto a = lyn::sta¦te(0);', 'include/lyn/lyn.hpp', 'T state(T first)', 'auto x = lyn::state(first)', 'A value that the browser may change'],
      ['auto a = ly¦n::state(0);', 'include/lyn/lyn.hpp', 'namespace lyn'],
      ['auto a = shop::actions::place¦_order(1);', 'ui/actions/Actions.lyncpp', 'bool place_order'],
      ['namespace m = shop::money;\n    auto a = m::pe¦so(1);', 'shop.hpp', 'peso(double'],
    ],
  },

  lynrs: {
    page: ['ui/pages/orders.lynrs', `use crate::bootstrap::{store, typed};
use crate::money as cash;
use std::collections::HashMap;

pub fn Orders(req: &Request) -> Node {
    @@
    return <h1>Orders</h1>;
}
`],
    files: {
      'bootstrap.rs': '//! What the pages and the tests share.\nuse crate::money;\n\n/// The data of the shop.\npub fn store() -> &\'static Store { secret() }\npub fn typed<T, D: From<T>>(value: T) -> D { value.into() }\nfn secret() -> &\'static Store { todo!() }\n\npub struct Store { rows: Vec<i64> }\n\nimpl Store {\n    /// Opens the file.\n    pub fn open(path: &str) -> Store { Store { rows: vec![] } }\n    fn load(&self) {}\n}\n\npub mod limits {\n    pub const MOST: i64 = 5;\n    fn inner() {}\n    pub mod deep {}\n}\nmod kept {}\n\npub struct Limit;\nimpl Limit {\n    pub const MOST: i64 = 9;\n    const LEAST: i64 = 1;\n}\n',
      'money.rs': 'pub fn peso(cents: i64) -> String { String::new() }\npub(crate) const SIGN: &str = "P";\nfn round(x: f64) -> f64 { x }\n',
    },
    lyn: { 'src/lib.rs': 'pub mod native;\npub mod json;\npub use json::Json;\n', 'src/json.rs': '/// A JSON value.\npub enum Json { Null, Str(String) }\nimpl Json {\n    /// An empty object.\n    pub fn object() -> Json { Json::Null }\n    fn write(&self) {}\n}\npub(crate) fn hash() {}\npub fn parse() {}\n#[cfg(test)]\nmod tests {\n    fn numbers() {}\n}\n', 'src/native/mod.rs': 'pub mod rt;\n', 'src/native/rt.rs': 'pub mod prelude {\n    pub use super::{state, Page};\n    pub use crate::json::Json;\n}\npub fn state<T>(first: T) -> T { first }\npub struct Page;\nimpl Page {\n    /// The title of the page.\n    pub fn title(text: &str) {}\n}\n' },
    offers: [
      ['let a = crate::bootstrap::¦;', ['store', 'typed', 'Store', 'limits'], ['secret', 'open', 'peso']],
      ['let a = crate::money::¦;', ['peso', 'SIGN'], ['round']],
      ['let a = cash::¦;', ['peso'], ['round']],
      ['let a = crate::bootstrap::Store::¦;', ['open'], ['load', 'store']],
      ['let a = crate::bootstrap::limits::¦;', ['MOST'], ['inner']],
      ['let a = crate::bootstrap::Limit::¦;', ['MOST'], ['LEAST']],
      ['let a = lyn::json::¦;', ['Json', 'parse'], ['tests', 'hash']],
      ['let a = crate::bootstrap::limits::¦;', ['MOST', 'deep'], ['inner']],
      ['let a = crate::bootstrap::¦;', ['limits'], ['kept']],
      ['let a = crate::¦;', ['bootstrap', 'money'], ['lyn', 'crate', 'pages']],
      ['use crate::{bootstrap::store, mo¦};', ['money', 'bootstrap'], ['lyn']],
      ['use crate::money::{¦};', ['peso', 'SIGN'], ['round']],
      ['Page::¦;', ['title'], []],
      ['let a = Json::¦;', ['object', 'Null', 'Str'], ['write']],
      ['let a = std::¦;', [], ['bootstrap', 'peso']],
      ['let a = P¦;', ['Page', 'Json', 'cash', 'store'], ['pages', 'orders']],
    ],
    leads: [
      ['let a = crate::bootstrap::sto¦re();', 'bootstrap.rs', 'pub fn store', "pub fn store() -> &'static Store", 'The data of the shop.'],
      ['let a = crate::boot¦strap::store();', 'bootstrap.rs', '//! What the pages', 'mod bootstrap', 'What the pages and the tests share.'],
      ['let a = cash::pe¦so(1);', 'money.rs', 'pub fn peso'],
      ['let a = ca¦sh::peso(1);', 'money.rs', 'pub fn peso'],
      ['let a = crate::bootstrap::Store::op¦en("a");', 'bootstrap.rs', 'pub fn open'],
      ['let a = crate::bootstrap::lim¦its::MOST;', 'bootstrap.rs', 'pub mod limits'],
      ['Page::ti¦tle("a");', 'src/native/rt.rs', 'pub fn title', 'pub fn title(text: &str)', 'The title of the page.'],
      ['Pa¦ge::title("a");', 'src/native/rt.rs', 'pub struct Page'],
      ['let a = Json::obj¦ect();', 'src/json.rs', 'pub fn object'],
      ['let a = lyn::Json::Nu¦ll;', 'src/json.rs', 'Null, Str'],
      ['let a = cash::rou¦nd(1.0);', null],
    ],
  },

  lynt: {
    page: ['ui/pages/index.lynt', `namespace eval app::shop::pages {
    proc ShopIndex {{sort "name"}} {
        @@
        return (<h1>Shop</h1>)
    }
}
`],
    files: {
      'bootstrap.tcl': '# The shop\'s database.\nnamespace eval ::app::shop {\n    variable data_dir ""\n\n    # The products, sorted.\n    proc products {{sort name} {limit 20}} {\n        set rows [::lyn::db::query "SELECT * FROM products" {}]\n        return $rows\n    }\n\n    proc delete {id} { uplevel #0 [list unset $id] }\n}\n\n# How many are left.\nproc ::app::shop::stock::left {sku} { return 0 }\n',
      'ui/actions/cart.lynt': 'namespace eval app::shop {\n    # @Server\n    proc add_to_cart {id:int {amount:int 1}} { return 1 }\n}\n',
    },
    lyn: { 'lib/lyn/json.tcl': '# JSON.\n\nnamespace eval ::lyn::json {\n    variable tag\n\n    # A text as JSON.\n    proc jstr {text} { return $text }\n}\n', 'lib/lyn/db.tcl': 'namespace eval ::lyn::db {\n    proc query {sql {params {}}} { return {} }\n}\n' },
    offers: [
      ['set a [::app::shop::¦]', ['products', 'delete', 'add_to_cart', 'data_dir', 'stock', 'pages'], ['left', '::app::shop::stock::left', 'ShopIndex']],
      ['set a [::app::shop::pro¦]', ['products'], []],
      ['set a "[::app::shop::pro¦]"', ['products'], []],
      ['set a [::app::shop::stock::¦]', ['left'], []],
      ['set a [app::shop::¦]', ['products'], []],
      ['set a [::lyn::json::¦]', ['jstr'], ['query']],
      ['set a [::lyn::¦]', ['json', 'db'], ['jstr']],
      ['set a [::¦]', ['app', 'lyn'], []],
      ['set a [ap¦]', ['app', 'lyn'], []],
    ],
    leads: [
      ['set a [::app::shop::prod¦ucts name]', 'bootstrap.tcl', 'proc products', 'proc products {{sort name} {limit 20}}', 'The products, sorted.'],
      ['set a [::app::sh¦op::products name]', 'bootstrap.tcl', 'namespace eval ::app::shop', 'namespace eval ::app::shop', "The shop's database."],
      ['set a [::app::shop::add_to¦_cart 1]', 'ui/actions/cart.lynt', 'proc add_to_cart'],
      ['set a [::app::shop::stock::le¦ft x]', 'bootstrap.tcl', 'proc ::app::shop::stock::left'],
      ['set a [::lyn::json::js¦tr x]', 'lib/lyn/json.tcl', 'proc jstr', 'proc jstr {text}', 'A text as JSON.'],
      ['set a "x [::lyn::json::js¦tr x]"', 'lib/lyn/json.tcl', 'proc jstr'],
      ['set a [::lyn::js¦on::jstr x]', 'lib/lyn/json.tcl', 'namespace eval ::lyn::json'],
    ],
  },

  lynpy: {
    page: ['ui/pages/index.lynpy', `from __future__ import annotations
import shop_store as store
import lib.money
from lib import dates
from lib.money import peso as show
from lyn.db import Db

def Index(limit=5):
    @@
    return (<h1>Shop</h1>)
`],
    files: {
      'shop_store.py': '"""The products of the shop."""\n\nLIMIT = 20\n\n\nclass Product:\n    def price(self):\n        return 1\n\n\ndef find(sku, limit=5):\n    """A product by its code."""\n    return _row(sku)\n\n\ndef _row(sku):\n    return None\n',
      'lib/__init__.py': '',
      'lib/money.py': 'def peso(amount):\n    return str(amount)\n',
      'lib/dates.py': 'def today():\n    return ""\n',
      'catalog.py': 'def pages():\n    return []\n',
    },
    lyn: { 'lyn/__init__.py': '"""Lyn."""\n', 'lyn/db.py': 'class Db:\n    @staticmethod\n    def execute(sql, params=()):\n        """Runs one statement."""\n        return []\n\n    @staticmethod\n    def _run(sql):\n        return []\n' },
    offers: [
      ['a = store.¦', ['find', 'LIMIT', 'Product'], ['_row', 'peso', 'price']],
      ['a = store.fi¦("x")', ['find'], []],
      ['a = lib.money.¦', ['peso'], ['today']],
      ['a = lib.¦', ['money', 'dates'], ['peso']],
      ['a = dates.¦', ['today'], []],
      ['a = Db.¦', ['execute'], ['_run']],
      ['a = catalog.¦', [], ['pages']], // it isn't imported
      ['catalog = load()\n    a = catalog.¦', [], ['pages']],
      ['a = st¦', ['store', 'lib', 'dates', 'show', 'Db'], []],
      ['store = load()\n    a = store.¦', [], ['find']],
    ],
    leads: [
      ['a = store.fi¦nd("x")', 'shop_store.py', 'def find', 'def find(sku, limit=5)', 'A product by its code.'],
      ['a = sto¦re.find("x")', 'shop_store.py', '"""The products', 'module shop_store', 'The products of the shop.'],
      ['a = lib.money.pe¦so(1)', 'lib/money.py', 'def peso'],
      ['a = lib.mon¦ey.peso(1)', 'lib/money.py', 'def peso'],
      ['a = dates.to¦day()', 'lib/dates.py', 'def today'],
      ['a = sh¦ow(1)', 'lib/money.py', 'def peso'],
      ['a = Db.exe¦cute("")', 'lyn/db.py', 'def execute'],
      ['a = catalog.pa¦ges()', null],
      ['store = load()\n    a = store.fi¦nd("x")', null],
      ['store = load()\n    a = st¦ore.find("x")', 'ui/pages/index.lynpy', 'store = load()'],
    ],
  },

  lynd: {
    page: ['ui/Pages/Index.lynd', `import 'dart:math' as math;
import 'package:lyn_dart/lyn_dart.dart';
import '../../lib/money.dart' as money;
import 'package:shop/store.dart' as store;

LynNode Index({String sort = 'name', int limit = 20}) {
  @@
  return (<h1>Shop</h1>);
}
`],
    files: {
      'lib/money.dart': '// Amounts in cents.\nlibrary;\n\n/// An amount as people write it.\nString peso(int cents) => _pad(cents);\nString _pad(int cents) => "";\nconst sign = "P";\n',
      'lib/store.dart': 'export \'src/product.dart\';\n\nvoid save(String name) {}\n',
      'lib/src/product.dart': 'class Product {\n  String get title => "";\n}\nProduct find(int id) => Product();\n',
    },
    lyn: { 'lib/src/db/db.dart': 'class Db {\n  static List<Map<String, dynamic>> select(String sql, [List<dynamic> values = const []]) => [];\n  static void register(String name, bool Function() open, {bool isDefault = false}) {}\n  static void _log(String sql) {}\n}\n' },
    offers: [
      ['final a = money.¦;', ['peso', 'sign'], ['_pad', 'find']],
      ['final a = money.pe¦(1);', ['peso'], []],
      ['final a = store.¦;', ['save', 'Product', 'find'], ['peso']],
      ['final a = math.¦;', [], ['peso', 'find']],
      ['final a = Db.¦;', ['select', 'register'], ['_log', 'Function']],
      ['final a = mo¦;', ['money', 'store', 'sort', 'limit'], []],
      ['final money = 3;\n  final a = money.¦;', [], ['peso']],
    ],
    leads: [
      ['final a = money.pe¦so(1);', 'lib/money.dart', 'String peso', 'String peso(int cents)', 'An amount as people write it.'],
      ['final a = mon¦ey.peso(1);', 'lib/money.dart', '// Amounts', "library 'money.dart'", 'Amounts in cents.'],
      ['final a = store.fi¦nd(1);', 'lib/src/product.dart', 'Product find'],
      ['final a = Db.sel¦ect("");', 'lib/src/db/db.dart', 'select('],
      ['final a = Db.reg¦ister("a", open);', 'lib/src/db/db.dart', 'register('],
      ['final a = li¦mit;', 'ui/Pages/Index.lynd', 'LynNode Index('],
      ['final money = 3;\n  final a = mon¦ey.peso(1);', 'ui/Pages/Index.lynd', 'final money = 3;'],
    ],
  },

  lynpa: {
    page: ['ui/Pages/Categories.lynpa', `uses forum_format, forum_data, lyn_types;

// @Page('/categories')
function Categories(props: TLynVal): TLynNode;
var
  tree: TLynVal;
begin
  @@
  Result := (<h1>Categories</h1>);
end;
`],
    files: {
      'ui/Data/forum.lynpa': "// @Unit('forum_data')\nuses forum_format;\n\nconst\n  PER_PAGE = 15;\n\n// The categories as a tree.\nfunction CategoryTree(viewer: TLynVal): TLynVal;\nbegin\n  Result := LynNull;\nend;\n",
      'src/forum_format.pas': 'unit forum_format;\n\n{$mode objfpc}{$H+}\n\ninterface\n\nuses SysUtils;\n\nconst\n  Sign = \'P\';\n\n// The title of a page.\nfunction PageTitle(const Name: string): string;\n\nimplementation\n\nfunction Trimmed(const Name: string): string;\nbegin\n  Result := Trim(Name);\nend;\n\nfunction PageTitle(const Name: string): string;\nbegin\n  Result := Trimmed(Name);\nend;\n\nend.\n',
      'ui/Lib/Stock.lynpa': 'function Left(sku: string): Integer;\nbegin\n  Result := 3;\nend;\n',
    },
    lyn: { 'src/Runtime/lyn_types.pas': 'unit lyn_types;\n\ninterface\n\n// A text as a value.\nfunction LynStr(const S: AnsiString): Integer;\n\nimplementation\n\nfunction LynStr(const S: AnsiString): Integer;\nbegin\n  Result := 0;\nend;\n\nend.\n' },
    offers: [
      ['tree := forum_format.¦;', ['PageTitle'], ['Trimmed', 'CategoryTree']],
      ['tree := forum_data.¦;', ['CategoryTree'], []],
      ['tree := Forum_Data.cat¦;', ['CategoryTree'], []],
      ['tree := lp_ui_lib_stock.¦;', ['Left'], []],
      ['tree := lyn_types.¦;', ['LynStr'], []],
      ['tree := fo¦;', ['forum_format', 'forum_data', 'lyn_types', 'tree'], ['lp_ui_lib_stock']],
    ],
    leads: [
      ['tree := forum_data.Category¦Tree(props);', 'ui/Data/forum.lynpa', 'function CategoryTree', 'function CategoryTree(viewer: TLynVal): TLynVal', 'The categories as a tree.'],
      ['tree := forum¦_data.CategoryTree(props);', 'ui/Data/forum.lynpa', "@Unit('forum_data')", 'unit forum_data;', ''],
      ['tree := forum_format.pageti¦tle(props);', 'src/forum_format.pas', 'function PageTitle(const Name: string): string;\nbegin'],
      ['tree := forum¦_format.PageTitle(props);', 'src/forum_format.pas', 'unit forum_format'],
      ['tree := lyn_types.Lyn¦Str(\'a\');', 'src/Runtime/lyn_types.pas', 'function LynStr(const S: AnsiString): Integer;\nbegin'],
      ['tree := forum_format.trim¦med(props);', null],
    ],
  },

  lyng: {
    page: ['ui/components/board.lyng', `package components

import (
	"strings"

	"github.com/lynjsx/lyn-go/lyn"
	mail "github.com/lynjsx/lyn-go/src/mail"

	store "coop/data"
	"coop/ui/lib"
)

func Board(title string) lyn.Node {
	@@
	return (<h1>Board</h1>)
}
`],
    files: {
      'go.mod': 'module coop\n\ngo 1.24\n',
      'data/store.go': 'package data\n\n// Members gives everybody.\nfunc Members(open bool) []Member { return rows() }\nfunc rows() []Member { return nil }\n\nconst (\n\tMost = 5\n\tleast = 1\n)\n\ntype Member struct {\n\tID int\n}\n\ntype Render func(Member) string\n\nfunc (m *Member) Name() string { return "" }\n',
      'data/store_test.go': 'package data\n\nfunc TestMembers(t *testing.T) {}\n',
      'ui/lib/format.go': '// Package lib is what the pages share.\npackage lib\n\nfunc Money(n int) string { return "" }\n',
      'ui/lib/auth.go': 'package lib\n\nfunc Require() bool { return true }\n',
    },
    lyn: { 'lyn/node.go': 'package lyn\n\n// Map makes a node of every item.\nfunc Map(items []string) Node { return nil }\n', 'src/mail/mail.go': 'package mail\n\n// Send sends one mail.\nfunc Send(to string) error { return nil }\n' },
    offers: [
      ['a := store.¦', ['Members', 'Most', 'Member', 'Render'], ['rows', 'least', 'TestMembers', 'Name']],
      ['a := store.Me¦(true)', ['Members'], []],
      ['a := lib.¦', ['Money', 'Require'], ['Members']],
      ['a := lyn.¦', ['Map'], ['Send']],
      ['a := mail.¦', ['Send'], []],
      ['a := st¦', ['store', 'lib', 'lyn', 'mail', 'title'], ['data']],
      ['store := title\n\ta := store.¦', [], ['Members']],
    ],
    leads: [
      ['a := store.Mem¦bers(true)', 'data/store.go', 'func Members', 'func Members(open bool) []Member', 'Members gives everybody.'],
      ['a := sto¦re.Members(true)', 'data/store.go', 'package data'],
      ['a := lib.Mon¦ey(1)', 'ui/lib/format.go', 'func Money'],
      ['a := li¦b.Require()', 'ui/lib/format.go', 'package lib', 'package lib', 'Package lib is what the pages share.'],
      ['a := ma¦il.Send("a")', 'src/mail/mail.go', 'package mail'],
      ['a := mail.Se¦nd("a")', 'src/mail/mail.go', 'func Send'],
      ['store := title\n\ta := sto¦re.Members(true)', 'ui/components/board.lyng', 'store := title'],
      ['a := store.ro¦ws()', null],
    ],
  },
};

/** The files in a folder of their own. */
function folder(files) {
  const root = newFolder();
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), text);
  }
  return root;
}

/** The project of a language in MODULES. `at(statement)`: the page with the statement in it, without its ¦, and where that was. */
function shop(langId) {
  const { page: [name, body], files, lyn } = MODULES[langId];
  const root = folder(files);
  const own = folder(lyn);
  const file = path.join(root, name);
  return {
    index: new ProjectIndex(langId, root, own),
    file,
    root,
    lyn: own,
    at(statement) {
      const marked = body.replace('@@', () => statement);
      const at = marked.indexOf('¦');
      return [marked.slice(0, at) + marked.slice(at + 1), at];
    },
    text: (f, page) => (f === name ? page : files[f] ?? lyn[f]),
  };
}

for (const [langId, { offers, leads }] of Object.entries(MODULES)) {
  test(`${langId}: what is suggested after a module's name, and the names of modules`, () => {
    const p = shop(langId);
    for (const [statement, has, hasNot] of offers) {
      const names = completeAt(p.index, p.file, ...p.at(statement)).items.map((s) => s.name);
      assert.deepEqual(has.filter((n) => !names.includes(n)), [], `not suggested at ${statement}: ${names.slice(0, 30).join(' ')}`);
      assert.deepEqual(hasNot.filter((n) => names.includes(n)), [], `suggested at ${statement}`);
      assert.equal(new Set(names).size, names.length);
    }
  });

  test(`${langId}: a name after a module's name and the module itself lead to their declarations`, () => {
    const p = shop(langId);
    for (const [statement, file, line, code, comment] of leads) {
      const [text, at] = p.at(statement);
      const hit = resolveAt(p.index, p.file, text, at);
      if (!file) { assert.equal(hit, null, `${statement} leads to ${hit && hit.symbol.file}`); continue; }
      assert.ok(hit, `${statement} leads nowhere`);
      const source = p.text(file, text);
      const place = `${hit.symbol.file}:${hit.symbol.line + 1}`;
      assert.ok(hit.symbol.file.endsWith(`/${file}`), `${statement} leads to ${place}`);
      assert.equal(hit.symbol.line, lineOf(source, source.indexOf(line)), `${statement} leads to ${place}`);
      assert.equal(hit.framework, file in MODULES[langId].lyn);
      const shown = describe(p.index.file(hit.symbol.file, file === MODULES[langId].page[0] ? text : undefined), hit.symbol);
      assert.ok(shown.trim());
      if (code) assert.deepEqual([shown, hit.symbol.doc], [code, comment], statement);
    }
  });
}

// ---- In every language: the members of classes and variables, and plain names ----
// Nearly all of this worked before the index knew modules. The same as in MODULES, with the page's name in front.
const KEPT = {
  lyn: {
    page: ['ui/Pages/Index.lyn', '<?php\nfunction Index(CoopStore $store): mixed {\n    @@\n    return (<h1>Shop</h1>);\n}\n'],
    files: { 'src/CoopStore.php': '<?php\nfinal class CoopStore {\n    public const MOST = 5;\n    private array $rows = [];\n    /** A member by its id. */\n    public static function find(int $id): ?array { return self::load($id); }\n    public function all(): array { return $this->rows; }\n}\n', 'src/helpers.php': '<?php\nfunction peso(float $n): string { return ""; }\n' },
    offers: [['$a = CoopStore::¦;', ['find', 'all', 'MOST'], ['peso']], ['$a = $store->¦;', ['all', 'find'], ['peso']], ['$b = new CoopStore(); $b->¦;', ['all'], []], ['$a = pe¦;', ['peso', 'CoopStore'], []]],
    leads: [['$a = CoopStore::fi¦nd(1);', 'src/CoopStore.php', 'public static function find'], ['$a = $store->al¦l();', 'src/CoopStore.php', 'public function all'], ['$a = Coop¦Store::find(1);', 'src/CoopStore.php', 'final class CoopStore']],
  },
  lyng: {
    page: ['data/store_page.go', 'package data\n\nfunc (s *Store) Report(limit int) string {\n\t@@\n\treturn ""\n}\n'],
    files: { 'data/store.go': 'package data\n\ntype Store struct {\n\trows []int\n}\n\n// Find gives one row.\nfunc (s *Store) Find(id int) int { return 0 }\n\nfunc open() *Store { return nil }\n', 'mail/mail.go': 'package mail\n\nfunc Send() {}\n' },
    offers: [['a := mail.¦', ['Send'], []], ['a := op¦', ['open', 'Store', 'limit'], ['Send']]],
    leads: [['a := s.Fi¦nd(1)', 'data/store.go', 'func (s *Store) Find'], ['a := op¦en()', 'data/store.go', 'func open'], ['a := mail.Se¦nd()', 'mail/mail.go', 'func Send']],
  },
  lynr: {
    page: ['ui/Pages/index.lynr', 'def Index(limit: 5)\n  @@\n  return (<h1>Shop</h1>)\nend\n'],
    files: { 'lib/coop_store.rb': 'class CoopStore\n  MOST = 5\n\n  # A member by its id.\n  def self.find(id)\n    nil\n  end\n\n  def all = []\nend\n\nmodule Money\n  def self.peso(n)\n    n\n  end\nend\n' },
    offers: [['a = CoopStore.¦', ['find', 'all'], ['peso']], ['store = CoopStore.new\n  a = store.¦', ['all', 'find'], ['peso']], ['a = Money.¦', ['peso'], ['find']], ['a = Co¦', ['CoopStore', 'Money', 'limit'], ['peso']]],
    leads: [['a = CoopStore.fi¦nd(1)', 'lib/coop_store.rb', 'def self.find'], ['a = Mon¦ey.peso(1)', 'lib/coop_store.rb', 'module Money'], ['a = Money.pe¦so(1)', 'lib/coop_store.rb', 'def self.peso']],
  },
  lynp: {
    page: ['ui/Pages/Index.lynp', 'sub Index($props) {\n    @@\n    return (<h1>Shop</h1>);\n}\n'],
    files: { 'lib/Coop/Store.pm': 'package Coop::Store;\n\nour $MOST = 5;\n\n# A member by its id.\nsub find($class, $id) {\n    return undef;\n}\n\nsub _load { return 1 }\n\n1;\n', 'lib/Coop/Money.pm': 'package Coop::Money;\n\nsub peso($n) { return $n }\n\n1;\n' },
    offers: [['my $a = Coop::Store->¦;', ['find'], ['peso']], ['my $a = Coop::Money::¦;', ['peso'], ['find']], ['my $s = Coop::Store->new; my $a = $s->¦;', ['find'], ['peso']]],
    leads: [['my $a = Coop::Store->fi¦nd(1);', 'lib/Coop/Store.pm', 'sub find'], ['my $a = Coop::Sto¦re->find(1);', 'lib/Coop/Store.pm', 'package Coop::Store'], ['my $a = Coop::Money::pe¦so(1);', 'lib/Coop/Money.pm', 'sub peso']],
  },
  lynpy: {
    page: ['ui/pages/index.lynpy', 'from coop_store import CoopStore\n\ndef Index(limit=5):\n    @@\n    return (<h1>Shop</h1>)\n'],
    files: { 'coop_store.py': 'class CoopStore:\n    MOST = 5\n\n    @classmethod\n    def find(cls, id):\n        """A member by its id."""\n        return cls.all()\n\n    def all(self):\n        return []\n\n\ndef peso(n):\n    return n\n' },
    offers: [['a = CoopStore.¦', ['find', 'all'], ['peso']], ['store = CoopStore()\n    a = store.¦', ['find', 'all'], ['peso']], ['a = Co¦', ['CoopStore', 'limit'], []]],
    leads: [['a = CoopStore.fi¦nd(1)', 'coop_store.py', 'def find'], ['a = Coop¦Store.find(1)', 'coop_store.py', 'class CoopStore']],
  },
  lynj: {
    page: ['ui/Pages/Index.lynj', 'public class Index {\n    public static Node Index(CoopStore store) {\n        @@\n        return (<h1>Shop</h1>);\n    }\n}\n'],
    files: { 'src/CoopStore.java': 'package coop;\n\npublic final class CoopStore {\n    public static final int MOST = 5;\n\n    /** A member by its id. */\n    public static Member find(long id) { return null; }\n\n    public List<Member> all() { return List.of(); }\n}\n', 'src/Money.java': 'package coop;\n\npublic class Money {\n    public static String peso(double n) { return ""; }\n}\n' },
    offers: [['var a = CoopStore.¦;', ['find', 'all', 'MOST'], ['peso']], ['var a = store.¦;', ['find', 'all'], ['peso']], ['CoopStore other = new CoopStore(); var a = other.¦;', ['all'], ['peso']], ['var a = Mo¦;', ['Money', 'CoopStore'], []]],
    leads: [['var a = CoopStore.fi¦nd(1);', 'src/CoopStore.java', 'public static Member find'], ['var a = store.al¦l();', 'src/CoopStore.java', 'public List<Member> all'], ['var a = Mon¦ey.peso(1);', 'src/Money.java', 'public class Money']],
  },
  lyncs: {
    page: ['ui/Pages/Index.lyncs', 'public static class Pages {\n    public static Node Index(CoopStore store) {\n        @@\n        return (<h1>Shop</h1>);\n    }\n}\n'],
    files: { 'CoopStore.cs': 'namespace Coop;\n\npublic sealed class CoopStore\n{\n    public int Count { get; set; }\n\n    /// <summary>A member by its id.</summary>\n    public static Member? Find(long id) { return null; }\n}\n\npublic static class Money\n{\n    public static string Peso(decimal n) => $"{n}";\n}\n' },
    offers: [['var a = CoopStore.¦;', ['Find', 'Count'], ['Peso']], ['var a = store.¦;', ['Find', 'Count'], []], ['var a = Mo¦;', ['Money', 'CoopStore', 'store'], []]],
    leads: [['var a = CoopStore.Fi¦nd(1);', 'CoopStore.cs', 'public static Member? Find'], ['var a = Mon¦ey.Peso(1);', 'CoopStore.cs', 'public static class Money']],
  },
  lynl: {
    page: ['ui/Pages/index.lynl', 'local store = require("lib.coop_store")\nlocal money = require("lib.money")\n\nfunction Index(props)\n  @@\n  return (<h1>Shop</h1>)\nend\n'],
    files: { 'lib/coop_store.lua': 'local Store = {}\n\n-- A member by its id.\nfunction Store.find(id)\n  return nil\nend\n\nfunction Store:all()\n  return {}\nend\n\nreturn Store\n', 'lib/money/init.lua': 'local M = {}\nfunction M.peso(n) return n end\nreturn M\n' },
    offers: [['local a = store.¦', ['find', 'all'], ['peso']], ['local a = money.¦', ['peso'], ['find']], ['local a = Store.¦', ['find', 'all'], []], ['local a = st¦', ['store', 'money', 'props'], []]],
    leads: [['local a = store.fi¦nd(1)', 'lib/coop_store.lua', 'function Store.find'], ['local a = money.pe¦so(1)', 'lib/money/init.lua', 'function M.peso'], ['local a = sto¦re.find(1)', 'ui/Pages/index.lynl', 'local store = require']],
  },
  lynz: {
    page: ['ui/pages/index.lynz', 'const store = @import("../../src/coop_store.zig");\nconst lyn = @import("lyn");\n\npub fn Index(req: *Request) Node {\n    @@\n    return (<h1>Shop</h1>);\n}\n'],
    files: { 'src/coop_store.zig': '/// The members.\npub const Store = struct {\n    rows: []u8,\n};\n\n/// A member by its id.\npub fn find(id: i64) ?Member {\n    return null;\n}\n\npub const most = 5;\n' },
    offers: [['const a = store.¦;', ['find', 'most', 'Store'], []], ['const a = st¦;', ['store', 'lyn', 'req'], []]],
    leads: [['const a = store.fi¦nd(1);', 'src/coop_store.zig', 'pub fn find'], ['const a = sto¦re.find(1);', 'ui/pages/index.lynz', 'const store = @import']],
  },
  lynrs: {
    page: ['ui/pages/index.lynrs', 'pub fn Index(db: &Db) -> Node {\n    @@\n    return <h1>Shop</h1>;\n}\n'],
    files: { 'store.rs': 'pub struct Store {}\n\npub trait Finds {\n    /// A member by its id.\n    fn find(&self, id: i64) -> Option<Member>;\n}\n\npub fn peso(n: f64) -> String { String::new() }\n' },
    offers: [['let a = Finds::¦;', ['find'], ['peso']], ['let a = pe¦;', ['peso', 'Store', 'db'], []]],
    leads: [['let a = Finds::fi¦nd(&s, 1);', 'store.rs', 'fn find'], ['let a = pe¦so(1.0);', 'store.rs', 'pub fn peso'], ['let a: Sto¦re = x;', 'store.rs', 'pub struct Store']],
  },
  lynd: {
    page: ['ui/Pages/Index.lynd', 'LynNode Index(CoopStore store) {\n  @@\n  return (<h1>Shop</h1>);\n}\n'],
    files: { 'lib/coop_store.dart': 'class CoopStore {\n  static const most = 5;\n\n  /// A member by its id.\n  static Member? find(int id) => null;\n\n  List<Member> all() => [];\n}\n\nString peso(num n) => "";\n' },
    offers: [['final a = CoopStore.¦;', ['find', 'all'], ['peso']], ['final a = store.¦;', ['find', 'all'], ['peso']], ['final other = CoopStore(); final a = other.¦;', ['all'], []], ['final a = pe¦;', ['peso', 'CoopStore', 'store'], []]],
    leads: [['final a = CoopStore.fi¦nd(1);', 'lib/coop_store.dart', 'static Member? find'], ['final a = Coop¦Store.find(1);', 'lib/coop_store.dart', 'class CoopStore']],
  },
  lynx: {
    page: ['ui/pages/index.lynx', 'defmodule Coop.Pages do\n  defcomponent Index(limit \\\\ 5) do\n    @@\n    ~X"<h1>Shop</h1>"\n  end\nend\n'],
    files: { 'lib/coop_store.ex': 'defmodule CoopStore do\n  # A member by its id.\n  def find(id) do\n    load(id)\n  end\n\n  defp load(id), do: id\nend\n', 'lib/coop/money.ex': 'defmodule Coop.Money do\n  def peso(n), do: n\nend\n' },
    offers: [['a = CoopStore.¦', ['find'], ['peso']], ['a = Coop.Money.¦', ['peso'], ['find']]],
    leads: [['a = CoopStore.fi¦nd(1)', 'lib/coop_store.ex', 'def find'], ['a = Coop¦Store.find(1)', 'lib/coop_store.ex', 'defmodule CoopStore'], ['a = Coop.Money.pe¦so(1)', 'lib/coop/money.ex', 'def peso']],
  },
  lyne: {
    page: ['ui/pages/index.lyne', '-module(shop_index).\n\n-page("/").\nindex(Params) ->\n    @@\n    <h1>Shop</h1>.\n\ntotal(Rows) -> length(Rows).\n'],
    files: { 'src/shop.erl': '-module(shop).\n-export([find/1]).\n\nfind(Id) -> Id.\n' },
    offers: [['X = to¦,', ['total', 'Params'], []]],
    leads: [['X = to¦tal([]),', 'ui/pages/index.lyne', 'total(Rows) ->'], ['X = Para¦ms,', 'ui/pages/index.lyne', 'index(Params) ->']],
  },
  lyno: {
    page: ['ui/pages/index.lyno', 'let Index () =\n  @@\n  <h1>Shop</h1>\n'],
    files: { 'coop_store.ml': 'type member = { id : int }\n\nlet find id = None\n\nmodule Money = struct\n  let peso n = ""\nend\n' },
    offers: [['let a = fi¦ in', ['find', 'member', 'Money'], []]],
    leads: [['let a = fi¦nd 1 in', 'coop_store.ml', 'let find'], ['let a = Mon¦ey.peso 1 in', 'coop_store.ml', 'module Money']],
  },
  lyncb: {
    page: ['ui/pages/index.lyncb', 'IDENTIFICATION DIVISION.\nPROGRAM-ID. Index.\nDATA DIVISION.\nWORKING-STORAGE SECTION.\n01 WS-TOTAL PIC 9(5).\nPROCEDURE DIVISION.\n    @@\n    RETURN (<h1>Shop</h1>).\nEND PROGRAM Index.\n'],
    files: { 'src/store.cob': 'IDENTIFICATION DIVISION.\nPROGRAM-ID. find-member.\nPROCEDURE DIVISION.\n    GOBACK.\nEND PROGRAM find-member.\n' },
    offers: [['MOVE 1 TO WS¦.', ['WS-TOTAL'], []], ['CALL fi¦.', ['find-member'], []]],
    leads: [['MOVE 1 TO WS-TO¦TAL.', 'ui/pages/index.lyncb', '01 WS-TOTAL'], ['CALL find-mem¦ber.', 'src/store.cob', 'PROGRAM-ID. find-member']],
  },
  lyns: {
    page: ['ui/Pages/Index.lyns', 'func Index(store: CoopStore) -> Node {\n    @@\n    return (<h1>Shop</h1>)\n}\n'],
    files: { 'Sources/CoopStore.swift': 'public final class CoopStore {\n    /// A member by its id.\n    public static func find(_ id: Int) -> Member? { return nil }\n    func all() -> [Member] { return [] }\n}\n\nenum Money {\n    static func peso(_ n: Double) -> String { return "" }\n}\n' },
    offers: [['let a = CoopStore.¦', ['find', 'all'], ['peso']], ['let a = store.¦', ['find', 'all'], []], ['let a = Money.¦', ['peso'], ['find']], ['let a = Co¦', ['CoopStore', 'Money', 'store'], []]],
    leads: [['let a = CoopStore.fi¦nd(1)', 'Sources/CoopStore.swift', 'public static func find'], ['let a = Mon¦ey.peso(1)', 'Sources/CoopStore.swift', 'enum Money']],
  },
  lynt: {
    page: ['ui/pages/index.lynt', 'namespace eval app::shop::pages {\n    proc total {rows} { return 0 }\n\n    proc Index {{limit 5}} {\n        @@\n        return (<h1>Shop</h1>)\n    }\n}\n'],
    files: { 'bootstrap.tcl': 'namespace eval ::app::shop {\n    proc find {id} { return $id }\n}\n' },
    offers: [['set a [to¦]', ['total', 'find', 'limit'], []]],
    leads: [['set a [to¦tal {}]', 'ui/pages/index.lynt', 'proc total'], ['set a $li¦mit', 'ui/pages/index.lynt', 'proc Index']],
  },
  lyngl: {
    page: ['ui/pages/index.lyngl', 'module shop/pages\n\npub fn Index(limit: Int) {\n  @@\n  return (<h1>Shop</h1>)\n}\n\nfn total(rows) { 0 }\n'],
    files: { 'src/shop/store.gleam': 'pub type Member {\n  Member(id: Int)\n}\n\npub fn find(id: Int) { id }\n' },
    offers: [['let a = to¦', ['total', 'limit', 'Member'], []]],
    leads: [['let a = to¦tal([])', 'ui/pages/index.lyngl', 'fn total'], ['let a: Mem¦ber = x', 'src/shop/store.gleam', 'pub type Member']],
  },
  lync: {
    page: ['ui/pages/index.lync', '#include "store.h"\n\nLynNode *Index(LynReqCtx *ctx, int limit) {\n    @@\n    return (<h1>Shop</h1>);\n}\n'],
    files: { 'store.h': '#define MOST_ROWS 5\n\ntypedef struct Member { int id; } Member;\n\n/* A member by its id. */\nMember *store_find(int id);\n' },
    offers: [['int a = sto¦;', ['store_find', 'Member', 'limit'], []]],
    leads: [['Member *a = store_fi¦nd(1);', 'store.h', 'Member *store_find'], ['int a = li¦mit;', 'ui/pages/index.lync', 'LynNode *Index']],
  },
  lyncpp: {
    page: ['ui/pages/index.lyncpp', '#include "store.hpp"\n\nlyn::Node Index(const Store &store) {\n    @@\n    return (<h1>Shop</h1>);\n}\n'],
    files: { 'store.hpp': '#pragma once\n\nclass Store {\npublic:\n    // A member by its id.\n    static Member find(int64_t id);\n    std::vector<Member> all() const;\n};\n\nstd::string peso(double n);\n' },
    offers: [['auto a = Store::¦;', ['find', 'all'], ['peso']], ['auto a = store.¦;', ['find', 'all'], ['peso']], ['auto a = pe¦;', ['peso', 'Store', 'store'], []]],
    leads: [['auto a = Store::fi¦nd(1);', 'store.hpp', 'static Member find'], ['auto a = store.al¦l();', 'store.hpp', 'std::vector<Member> all'], ['auto a = Sto¦re::find(1);', 'store.hpp', 'class Store']],
  },
  lynpa: {
    page: ['ui/Pages/Index.lynpa', 'function Index(props: TLynVal): TLynNode;\nvar\n  store: TStore;\nbegin\n  @@\n  Result := (<h1>Shop</h1>);\nend;\n'],
    files: { 'src/store.pas': 'unit store;\n\ninterface\n\ntype\n  TStore = class\n    // A member by its id.\n    function Find(id: Integer): string;\n    procedure Save;\n  end;\n\nfunction Peso(n: Double): string;\n\nimplementation\n\nend.\n' },
    offers: [['a := TStore.¦;', ['Find', 'Save'], ['Peso']], ['a := Pe¦;', ['Peso', 'TStore', 'props'], []]],
    leads: [['a := TStore.Fi¦nd(1);', 'src/store.pas', 'function Find'], ['a := Pe¦so(1);', 'src/store.pas', 'function Peso'], ['a := pro¦ps;', 'ui/Pages/Index.lynpa', 'function Index']],
  },
  lynroc: {
    page: ['ui/Pages/Index.lynroc', 'index_page : LynNode => LynNode\nIndex = |props| {\n    @@\n    <h1>Shop</h1>\n}\n\ntotal = |rows| rows\n'],
    files: { 'app/Store.roc': 'Store := [].{\n    ## A member by its id.\n    find = |id| id\n    most = 5\n}\n\npeso = |n| n\n' },
    offers: [['a = Store.¦', ['find', 'most'], ['peso']], ['a = to¦', ['total', 'Store', 'props'], []]],
    leads: [['a = Store.fi¦nd(1)', 'app/Store.roc', 'find = '], ['a = Sto¦re.find(1)', 'app/Store.roc', 'Store := '], ['a = to¦tal([])', 'ui/Pages/Index.lynroc', 'total = ']],
  },
  lynmojo: {
    page: ['ui/Pages/index.lynmojo', 'from store import Store\n\n@page("/")\ndef index(props: LynVal) -> String:\n    var shop = Store()\n    @@\n    return (<h1>Shop</h1>)\n\ndef total(rows: Int) -> Int:\n    return 0\n'],
    files: { 'app/store.mojo': 'struct Store:\n    var most: Int\n\n    # A member by its id.\n    def find(self, id: Int) -> Int:\n        return id\n\ndef peso(n: Int) -> String:\n    return ""\n' },
    offers: [['var a = shop.¦', ['find', 'most'], ['peso']], ['var a = to¦', ['total', 'Store', 'props', 'shop'], []]],
    leads: [['var a = shop.fi¦nd(1)', 'app/store.mojo', 'def find'], ['var a = Sto¦re()', 'app/store.mojo', 'struct Store'], ['var a = to¦tal(1)', 'ui/Pages/index.lynmojo', 'def total']],
  },
};

test('every language has the members of classes and variables, and plain names', () => {
  assert.deepEqual(Object.keys(KEPT).sort(), Object.keys(SPECS).sort());
  for (const [langId, { page: [name, body], files, offers, leads }] of Object.entries(KEPT)) {
    const root = folder(files);
    const project = new ProjectIndex(langId, root);
    const file = path.join(root, name);
    const ask = (statement, answer) => {
      const marked = body.replace('@@', () => statement);
      const at = marked.indexOf('¦');
      const text = marked.slice(0, at) + marked.slice(at + 1);
      return [answer(project, file, text, at), text];
    };
    for (const [statement, has, hasNot] of offers) {
      const names = ask(statement, completeAt)[0].items.map((s) => s.name);
      assert.deepEqual(has.filter((n) => !names.includes(n)), [], `${langId}: not suggested at ${statement}: ${names.slice(0, 30).join(' ')}`);
      assert.deepEqual(hasNot.filter((n) => names.includes(n)), [], `${langId}: suggested at ${statement}`);
    }
    for (const [statement, target, line] of leads) {
      const [hit, text] = ask(statement, resolveAt);
      assert.ok(hit, `${langId}: ${statement} leads nowhere`);
      const source = target === name ? text : files[target];
      const place = `${hit.symbol.file}:${hit.symbol.line + 1}`;
      assert.ok(hit.symbol.file.endsWith(`/${target}`), `${langId}: ${statement} leads to ${place}`);
      assert.equal(hit.symbol.line, lineOf(source, source.indexOf(line)), `${langId}: ${statement} leads to ${place}`);
    }
  }
});

// ---- What changes is seen at the next question ----

/** Names suggested at the ¦ in a file's text; `others`: the text of other open editors. */
function suggested(project, file, marked, others) {
  const at = marked.indexOf('¦');
  return completeAt(project, file, marked.slice(0, at) + marked.slice(at + 1), at, others).items.map((s) => s.name);
}

test('a change on disk, a new file, a file that is gone and an open editor are seen at the next question', () => {
  const ERLANG = (name, ...functions) => `-module(${name}).\n-export([${functions.map((f) => `${f}/1`).join(', ')}]).\n\n${functions.map((f) => `${f}(X) -> X.\n`).join('\n')}`;
  const root = folder({ 'src/shop.erl': ERLANG('shop', 'find'), 'src/deep/old.erl': ERLANG('old', 'gone') });
  const own = folder({ 'src/lyn_json.erl': ERLANG('lyn_json', 'encode') });
  const project = new ProjectIndex('lyne', root, own);
  const page = path.join(root, 'ui/pages/index.lyne');
  const at = (name) => suggested(project, page, `-module(shop_index).\n\nindex(Params) ->\n    X = ${name}:¦,\n    <b>x</b>.\n`);
  const write = (dir, name, text, later) => {
    fs.writeFileSync(path.join(dir, name), text);
    if (later) fs.utimesSync(path.join(dir, name), new Date(), new Date(Date.now() + later));
  };
  assert.deepEqual(at('shop'), ['find']);
  assert.deepEqual(at('lyn_json'), ['encode']);
  assert.deepEqual(at('old'), ['gone']);

  write(root, 'src/shop.erl', ERLANG('shop', 'find', 'save')); // longer: the time of the file may be the same
  assert.deepEqual(at('shop'), ['find', 'save']);
  write(root, 'src/shop.erl', ERLANG('shop', 'find', 'give'), 5000); // as long as before, but written later
  assert.deepEqual(at('shop'), ['find', 'give']);
  write(own, 'src/lyn_json.erl', ERLANG('lyn_json', 'encode', 'decode'));
  assert.deepEqual(at('lyn_json'), ['encode', 'decode']);

  assert.deepEqual(at('stock'), []);
  write(root, 'src/stock.erl', ERLANG('stock', 'left'));
  fs.utimesSync(path.join(root, 'src'), new Date(), new Date(Date.now() + 5000));
  assert.deepEqual(at('stock'), ['left']);
  fs.rmSync(path.join(root, 'src/deep/old.erl'));
  assert.deepEqual(at('old'), []);

  // An open editor goes before the file on disk, also for a file that was never saved
  const open = new Map([[path.join(root, 'src/shop.erl'), ERLANG('shop', 'typed')], [path.join(root, 'src/fresh.erl'), ERLANG('fresh', 'unsaved')]]);
  const text = (name) => `-module(shop_index).\n\nindex(Params) ->\n    X = ${name}:¦,\n    <b>x</b>.\n`;
  assert.deepEqual(suggested(project, page, text('shop'), open), ['typed']);
  assert.deepEqual(suggested(project, page, text('fresh'), open), ['unsaved']);
  open.set(path.join(root, 'src/shop.erl'), ERLANG('shop', 'typed', 'more'));
  assert.deepEqual(suggested(project, page, text('shop'), open), ['typed', 'more']);
  assert.deepEqual(at('shop'), ['find', 'give']); // the editor was closed without saving

  // The module's name can change while its file is open
  open.set(path.join(root, 'src/shop.erl'), ERLANG('market', 'typed'));
  assert.deepEqual(suggested(project, page, text('market'), open), ['typed']);
  assert.deepEqual(suggested(project, page, text('shop'), open), []);
});

test('the line that declares a constant is shown as it stands in an open editor', () => {
  const root = folder({ 'coop_store.py': 'MOST = 5\n' });
  const project = new ProjectIndex('lynpy', root);
  const store = path.join(root, 'coop_store.py');
  const text = 'from coop_store import MOST\n\ndef Index():\n    a = MOST\n    return a\n';
  const shown = (others) => {
    const { symbol } = resolveAt(project, path.join(root, 'ui/pages/index.lynpy'), text, text.lastIndexOf('MOST') + 1, others);
    return describe(project.file(store), symbol); // the file on disk, as the hover asks for it
  };
  assert.equal(shown(), 'MOST = 5');
  assert.equal(shown(new Map([[store, 'import os\n\n# The most rows on a page.\nMOST = 50\n']])), 'MOST = 50');
  assert.equal(shown(), 'MOST = 5');
});

test('the modules of Lyn are found from a program in a folder of what was built', () => {
  for (const [langId, built, file, body, statement, name] of [
    ['lynrs', 'target', 'src/json.rs', 'pub fn parse(text: &str) {}\n', 'pub fn Index() -> Node {\n    let a = lyn::json::¦;\n}\n', 'parse'],
    ['lyno', '_build/default', 'lib/sql.ml', 'let query sql = []\n', 'let Index () =\n  let a = Sql.¦ in\n  a\n', 'query'],
    ['lynz', 'zig-out', 'src/lyn.zig', 'pub fn page() void {}\n', '', ''],
  ]) {
    const own = folder({ [file]: body, [`${built}/keep.txt`]: '' });
    const root = folder({ 'lyn.json': '{}' });
    const project = new ProjectIndex(langId, root, path.join(own, ...built.split('/')));
    assert.equal(project.frameworkRoot, own);
    if (statement) assert.deepEqual(suggested(project, path.join(root, `ui/pages/index${SPECS[langId].exts[0]}`), statement), [name], langId);
  }
});

// ---- Speed ----

test('files with very long lines and strings are read in no time', () => {
  const many = (n, one) => Array.from({ length: n }, (_, i) => one(i)).join('');
  const words = (n) => many(n, (i) => `word ${i}, `);
  // Each of these took one of the patterns, or the search for the end of a string, from 2 to 10 seconds
  const texts = {
    lyne: `-module(seed).\n\nrows() ->\n    [${many(4, (i) => `{${i}, <<"${words(700)}">>},\n     `)}{}].\n\nfind(Id) ->\n    case Id of\n        {ok, Last} -> Last\n    end.\n`,
    lynx: `defmodule Seed do\n  def rows do\n    [\n${many(4, () => `      "${words(120)}",\n`)}      nil]\n  end\n\n  def find(id) do\n    case id do\n      {:ok, last} -> last\n    end\n  end\nend\n`,
    lyngl: `pub fn rows() {\n  [\n${many(4, () => `    "${words(120)}",\n`)}    ""]\n}\n\npub fn find(id) {\n  case id {\n    #(_, last) -> last\n  }\n}\n`,
    lyno: `let rows id =\n  match id with\n${many(2, (i) => `  | ${i} | ${i}0 when id <> "${words(5000)}" && true\n    -> id\n`)}  | _ -> 0\n\nlet find id =\n  match id with\n  | (_, last) -> last\n`,
    lyng: `package seed\n\nvar ids = []int{${many(12000, (i) => `id${i}, `)}0}\n\nvar rows = [][]string{\n${many(12000, (i) => `\t{"name ${i}", "a, b"},\n`)}}\n\nfunc Find() {\n\tvar (\n\t\tfirst, last string\n\t)\n}\n`,
    lynr: `TEXT = "\n${many(16000, (i) => `line ${i}\n`)}"\n\ndef find(id)\n  last = id\n  last\nend\n`,
  };
  for (const [langId, text] of Object.entries(texts)) {
    const start = process.hrtime.bigint();
    const { symbols } = indexText(langId, text);
    const took = Number(process.hrtime.bigint() - start) / 1e6;
    assert.ok(symbols.some((s) => /^find$/i.test(s.name)) && symbols.some((s) => s.name === (langId === 'lyne' ? 'Last' : 'last')), langId);
    assert.ok(took < 1500, `${langId}: ${took.toFixed(0)} ms for ${(text.length / 1024).toFixed(0)} KB`);
  }
});

test('a question in a project of 400 files takes well under 100 ms', () => {
  const functions = (one) => Array.from({ length: 12 }, (_, k) => one(k)).join('\n');
  const kinds = {
    lyne: ['src/part_#.erl', (n) => `-module(part_${n}).\n-export([${Array.from({ length: 12 }, (_, k) => `f${k}/2`).join(', ')}]).\n\n${functions((k) => `%% Says ${k}.\nf${k}(Id, Limit) ->\n    case store:find(Id, Limit) of\n        {ok, Row} -> Row;\n        {error, Why} -> Why\n    end.\n`)}`, '-module(home).\n\nindex(Params) ->\n    X = part_7:¦,\n    <b>x</b>.\n'],
    lynroc: ['ui/Lib/Part#.lynroc', (n) => `# @Module(Part${n})\n\n${functions((k) => `# Says ${k}.\nf${k} : I64, I64 -> Str\nf${k} = |id, limit| {\n    row = id + limit\n    row.to_str()\n}\n`)}`, 'Index = |props| {\n    x = Part7.¦\n    <b>x</b>\n}\n'],
    lyncpp: ['src/part_#.hpp', (n) => `#pragma once\nnamespace shop::part_${n} {\n${functions((k) => `// Says ${k}.\ninline int f${k}(int id, int limit) {\n    auto row = id + limit;\n    return row;\n}\n`)}}\n`, 'lyn::Node Index() {\n    auto x = shop::part_7::¦;\n    return (<b>x</b>);\n}\n'],
  };
  for (const [langId, [name, body, page]] of Object.entries(kinds)) {
    const root = folder(Object.fromEntries(Array.from({ length: 400 }, (_, n) => [name.replace('#', n), body(n)])));
    const project = new ProjectIndex(langId, root);
    const file = path.join(root, `ui/Pages/Index${SPECS[langId].exts[0]}`);
    const times = [];
    for (let i = 0; i < 12; i++) { // the first question reads the files, each next one comes after one more letter
      const marked = page.replace('Index', `Index${'x'.repeat(i)}`);
      const start = process.hrtime.bigint();
      const names = suggested(project, file, marked);
      times.push(Number(process.hrtime.bigint() - start) / 1e6);
      assert.equal(names.length, 12, langId);
    }
    const typical = times.slice(1).sort((a, b) => a - b)[5];
    assert.ok(typical < 100, `${langId}: ${typical.toFixed(0)} ms`);
    fs.rmSync(root, { recursive: true });
  }
});

// ---- Imports, private names and shapes of declarations ----

/** The names suggested at the ¦ in a page. */
const offered = (langId, marked, files) => complete(langId, marked, files).items.map((s) => s.name);

test('an import offers the modules there are, and what is in one', () => {
  const gleam = { 'src/app/store.gleam': 'pub fn find(id: Int) { id }\n', 'src/app/money.gleam': 'pub fn peso(n: Int) { n }\n', 'src/start.gleam': 'pub fn main() { 0 }\n' };
  assert.deepEqual(offered('lyngl', 'import app/¦\n', gleam).sort(), ['money', 'store']);
  assert.ok(offered('lyngl', 'import ¦\n', gleam).includes('app'));
  const python = { 'store.py': 'LIMIT = 5\n\ndef find(id):\n    return id\n\ndef _row(id):\n    return id\n', 'lib/__init__.py': '', 'lib/money.py': 'def peso(n):\n    return n\n' };
  assert.ok(['store', 'lib'].every((n) => offered('lynpy', 'from ¦\n', python).includes(n)));
  assert.deepEqual(offered('lynpy', 'from lib.¦\n', python), ['money']);
  assert.deepEqual(offered('lynpy', 'from store import ¦\n', python).sort(), ['LIMIT', 'find']);
  assert.deepEqual(offered('lynpy', 'from store import find, L¦\n', python).sort(), ['LIMIT', 'find']);
  assert.deepEqual(offered('lynpy', 'from lib import ¦\n', python), ['money']);
  assert.deepEqual(offered('lynpy', 'from store import (\n    find,\n    L¦\n)\n', python).sort(), ['LIMIT', 'find']);
  assert.deepEqual(offered('lynpy', 'import os, lib.¦\n', python), ['money']);
  assert.deepEqual(offered('lyngl', 'import app/store.{¦}\n', { 'src/app/store.gleam': 'pub type Row {\n  Row(id: Int)\n}\n\npub fn find(id: Int) { id }\n' }).sort(), ['Row', 'find']);
  assert.deepEqual(offered('lyngl', 'import app/store.{\n  find, type ¦\n}\n', { 'src/app/store.gleam': 'pub type Member {\n  Row(id: Int)\n}\n\npub fn find(id: Int) { id }\n' }), ['Member']);
  const roc = { 'ui/Lib/Util.lynroc': '# @Module(ForumUtil)\nesc = |text| text\n', 'ui/Pages/Layout.lynroc': 'Layout = |props| props\n' };
  assert.ok(['ForumUtil', 'Layout', 'LrUiPagesLayout'].every((n) => offered('lynroc', 'import ¦\n', roc).includes(n)));
  const pascal = { 'src/shop_store.pas': 'unit shop_store;\ninterface\nfunction Find(Id: Integer): string;\nimplementation\nend.\n', 'ui/Lib/money.lynpa': "// @Unit('shop_money')\nfunction Peso(n: Double): string;\nbegin\n  Result := '';\nend;\n" };
  assert.deepEqual(offered('lynpa', 'uses shop_store, sh¦\n', pascal).filter((n) => /^shop/.test(n)).sort(), ['shop_money', 'shop_store']);
});

test('lynpy: the dots of an import mean the folder of the file and those around it', () => {
  const root = folder({ 'shop/__init__.py': '', 'shop/store.py': 'def find(id):\n    return id\n', 'shop/lib/__init__.py': '', 'shop/lib/money.py': 'def peso(n):\n    return n\n', 'shop/lib/page.py': '' });
  const project = new ProjectIndex('lynpy', root);
  const names = (file, marked) => {
    const at = marked.indexOf('¦');
    return completeAt(project, path.join(root, file), marked.replace('¦', ''), at).items.map((s) => s.name).sort();
  };
  assert.deepEqual(names('shop/lib/page.py', 'from .¦\n'), ['money', 'page']);
  assert.deepEqual(names('shop/lib/page.py', 'from .money import ¦\n'), ['peso']);
  assert.deepEqual(names('shop/lib/page.py', 'from ..store import ¦\n'), ['find']);
  assert.deepEqual(names('shop/lib/page.py', 'from .. import ¦\n'), ['lib', 'store']);
  assert.deepEqual(names('shop/lib/__init__.py', 'from .money import ¦\n'), ['peso']);
  assert.deepEqual(names('shop/lib/page.py', 'from ..store import find\n\ndef page():\n    return find(1)\n\nfrom .money import (\n    ¦\n)\n'), ['peso']);
  const text = 'from ..store import find\nfrom . import money\n\ndef page():\n    return money.peso(find(1))\n';
  const leads = (word) => { const hit = resolveAt(project, path.join(root, 'shop/lib/page.py'), text, text.lastIndexOf(word) + 1); return hit && path.relative(root, hit.symbol.file); };
  assert.deepEqual([leads('find'), leads('money'), leads('peso')], ['shop/store.py', 'shop/lib/money.py', 'shop/lib/money.py']);
});

test('a question at the end of any line gets an answer, and soon', () => {
  const names = Array.from({ length: 26 }, (_, i) => `name${i}`);
  const starts = ['', 'import ', 'from a import ', 'from a import (', 'import a.{', 'use a::{', 'uses ', 'x = ', 'f(', '<A b={'];
  const lists = [names.join(', '), names.map((n) => `${n} as ${n}x`).join(', '), names.join('.'), names.join('::'), names.join(' | '), ''];
  const ends = ['', ' as ', '.', '::', ':', '!:', '->', '(', ' {', '?.', ';'];
  for (const langId of Object.keys(SPECS)) {
    const project = new ProjectIndex(langId, null);
    const file = path.join(path.sep, 'nowhere', `x${SPECS[langId].exts[0]}`);
    for (const start of starts) {
      for (const list of lists) {
        for (const end of ends) {
          const text = start + list + end;
          const began = process.hrtime.bigint();
          assert.ok(Array.isArray(completeAt(project, file, text, text.length).items));
          resolveAt(project, file, text, Math.max(0, text.length - 1));
          const took = Number(process.hrtime.bigint() - began) / 1e6;
          assert.ok(took < 400, `${langId}: ${took.toFixed(0)} ms at the end of ${text}`);
        }
      }
    }
  }
});

test('a folder with modules in it is suggested, and leads nowhere because it is no file', () => {
  for (const [langId, file, body, page, shown] of [
    ['lyno', 'ui/parts/money.ml', 'let peso n = ""\n', 'let Index () =\n  let a = Ui.¦Parts.§Money.peso 1 in\n  a\n', 'module Ui.Parts'],
    ['lynpy', 'ui/parts/money.py', 'def peso(n):\n    return n\n', 'import ui.parts.money\n\ndef Index():\n    return ui.¦parts.§money.peso(1)\n', 'module ui.parts'],
    ['lynrs', 'src/ui/parts/money.rs', 'pub fn peso(n: f64) {}\n', 'pub fn Index() -> Node {\n    let a = crate::ui::¦parts::§money::peso(1.0);\n}\n', 'mod parts'],
    ['lynt', 'app/money.tcl', 'proc ::app::parts::money::peso {n} { return $n }\n', 'proc Index {} {\n    set a [::app::¦parts::§money::peso 1]\n}\n', 'namespace ::app::parts'],
    ['lyngl', 'src/app/parts/money.gleam', 'pub fn peso(n) { n }\n', 'import app/¦parts/§money\n', 'module app/parts'],
  ]) {
    const root = folder({ [file]: body });
    const project = new ProjectIndex(langId, root);
    const from = path.join(root, `ui/pages/index${SPECS[langId].exts[0]}`);
    const text = page.replace(/[¦§]/g, '');
    const at = page.indexOf('¦');
    const item = completeAt(project, from, text, at).items.find((s) => /^parts$/i.test(s.name));
    assert.equal(item && item.signature, shown, langId);
    assert.equal(resolveAt(project, from, text, at + 1), null, langId);
    const hit = resolveAt(project, from, text, page.indexOf('§'));
    assert.deepEqual([hit.symbol.kind, path.relative(root, hit.symbol.file)], ['module', file], langId);
  }
});

test('a class or a local name goes before a module of the same name', () => {
  const python = { 'Cart.py': 'class Cart:\n    def total(self):\n        return 0\n\ndef helper():\n    return 0\n' };
  assert.deepEqual(offered('lynpy', 'from Cart import Cart\n\ndef P():\n    a = Cart.¦\n    return (<p>a</p>)\n', python), ['total']);
  const pascal = { 'src/tree.pas': 'unit tree;\ninterface\nfunction Leaves: Integer;\nimplementation\nfunction Leaves: Integer;\nbegin\n  Result := 1;\nend;\nend.\n' };
  const page = (vars) => `uses tree;\n\nfunction P(props: TLynVal): TLynNode;\nvar\n  ${vars}: TOther;\nbegin\n  a := tree.¦;\n  Result := (<p>a</p>);\nend;\n`;
  assert.deepEqual(offered('lynpa', page('other'), pascal), ['Leaves']);
  assert.deepEqual(offered('lynpa', page('tree'), pascal), []);
  // In `store := store.New()` the second one is still the package; from the next line on it is the variable
  const go = { 'store/store.go': 'package store\n\nfunc New() *Store { return nil }\n\ntype Store struct{}\n\nfunc (s *Store) Find(id int) string { return "" }\n' };
  const goPage = (body) => `package pages\n\nimport "shop/store"\n\nfunc P() lyn.Node {\n${body}\n\treturn (<p>{store}</p>)\n}\n`;
  assert.deepEqual(offered('lyng', goPage('\tstore := store.¦'), go), ['New', 'Store']);
  assert.ok(!offered('lyng', goPage('\tstore := store.New()\n\ta := store.¦'), go).includes('New'));
  const typed = goPage('\ta := func(store *store.Store) string { return store.¦ }');
  assert.deepEqual(offered('lyng', typed, go), ['Find']);
});

test('a word that starts right after the start of code in a string is code, one after a tag is text', () => {
  const pages = {
    lynroc: ['Page1 = |name| {\n    a = "Hi ${¦}"\n    <p>{a}</p>\n}\n', 'name'],
    lynr: ['def Page1(name)\n  a = "Hi #{¦}"\n  return <p>{a}</p>\nend\n', 'name'],
    lynd: ['LynNode Page1(String name) {\n  final a = "Hi ${¦}";\n  return <p>{a}</p>;\n}\n', 'name'],
    lynx: ['defcomponent Page1(name) do\n  a = "Hi #{¦}"\n  <p>{a}</p>\nend\n', 'name'],
    lyns: ['func Page1(name: String) -> Node {\n    let a = "Hi \\(¦)"\n    return (<p>{a}</p>)\n}\n', 'name'],
    lynpy: ['def Page1(name):\n    a = f"Hi {¦}"\n    return (<p>{a}</p>)\n', 'name'],
    lyncs: ['public static Node Page1(string name) {\n    var a = $"Hi {¦}";\n    return (<p>{a}</p>);\n}\n', 'name'],
  };
  for (const [langId, [marked, name]] of Object.entries(pages)) {
    for (const typed of ['', 'n', 'na']) assert.ok(offered(langId, marked.replace('¦', `${typed}¦`)).includes(name), `${langId}: ${typed}`);
    assert.equal(complete(langId, marked.replace('Hi ', 'Hi na¦ ')).mode, 'none', `${langId}: in the string`);
    for (const typed of ['n', 'na']) assert.equal(complete(langId, marked.replace('¦', '').replace('</p>', `${typed}¦</p>`)).mode, 'none', `${langId}: after a tag`);
  }
});

test('a function may have a name that only the code for the browser reserves', () => {
  const tcl = { 'bootstrap.tcl': 'namespace eval ::app::shop {\n    proc new {name} { return $name }\n    proc delete {id} { return $id }\n    proc catch {x} { return $x }\n}\n' };
  assert.deepEqual(offered('lynt', 'proc P {} {\n    set a [::app::shop::¦]\n}\n', tcl).sort(), ['delete', 'new']);
  const gleam = { 'src/lib/testing.gleam': 'pub fn delete(app: App, path: String) { path }\n' };
  assert.deepEqual(offered('lyngl', 'import lib/testing\n\npub fn P() {\n  let a = testing.¦\n}\n', gleam), ['delete']);
});

test('a function that is declared in one file and written in another leads to its body, with the comment of either', () => {
  const at = (langId, text, word, files) => resolve(langId, text, text.indexOf(word) + 1, files).symbol;
  const c = { 'a.h': '/* A member by its id. */\nint store_find(int id);\n', 'b.c': '#include "a.h"\n\nint store_find(int id) {\n    return id;\n}\n' };
  let s = at('lync', 'LynNode *P(LynReqCtx *ctx) {\n    int a = store_find(1);\n    return (<p>{a}</p>);\n}\n', 'store_find', c);
  assert.deepEqual([path.basename(s.file), s.line, s.doc], ['b.c', 2, 'A member by its id.']);
  const cpp = { 'a.hpp': 'namespace shop {\n// A member by its id.\nint find(int id);\nnamespace other { int find(int id) { return 0; } }\n}\n', 'b.cpp': '#include "a.hpp"\n\nint shop::count() { return 0; }\n\nnamespace shop {\nint find(int id) {\n    return id;\n}\n}\n' };
  for (const call of ['shop::find(1)', 'find(1)']) {
    s = at('lyncpp', `using namespace shop;\nlyn::Node P() {\n    int a = ${call};\n    return (<p>{a}</p>);\n}\n`, 'find', cpp);
    assert.deepEqual([path.basename(s.file), s.line, s.doc], ['b.cpp', 5, 'A member by its id.'], call);
  }
  const unit = 'unit shop;\n\ninterface\n\n// A member by its id.\nfunction Find(Id: Integer): string;\n\nimplementation\n\nfunction Hidden: string;\nbegin\n  Result := \'\';\nend;\n\nfunction Find(Id: Integer): string;\nbegin\n  Result := Hidden;\nend;\n\nend.\n';
  for (const call of ['shop.Find(1)', 'Find(1)']) {
    s = at('lynpa', `uses shop;\n\nfunction P(props: TLynVal): TLynNode;\nbegin\n  a := ${call};\n  Result := (<p>a</p>);\nend;\n`, 'Find', { 'src/shop.pas': unit });
    assert.deepEqual([s.line, s.doc, s.signature], [14, 'A member by its id.', 'function Find(Id: Integer): string'], call);
  }
});

test('lynpa: records, classes, methods, constants and variables of a unit', () => {
  const unit = `unit shop;

interface

type
  TBoard = class;

  TItem = record
    Name: string;
    Size: record W, H: Integer; end;
    function Caption: string;
  end;

  TBoard = class(TObject)
  public
    constructor Create(const Title: string);
    procedure Add(const Item: TItem);
  end;

const
  MOST = 20;
  Days: array[1..2] of string = ('Sat', 'Sun');

var
  Current, Next: TBoard;

procedure Reset;
function Total(const Item: TItem; const Def: Integer = 0): Integer;

implementation

const
  Inner = 1;

function TItem.Caption: string;
var
  Text: string;
begin
  Text := Name;
  Result := Te;
end;

procedure Reset;
begin
end;

function Total(const Item: TItem; const Def: Integer = 0): Integer;
begin
  Result := Def;
end;

end.
`;
  const files = { 'src/shop.pas': unit };
  const page = (code) => `uses shop;\n\nfunction P(props: TLynVal): TLynNode;\nvar\n  board: TBoard;\nbegin\n  ${code}\n  Result := (<p>a</p>);\nend;\n`;
  assert.deepEqual(offered('lynpa', page('a := shop.¦;'), files), ['TBoard', 'TItem', 'MOST', 'Days', 'Current', 'Next', 'Reset', 'Total']);
  assert.deepEqual(offered('lynpa', page('a := board.¦;'), files), ['Create', 'Add']);
  assert.deepEqual(offered('lynpa', page('a := TItem.¦;'), files), ['Caption']);
  assert.equal(resolve('lynpa', page('shop.Reset;'), page('shop.Reset;').indexOf('Reset') + 1, files).symbol.signature, 'procedure Reset');
  const inUnit = complete('lynpa', unit.replace('Result := Te;', 'Result := Te¦;')).items.map((s) => s.name);
  assert.ok(inUnit.includes('Text') && !inUnit.includes('Item'), inUnit.join(' '));
});

test('lyno: parameters of every shape, values, what a type is made of, and strings over several lines', () => {
  const index = indexText('lyno', `let schema = "create table a (
  name text, -- it isn't code: let x =
  <b>not a tag</b>)"

let show ?(sign = "P") ?limit ~cents ~employee:who (places : int) (a, b) () : string =
  let rest = cents in
  who
let limit : int = 5
let round = function 0 -> 0 | n -> n
let twice = fun f x -> f (f x)
let one, two = (1, 2)
type shape =
  | Circle of float
  | Square of { side : float }
type item = { mutable name : string; price : int }
exception Missing of string
let joined = List.fold_left (<>) "" ["a"]
let ( let* ) = Option.bind
`);
  const top = index.symbols.filter((s) => s.from === undefined);
  assert.deepEqual(top.filter((s) => s.kind === 'function').map((s) => s.name), ['show', 'round', 'twice']);
  for (const name of ['schema', 'limit', 'one', 'two', 'Circle', 'Square', 'side', 'name', 'price', 'Missing', 'joined']) assert.ok(top.some((s) => s.name === name && s.kind === 'field'), name);
  const show = top.find((s) => s.name === 'show');
  assert.deepEqual(index.symbols.filter((s) => s.kind === 'parameter' && s.from === show.decl).map((s) => [s.name, s.type]), [['sign', ''], ['limit', ''], ['cents', ''], ['who', ''], ['places', 'int'], ['a', ''], ['b', '']]);
  assert.equal(show.type, 'string');
  assert.deepEqual(tagProblems('lyno', index.text), []);
  // The names of a component's props are its labels
  const files = { 'ui/card.lyno': 'let Card ~title ~employee:who ?(wide = false) ~children () =\n  <b>{title}</b>\n' };
  assert.deepEqual(offered('lyno', 'let P () =\n  <Card ¦ />\n', files), ['title', 'employee', 'wide']);
  assert.deepEqual(offered('lyno', 'let P name =\n  show ~cents:na¦\n').slice(0, 1), ['name']);
});

test('lynt: where a comment, a string and a brace start', () => {
  const text = `namespace eval ::app {
    # it isn't a string
    proc run {cmd {opts {a 1}}} {
        uplevel #0 $cmd
        regexp {[^"]+} $cmd all
        if {[string match "*\\{*" $cmd]} { return "x [join {a "b"} ", "] y" }
        set braces \\{
        return "[expr {$all ? "it's" : "no"}]"
    }
    proc next args { return $args }
    variable title "a {b"
    proc last {} { return 1 }
}
proc outside {} {}
`;
  const index = indexText('lynt', text, 'app.tcl');
  assert.deepEqual(index.symbols.filter((s) => s.kind === 'function').map((s) => [s.name, lineOf(text, s.to)]), [['run', 8], ['next', 9], ['last', 11], ['outside', 13]]);
  assert.deepEqual(index.modules.filter((m) => m.name === 'app' && !m.whole).map((m) => m.members.map((s) => s.name).sort()), [['last', 'next', 'run', 'title']]);
  assert.deepEqual(index.symbols.filter((s) => s.kind === 'parameter').map((s) => s.name), ['cmd', 'opts', 'args']);
});

test('lynd: void functions, named parameters and functions that take or give functions', () => {
  const text = `void boot() { final dir = ''; }

Future<void> save(String name, {required int size, void Function(int)? onDone, bool force = false}) async {
  final path = name;
}

void Function(String) logger(String prefix, [int level = 1]) => (text) => print(text);
`;
  const index = indexText('lynd', text, 'a.dart');
  assert.deepEqual(index.symbols.filter((s) => s.kind === 'function').map((s) => s.name), ['boot', 'save', 'logger']);
  assert.deepEqual(index.symbols.filter((s) => s.kind === 'parameter').map((s) => s.name), ['name', 'size', 'onDone', 'force', 'prefix', 'level']);
  const at = text.indexOf('path') + 1;
  assert.equal(findIn(index, at, 'path').from, index.symbols.find((s) => s.name === 'save').decl);
});

test('lynx: a module by its full name, by what alias calls it, and the parts of a name', () => {
  const files = {
    'lib/store.ex': 'defmodule Coop.Store do\n  # A member by its id.\n  def find(id), do: id\nend\n',
    'lib/money.ex': 'defmodule Coop.Lib.Money do\n  def peso(n), do: n\nend\n',
    'lib/other.ex': 'defmodule Other.Store do\n  def look(id), do: id\nend\n',
  };
  const page = (code) => `defmodule Coop.Pages do\n  alias Coop.Store\n  alias Coop.Lib.{Money}\n  alias Other.Store, as: Second\n\n  def index(id) do\n    ${code}\n  end\nend\n`;
  const names = (code) => offered('lynx', page(code), files);
  assert.ok(['Store', 'Money', 'Second', 'Coop.Lib.Money'].every((n) => names('a = S¦').includes(n)));
  assert.ok(names('a = Store.¦').includes('find'));
  assert.deepEqual(names('a = Money.¦'), ['peso']);
  assert.ok(names('a = Second.¦').includes('look'));
  assert.deepEqual(names('a = Coop.¦').sort(), ['Lib', 'Pages', 'Store']);
  assert.deepEqual(names('a = Coop.Lib.¦'), ['Money']);
  const leads = (code) => { const text = page(code); const at = text.indexOf('¦'); const hit = resolve('lynx', text.replace('¦', ''), at, files); return hit && `${path.basename(hit.symbol.file)}:${hit.symbol.line + 1}`; };
  assert.equal(leads('a = Sec¦ond.look(1)'), 'other.ex:1');
  assert.equal(leads('a = Sto¦re.find(1)'), 'store.ex:1');
  assert.equal(leads('a = Coop.Lib.Mon¦ey.peso(1)'), 'money.ex:1');
  assert.equal(leads('a = Other.Sto¦re.look(1)'), 'other.ex:1');
  assert.equal(leads('a = Second.lo¦ok(1)'), 'other.ex:2');
  assert.equal(leads('a = Coop.Li¦b.Money.peso(1)'), null); // no module has that name alone
});

/** The local name that is visible at an offset. */
function findIn(index, at, name) {
  return index.symbols.find((s) => s.name === name && s.from !== undefined && s.from <= at && at <= s.to);
}

test('lyng: receivers, blocks of const, var and type, and the tests of another package', () => {
  const files = {
    'store/store.go': 'package store\n\nconst (\n\tMost, Least = 5, 1\n\tshown = 2\n)\n\ntype (\n\tMember struct {\n\t\tID int\n\t}\n\tList []Member\n)\n\nfunc (m *Member) Name() string { return "" }\nfunc (Member) Kind() string { return "" }\nfunc (l List) First() Member { return l[0] }\n',
    'store/store_test.go': 'package store\n\nfunc TestMember(t *testing.T) {}\n',
    'ui/more.lyng': 'package ui\n\nfunc (m Member) Extra() string { return m.¦ }\n',
  };
  const go = (body) => `package pages\n\nimport "shop/store"\n\nfunc P() lyn.Node {\n${body}\n\treturn (<p>x</p>)\n}\n`;
  assert.deepEqual(offered('lyng', go('\ta := store.¦'), files).sort(), ['Member', 'List', 'Most', 'Least'].sort());
  const own = `package store\n\nfunc (m *Member) Label() string {\n\treturn m.¦\n}\n`;
  assert.deepEqual(offered('lyng', own, files).sort(), ['Extra', 'Kind', 'Label', 'Name']);
});

test('lyngl: types with and without a body, and what they can be', () => {
  const text = `pub type Env =
  Dict(String, Val)

pub fn eval(e: Expr) -> Val {
  case e {
    Ok(v) -> v
    Lit(v) -> v
  }
}

pub type Pair(a, b) {
  Pair(first: a, second: b)
}

pub type Handle

pub opaque type Key {
  Key(String)
}

const secret = 5
`;
  const files = { 'src/app/lang.gleam': text };
  assert.deepEqual(offered('lyngl', 'import app/lang\n\npub fn P() {\n  let a = lang.¦\n}\n', files).sort(), ['Env', 'Handle', 'Key', 'Pair', 'eval']);
  const page = 'import app/lang\n\npub fn P() {\n  lang.eval(1)\n}\n';
  assert.equal(resolve('lyngl', page, page.indexOf('eval') + 1, files).symbol.line, 3);
});

test('strings in which a quote or a backslash means nothing', () => {
  const rust = 'const PAGE: &str = r#"\npub fn Wrong() -> Node { return (<b class="x">{y}</b>); }\n"#;\npub fn right() -> String { r"C:\\".to_string() }\npub fn last() {}\n';
  assert.deepEqual(indexText('lynrs', rust).symbols.map((s) => s.name), ['right', 'last', 'PAGE']);
  assert.deepEqual(tagProblems('lynrs', rust), []);
  const cpp = 'static const std::string SCHEMA = R"sql(\nCREATE TABLE loans (id INTEGER, note TEXT DEFAULT "a");\nCREATE INDEX b ON loans (id);\n)sql";\nint last() { return 1; }\n';
  assert.deepEqual(indexText('lyncpp', cpp, 'a.cpp').symbols.map((s) => s.name), ['last', 'SCHEMA']);
  const ocaml = 'let schema = {sql|\nlet wrong = "a\n|} still\n|sql}\nlet right = {|it\'s <b>|}\nlet last () = 1\n';
  assert.deepEqual(indexText('lyno', ocaml, 'a.ml').symbols.map((s) => s.name), ['last', 'schema', 'right']);
  assert.deepEqual(tagProblems('lyno', ocaml), []);
  const dart = "String slash() => r'\\';\nString last(String a) => \"b$a\";\n";
  assert.deepEqual(indexText('lynd', dart, 'a.dart').symbols.map((s) => s.name), ['slash', 'last', 'a']);
});

test('lynrs: functions with type parameters of any kind', () => {
  const index = indexText('lynrs', 'pub fn map<T, F: Fn(T) -> Vec<T>>(list: &[T], each: F) -> Vec<T> { vec![] }\npub async fn load<\'a>(id: &\'a str) -> i64 { 0 }\nfn plain(a: i64) {}\n', 'lib.rs');
  assert.deepEqual(index.symbols.filter((s) => s.kind === 'function').map((s) => [s.name, s.params]), [['map', 'list: &[T], each: F'], ['load', "id: &'a str"], ['plain', 'a: i64']]);
});

test('lyncpp: namespaces that are nested, in pieces, unnamed or in a macro\'s way', () => {
  const files = {
    'a.hpp': '#define API \\\n  inline\nnamespace shop::store {\ntemplate <typename T, int N = 1>\nstd::vector<T> all(const T &first);\nenum class Kind { Small, Big };\nusing Rows = std::vector<int>;\nconstexpr int MOST = 5;\nextern int counter;\n[[nodiscard]] bool open(const std::string &path = "a;b{");\n}\n',
    'b.cpp': '#include "a.hpp"\nnamespace shop {\nnamespace store {\nstatic int one() { return 1; }\nnamespace { int two() { return 2; } }\nbool open(const std::string &path) { return one() == two(); }\nvoid close() {}\n}\n}\n',
  };
  const page = 'lyn::Node P() {\n    auto a = shop::store::¦;\n    return (<p>{a}</p>);\n}\n';
  assert.deepEqual(offered('lyncpp', page, files).sort(), ['Kind', 'MOST', 'Rows', 'all', 'close', 'counter', 'open']);
});

// ---- Corners ----

/** The answers at the ¦ in a file next to others: the names suggested, and where the name leads. */
function asked(langId, marked, files = {}, name = `ui/pages/index${SPECS[langId].exts[0]}`) {
  const root = folder(files);
  const project = new ProjectIndex(langId, root);
  const at = marked.indexOf('¦');
  const text = marked.slice(0, at) + marked.slice(at + 1);
  const file = path.join(root, name);
  const hit = resolveAt(project, file, text, at);
  return {
    names: completeAt(project, file, text, at).items.map((s) => s.name),
    leads: hit && `${path.relative(root, hit.symbol.file)}:${hit.symbol.line + 1}`,
    kind: hit && hit.symbol.kind,
  };
}

test('what an object calls itself has the members of its class', () => {
  for (const [langId, text] of Object.entries({
    lyn: '<?php\nclass Store {\n    private array $rows = [];\n    public function find(int $id): ?array { return null; }\n    public function first(): ?array { return $this->@@; }\n}\nclass Other { public function away() {} }\n',
    lynr: 'class Store\n  def find(id)\n    id\n  end\n\n  def first\n    self.@@\n  end\nend\n\nclass Other\n  def away\n  end\nend\n',
    lynpy: 'class Store:\n    def find(self, id):\n        return id\n\n    def first(self):\n        return self.@@\n\n\nclass Other:\n    def away(self):\n        pass\n',
    lynj: 'public class Store {\n    public Row find(int id) { return null; }\n    public Row first() { return this.@@; }\n}\nclass Other {\n    public void away() {}\n}\n',
    lyncs: 'public class Store {\n    public Row find(int id) { return null; }\n    public Row first() { return this.@@; }\n}\npublic class Other {\n    public void away() {}\n}\n',
    lynd: 'class Store {\n  Row? find(int id) => null;\n  Row? first() {\n    return this.@@;\n  }\n}\nclass Other {\n  void away() {}\n}\n',
    lyns: 'final class Store {\n    func find(_ id: Int) -> Row? { return nil }\n    func first() -> Row? { return self.@@ }\n}\nfinal class Other {\n    func away() {}\n}\n',
    lyncpp: 'class Store {\npublic:\n    Row find(int id);\n    Row first() { return this->@@; }\n};\nclass Other {\npublic:\n    void away();\n};\n',
    lynrs: 'pub struct Store {}\nimpl Store {\n    pub fn find(&self, id: i64) -> i64 { id }\n    fn first(&self) -> i64 { self.@@ }\n}\npub struct Other {}\nimpl Other {\n    pub fn away(&self) {}\n}\n',
  })) {
    const { names } = asked(langId, text.replace('@@', '¦find'));
    assert.ok(names.includes('find') && names.includes('first') && !names.includes('away'), `${langId}: ${names.join(' ')}`);
    assert.equal(asked(langId, text.replace('@@', 'fi¦nd')).kind, 'function', langId);
  }
  // Rust: the type can call itself too
  const rust = 'pub struct Store {}\nimpl Store {\n    fn open() -> Self { Store {} }\n    pub fn start() -> Self { Self::op¦en() }\n}\n';
  assert.deepEqual(asked('lynrs', rust).leads, 'ui/pages/index.lynrs:3');
  assert.deepEqual(asked('lynrs', rust.replace('op¦en', '¦')).names, ['open', 'start']);
});

test('lynrs: what a crate shows under another name leads to where it is written', () => {
  const files = { 'src/lib.rs': 'pub mod json;\npub mod db;\npub use json::Json;\npub use db::{open as connect};\n', 'src/json.rs': 'pub enum Json {\n    Null,\n    Text(String),\n}\n', 'src/db.rs': 'pub fn open() {}\n' };
  const page = (code) => `use crate::Json;\nuse crate::connect;\n\npub fn Index() -> Node {\n    ${code}\n}\n`;
  assert.equal(asked('lynrs', page('let a: Js¦on = x;'), files).leads, 'src/json.rs:1');
  assert.equal(asked('lynrs', page('let a = Json::Te¦xt(x);'), files).leads, 'src/json.rs:3');
  assert.equal(asked('lynrs', page('conn¦ect();'), files).leads, 'src/db.rs:1');
  assert.ok(['json', 'db', 'Json', 'connect'].every((n) => asked('lynrs', page('let a = crate::¦;'), files).names.includes(n)));
});

test('names in one line, and what is never closed', () => {
  // The arms of a case on the line of its `of`
  const erlang = '-module(home).\n\nindex(Id) ->\n    case find(Id) of {ok, Row} -> Ro¦w; {error, Why} -> Why end.\n';
  assert.deepEqual([asked('lyne', erlang).kind, asked('lyne', erlang).leads], ['lambda', 'ui/pages/index.lyne:4']);
  assert.ok(['Row', 'Id'].every((n) => asked('lyne', erlang.replace('Ro¦w', '¦')).names.includes(n)));
  // A record without its end takes the names behind it, and nothing fails
  const pascal = 'unit shop;\n\ninterface\n\ntype\n  TRow = record\n    Id: Integer;\n\nfunction Find(Id: Integer): TRo¦w;\n';
  assert.equal(asked('lynpa', pascal, {}, 'shop.pas').leads, 'shop.pas:6');
  // A statement that is no declaration yet
  assert.equal(asked('lyno', 'let half @ = 1\n\nlet find id = id\n\nlet a = fi¦nd 1\n').leads, 'ui/pages/index.lyno:3');
  assert.equal(asked('lyncpp', 'namespace shop {\nint half(int a\n', {}).leads, null);
});

test('lyncpp: a macro or a condition in front of a function', () => {
  const store = 'namespace shop {\n// A member.\nLYN_EXPORT(int) find(int id);\ntemplate <typename T> requires (sizeof(T) > 4) T widest(T one);\nstatic_assert(sizeof(int) == 4);\n}\n';
  const page = (code) => `lyn::Node Index() {\n    ${code}\n    return (<b>x</b>);\n}\n`;
  assert.equal(asked('lyncpp', page('auto a = shop::fi¦nd(1);'), { 'store.hpp': store }).leads, 'store.hpp:3');
  assert.equal(asked('lyncpp', page('auto a = shop::wid¦est(1);'), { 'store.hpp': store }).leads, 'store.hpp:4');
  assert.deepEqual(asked('lyncpp', page('auto a = shop::¦;'), { 'store.hpp': store }).names, ['find', 'widest']);
});

test('lyncpp: constructors, exported classes, types with brackets and names that using brings in', () => {
  const store = `namespace shop {
class __attribute__((visibility("default"))) Failed : public std::runtime_error {
public:
    explicit Failed(const std::string &text, int status = 400) : std::runtime_error(text), status_(status) {}
    ~Failed() override;
    int status() const { return status_; }
};
class SHOP_API Shelf final : public Board {
public:
    int left(int sku) const;
};
// How to find one.
std::function<int(int)> finder(int limit) { return nullptr; }
std::map<std::string, std::vector<int>> rows;
[[nodiscard]] __attribute__((pure)) int total(int from);
}
`;
  const source = '#include "store.hpp"\nnamespace shop {\nFailed::~Failed() = default;\nShelf::Shelf(int size) : size_(size), rows_(0) {}\nint Shelf::left(int sku) const { return 0; }\n}\n';
  const files = { 'store.hpp': store, 'store.cpp': source };
  const page = (code) => `using shop::finder;\nusing shop::Failed;\n\nlyn::Node Index() {\n    ${code}\n    return (<b>x</b>);\n}\n`;
  const ask = (code) => asked('lyncpp', page(code), files);
  assert.deepEqual(ask('auto a = shop::¦;').names.sort(), ['Failed', 'Shelf', 'finder', 'rows', 'total']);
  assert.equal(ask('throw shop::Fai¦led("no");').leads, 'store.hpp:2');
  assert.equal(ask('throw Fai¦led("no");').leads, 'store.hpp:2');
  assert.equal(ask('auto a = shop::Sh¦elf(1);').leads, 'store.hpp:8');
  assert.equal(ask('auto a = find¦er(1);').leads, 'store.hpp:13');
  assert.equal(ask('auto a = shop::to¦tal(1);').leads, 'store.hpp:15');
  assert.ok(['finder', 'Failed'].every((n) => ask('auto a = ¦;').names.includes(n)));
  assert.equal(asked('lyncpp', page('').replace('using shop::finder', 'using shop::fin¦der'), files).leads, 'store.hpp:13');
  assert.equal(asked('lyncpp', page('').replace('using shop::finder', 'using sh¦op::finder'), files).leads, 'store.hpp:1');
});

test('a quote in quotes, a comment between tags and a file that is not there', () => {
  // The character '"' starts no string
  assert.equal(asked('lynrs', `pub fn Index() -> Node {\n    let quote = '"';\n    let other = qu¦ote;\n}\n`).leads, 'ui/pages/index.lynrs:2');
  assert.equal(asked('lyno', `let Index () =\n  let quote = '"' in\n  qu¦ote\n`).leads, 'ui/pages/index.lyno:2');
  const page = 'def Index(limit=5):\n    return (\n        <div>\n            <!-- <b>limit</b> {limit} -->\n            {lim¦it}\n        </div>\n    )\n';
  assert.deepEqual(tagProblems('lynpy', page.replace('¦', '')), []);
  assert.equal(asked('lynpy', page).kind, 'parameter');
  assert.equal(asked('lynpy', page.replace('¦', '').replace('{limit}', '{li¦mit}')).kind, null);
  assert.equal(new ProjectIndex('lynpy', folder({})).file(path.join(os.tmpdir(), 'lyn-not-there.py')), null);
});

test('what is in front of a word, for the hover of a language server', () => {
  const project = new ProjectIndex('lynpy', folder({}));
  const at = (marked) => { const i = marked.indexOf('¦'); return qualifierAt(project, path.join(project.root, 'index.lynpy'), marked.replace('¦', ''), i); };
  assert.deepEqual(at('def Index():\n    a = Page.ti¦tle("Shop")\n'), { word: 'title', code: true, qualifier: 'Page' });
  assert.deepEqual(at('def Index():\n    a = find(1).ti¦tle\n'), { word: 'title', code: true, qualifier: '' });
  assert.deepEqual(at('def Index():\n    a = ti¦tle\n'), { word: 'title', code: true, qualifier: null });
  assert.equal(at('def Index():\n    return (<h1>The ti¦tle</h1>)\n').code, false);
});

test('what a module has, however its lines are written', () => {
  const CASES = {
    lyng: {
      files: {
        'go.mod': 'module shop\n',
        'native/native.go': `package native

import "unsafe"

// Sum is written in assembly.
func Sum(rows []int64) int64

var last, First = 0, 1

func Fields(v any) map[string]interface{} {
	return nil
}

func Pair[K comparable, V interface{ ~[]K }](k K, v V) (K, V) {
	var left, right V
	return k, right
}

type Set[T interface{ ~int | ~string }] map[T]struct{}

var _ = unsafe.Pointer(nil)

const Limit, _, Least = 1, 2, 3
`,
      },
      page: 'package pages\n\nimport "shop/native"\n\nfunc P() lyn.Node {\n\ta := native.¦\n\treturn (<p>x</p>)\n}\n',
      names: ['Sum', 'First', 'Fields', 'Pair', 'Set', 'Limit', 'Least'],
      inside: { 'return k, ri¦ght': 15, 'Fields(v a¦ny)': null, 'return k¦, right': 14 },
    },
    lyngl: {
      files: {
        'src/native.gleam': `@external(erlang, "native", "sum")
pub fn sum(rows: List(Int)) -> Int

pub const limit = 10

pub type Connection

pub fn open(name: String) -> Connection {
  connect(name)
}

@external(erlang, "native", "connect")
fn connect(name: String) -> Connection

pub fn join(first: String, last: String) -> String {
  first
  <> last
}

pub fn end() -> Int {
  1
}
`,
      },
      page: 'import native\n\npub fn P() {\n  native.¦\n}\n',
      names: ['sum', 'limit', 'Connection', 'open', 'join', 'end'],
      inside: { 'con¦nect(name)': 13, 'connect(na¦me)': 8, '<> la¦st': 15 },
    },
    lyne: {
      files: {
        'src/shop.erl': `-module(shop).
-export([find/2, all/0]).

find(
    Id,
    Options
) when
    is_integer(Id),
    is_map(Options)
->
    {Id, Options};
find(_, _) ->
    none.

all() -> [].

other() -> [].
`,
      },
      page: '-module(home).\n\n\'Index\'() ->\n    A = shop:¦,\n    (<p>{A}</p>).\n',
      names: ['find', 'all'],
      inside: { '{Id, Opti¦ons}': 6, '{I¦d, Options}': 5, 'is_map(Opt¦ions)': 6, 'is_m¦ap(Options)': null, 'export([fi¦nd/2': 4 },
    },
    lynpy: {
      files: {
        'app/shop.py': `low, high = 1, 10
first = last = None


def find[T](rows: list[T], id: int) -> T:
    return rows[id]


class Box[T]:
    pass
`,
      },
      page: 'from app import shop\n\n\ndef Index():\n    a = shop.¦\n    return (<p>{a}</p>)\n',
      names: ['low', 'high', 'first', 'last', 'find', 'Box'],
      inside: { 'return ro¦ws[id]': 5 },
    },
    lyno: {
      files: {
        'lib/native.ml': `external sum : int -> int -> int = "native_sum"
external length : 'a array -> int = "%array_length"
let half n = n / 2
let first, last = 1, 2
`,
      },
      page: 'let index () =\n  let a = Native.¦ in\n  (<p>x</p>)\n',
      names: ['sum', 'length', 'half', 'first', 'last'],
      inside: { 'half n = n¦ / 2': 3 },
    },
    lynrs: {
      files: {
        'src/bytes.rs': `pub fn key(seed: u8) -> [u8; 32] {
    let round = 1;
    [seed ^ round; 32]
}

pub const EMPTY: [u8; 4] = [0; 4];

pub fn read<T>(row: T, other: <T as Row>::Id) -> <T as Row>::Id
where
    T: Row,
{
    row.id(other)
}

pub type Digest = [u8; 32];

type Hidden = Digest;

pub trait Row {
    type Id;
    fn id(&self, other: Self::Id) -> Self::Id;
}

pub union Bits {
    whole: u32,
}

pub fn last() {}
`,
      },
      page: 'pub fn Index() -> Node {\n    let a = crate::bytes::¦;\n    (<p>x</p>)\n}\n',
      names: ['key', 'EMPTY', 'read', 'Digest', 'Row', 'Bits', 'last'],
      inside: { 'Hidden = Dig¦est': 15, '[seed ^ ro¦und; 32]': 2, '[se¦ed ^ round; 32]': 1, 'row.id(oth¦er)': 8 },
    },
  };
  for (const [langId, { files, page, names, inside }] of Object.entries(CASES)) {
    assert.deepEqual(asked(langId, page, files).names.sort(), [...names].sort(), langId);
    const [name, text] = Object.entries(files).at(-1);
    // Each name leads to a line of that file on which it stands
    for (const n of names) {
      const { leads } = asked(langId, page.replace('¦', `${n}¦`), files);
      const [file, line] = (leads || '').split(':');
      assert.ok(file === name && new RegExp(`\\b${n}\\b`).test(text.split('\n')[line - 1]), `${langId}: ${n} leads to ${leads}`);
    }
    // The parameters and local names belong to their own function
    for (const [marked, line] of Object.entries(inside)) {
      const plain = marked.replace('¦', '');
      assert.ok(text.includes(plain), `${langId}: ${plain}`);
      assert.equal(asked(langId, text.replace(plain, () => marked), files, name).leads, line && `${name}:${line}`, `${langId}: ${marked}`);
    }
  }
});

test('a type with <> in it is no tag', () => {
  const rust = 'pub fn both<T: Row>(a: T, b: <T as Row>::Id) -> <T as Row>::Id {\n    a.id(b)\n}\n\npub fn Index() -> Node {\n    (<p>{both(1, 2)}</p>)\n}\n';
  assert.deepEqual(tagProblems('lynrs', rust), []);
  assert.equal(asked('lynrs', rust.replace('a.id(b)', 'a.id(b¦)')).leads, 'ui/pages/index.lynrs:1');
  assert.equal(asked('lynrs', rust.replace('{both', '{bo¦th')).leads, 'ui/pages/index.lynrs:1');
  // A tag of the page is one, in a list too
  const list = 'pub fn Index() -> Node {\n    let rows = vec![(1, <li>one</li>), (2, <li>two</b>)];\n    (<ul>{rows}</ul>)\n}\n';
  assert.equal(tagProblems('lynrs', list).length > 0, true);
});

test('lyng: every name of a var line has its type', () => {
  const files = { 'go.mod': 'module shop\n', 'store/store.go': 'package store\n\ntype Store struct{}\n\nfunc (s *Store) Save() error { return nil }\n' };
  const page = (line, name) => `package store\n\nfunc a() {\n\t${line}\n\t${name}.¦\n}\n`;
  assert.deepEqual(asked('lyng', page('var one Store', 'one'), files, 'store/a.lyng').names, ['Save']);
  assert.deepEqual(asked('lyng', page('var one, two *Store', 'two'), files, 'store/a.lyng').names, ['Save']);
  assert.deepEqual(asked('lyng', page('var other string', 'other'), files, 'store/a.lyng').names, []);
});

test('a component is suggested where it can be used: as a tag, in an import, and as a function where it is one', () => {
  const ocaml = { 'ui/components/card.lyno': 'let Card ~title () =\n  <b>{title}</b>\n\nlet width = 3\n' };
  assert.deepEqual(asked('lyno', 'let Index () =\n  let a = Card.¦ in\n  <b>x</b>\n', ocaml).names, ['width']);
  assert.ok(asked('lyno', 'let Index () =\n  <Ca¦ />\n', ocaml).names.includes('Card'));
  assert.equal(asked('lyno', 'let Index () =\n  <Ca¦rd title="a" />\n', ocaml).leads, 'ui/components/card.lyno:1');

  const gleam = { 'ui/components/card.lyngl': 'module shop/card\n\npub fn Card(title: String) {\n  <b>{title}</b>\n}\n\npub fn width() {\n  3\n}\n' };
  assert.deepEqual(asked('lyngl', 'import shop/card\n\npub fn Index() {\n  let a = card.¦\n  <b>x</b>\n}\n', gleam).names, ['width']);
  assert.deepEqual(asked('lyngl', 'import shop/card.{¦}\n\npub fn Index() {\n  <b>x</b>\n}\n', gleam).names.sort(), ['Card', 'width']);

  const rust = { 'ui/components/card.lynrs': 'pub fn Card(title: &str) -> Node {\n    (<b>{title}</b>)\n}\n' };
  assert.deepEqual(asked('lynrs', 'pub fn Index() -> Node {\n    crate::ui::components::card::¦\n}\n', rust).names, ['Card']);
  const cpp = { 'ui/components/Card.lyncpp': 'namespace shop {\nlyn::Node Card(std::string title) {\n    return (<b>{title}</b>);\n}\n}\n' };
  assert.deepEqual(asked('lyncpp', 'lyn::Node Index() {\n    return shop::¦;\n}\n', cpp).names, ['Card']);
  const erlang = { 'ui/components/card.lyne': '-module(card).\n\n-component.\ncard(Props) ->\n    <b>x</b>.\n' };
  assert.deepEqual(asked('lyne', '-module(home).\n\n-page("/").\nindex(_Params) ->\n    card:¦.\n', erlang).names, ['card']);
});

test('modules in modules', () => {
  const ocaml = {
    'lib/shop.ml': `module Money = struct
  let half n = n / 2

  module Round = struct
    let up n = n + 1
  end

  let both n = Round.up (half n)
end

let find id = Money.both id
`,
  };
  const page = (code) => `let Index () =\n  let a = ${code} in\n  <b>x</b>\n`;
  assert.deepEqual(asked('lyno', page('Shop.¦'), ocaml).names.sort(), ['Money', 'find']);
  assert.deepEqual(asked('lyno', page('Shop.Money.¦'), ocaml).names.sort(), ['Round', 'both', 'half']);
  assert.deepEqual(asked('lyno', page('Shop.Money.Round.¦'), ocaml).names, ['up']);
  assert.equal(asked('lyno', page('Shop.Money.Round.u¦p 1'), ocaml).leads, 'lib/shop.ml:5');
  assert.equal(asked('lyno', page('Shop.Money.Rou¦nd.up 1'), ocaml).leads, 'lib/shop.ml:4');
  assert.equal(asked('lyno', ocaml['lib/shop.ml'].replace('Round.up', 'Round.u¦p'), {}, 'lib/shop.ml').leads, 'lib/shop.ml:5');

  const tcl = {
    'lib/shop.tcl': `namespace eval ::shop {
    namespace eval money {
        proc half {n} { expr {$n / 2} }
    }
    proc money::double {n} { expr {$n * 2} }
    proc both {n} { money::half [money::double $n] }
}
`,
  };
  const lynt = (code) => `proc Index {} {\n    set a [${code}]\n    return (<b>x</b>)\n}\n`;
  assert.deepEqual(asked('lynt', lynt('::shop::¦'), tcl).names.sort(), ['both', 'money']);
  assert.deepEqual(asked('lynt', lynt('::shop::money::¦'), tcl).names.sort(), ['double', 'half']);
  assert.equal(asked('lynt', lynt('::shop::money::dou¦ble 1'), tcl).leads, 'lib/shop.tcl:5');
  assert.equal(asked('lynt', tcl['lib/shop.tcl'].replace('money::half [', 'money::ha¦lf ['), {}, 'lib/shop.tcl').leads, 'lib/shop.tcl:3');

  const rust = {
    'src/lib.rs': 'pub mod shop;\n',
    'src/shop.rs': 'pub mod money {\n    pub fn half(n: i64) -> i64 { n / 2 }\n\n    pub mod round {\n        pub struct Up {}\n        pub fn up(n: i64) -> i64 { super::half(n) + 1 }\n    }\n}\n',
  };
  const lynrs = (code) => `use crate::shop::money::round::*;\n\npub fn Index() -> Node {\n    ${code};\n    (<b>x</b>)\n}\n`;
  assert.deepEqual(asked('lynrs', lynrs('crate::shop::money::¦'), rust).names.sort(), ['half', 'round']);
  assert.deepEqual(asked('lynrs', lynrs('crate::shop::money::round::¦'), rust).names.sort(), ['Up', 'up']);
  assert.ok(asked('lynrs', lynrs('let a = ¦'), rust).names.includes('Up'));
  assert.equal(asked('lynrs', rust['src/shop.rs'].replace('super::half', 'super::ha¦lf'), rust, 'src/shop.rs').leads, 'src/shop.rs:2');
});

test('the helpers of Lyn are suggested by their bare names, and lead to its files', () => {
  for (const [langId, [name, text, page]] of Object.entries({
    lyncs: ['src/Lyn.Cs/Runtime/LynBase.cs', 'public abstract class LynBase {\n    public static object asset(string path) { return path; }\n    private static object hidden(string path) { return path; }\n}\n', 'public class Index {\n    public static LynNode Index() {\n        var a = @@;\n        return (<b>x</b>);\n    }\n}\n'],
    lynj: ['src/main/java/dev/lyn/runtime/LynBase.java', 'public abstract class LynBase {\n    public static Object asset(String path) { return path; }\n    private static Object hidden(String path) { return path; }\n}\n', 'public class Index {\n    public static Object Index() {\n        var a = @@;\n        return (<b>x</b>);\n    }\n}\n'],
    lynpy: ['lyn/runtime/helpers.py', 'def asset(path):\n    return path\n\n\ndef _hidden(path):\n    return path\n', 'def Index():\n    a = @@\n    return (<b>x</b>)\n'],
    lynr: ['lib/lyn/runtime/helpers.rb', 'def asset(path)\n  path\nend\n\ndef _hidden(path)\n  path\nend\n', 'def Index()\n  a = @@\n  return (<b>x</b>)\nend\n'],
    lynl: ['lua/lyn/runtime/helpers.lua', 'function asset(path)\n  return path\nend\n\nfunction _hidden(path)\n  return path\nend\n', 'function Index()\n  local a = @@\n  return (<b>x</b>)\nend\n'],
    lynp: ['lib/Lyn/Runtime/Helpers.pm', 'package Lyn::Runtime::Helpers;\n\nsub asset {\n    my ($path) = @_;\n    return $path;\n}\n\nsub _hidden {\n    return 1;\n}\n', 'sub Index {\n    my $a = @@;\n    return (<b>x</b>);\n}\n'],
  })) {
    const project = new ProjectIndex(langId, folder({}), folder({ [name]: text }));
    const file = path.join(project.root, `ui/pages/index${SPECS[langId].exts[0]}`);
    const names = completeAt(project, file, page.replace('@@', 'as'), page.indexOf('@@') + 2).items.map((s) => s.name);
    assert.ok(names.includes('asset') && !names.some((n) => /hidden/.test(n)), `${langId}: ${names.join(' ')}`);
    const hit = resolveAt(project, file, page.replace('@@', 'asset("a.css")'), page.indexOf('@@') + 2);
    assert.deepEqual([path.relative(project.frameworkRoot, hit.symbol.file), hit.symbol.line, hit.framework], [name, text.slice(0, text.indexOf('asset')).split('\n').length - 1, true], langId);
  }
});

test('a function on one line, or at the end of a file that is not finished', () => {
  const erlang = '-module(home).\n\nindex(Id) -> case find(Id) of {ok, Row} -> Ro¦w; {error, Why} -> Why end.\n';
  assert.equal(asked('lyne', erlang).leads, 'ui/pages/index.lyne:3');
  assert.ok(['Row', 'Id'].every((n) => asked('lyne', erlang.replace('Ro¦w', '¦')).names.includes(n)));
  assert.equal(asked('lyne', '-module(home).\n\nindex(Id) ->\n    One = 1,\n    On¦e').leads, 'ui/pages/index.lyne:4');
  assert.deepEqual(asked('lyng', 'package a\n\nimport "shop/native"\n\nfunc a() { native.¦ }\n', { 'go.mod': 'module shop\n', 'native/native.go': 'package native\n\nfunc Sum(rows []int64) int64' }).names, ['Sum']);
  assert.deepEqual(asked('lyngl', 'import native\n\npub fn a() { native.¦ }\n', { 'src/native.gleam': '@external(erlang, "native", "sum")\npub fn sum(rows: List(Int)) -> Int' }).names, ['sum']);
  // The quotes of the browser's code in a Tcl page
  const tcl = "proc Index {} {\n    set theme dark\n    return (<b class={$theme === 'dark' ? 'a b' : 'c'} title=\"it's\">{$the¦me}</b>)\n}\n";
  assert.equal(asked('lynt', tcl).leads, 'ui/pages/index.lynt:2');
  assert.deepEqual(tagProblems('lynt', tcl.replace('¦', '')), []);
});

test('a name without a module in front means the one of the nearest module', () => {
  const other = { lyno: 'let use = js¦on 1\n', lyncpp: 'int use() { return js¦on(1); }\n', lynrs: 'pub fn run() -> i64 { js¦on(1) }\n', lynt: 'proc use {} { js¦on 1 }\n' };
  for (const [langId, [name, text]] of Object.entries({
    lyno: ['lib/shop.ml', 'module A = struct\n  let json n = n\n  let a n = json n\nend\n\nmodule B = struct\n  let json n = n\n  let b n = js¦on n\nend\n\nlet text = A.json 1\n'],
    lyncpp: ['src/shop.hpp', 'namespace a {\nint json(int n) { return n; }\nint a(int n) { return json(n); }\n}\n\nnamespace b {\nint json(int n) { return n; }\nint b(int n) { return js¦on(n); }\n}\n\nint text() { return a::json(1); }\n'],
    lynrs: ['src/shop.rs', 'pub mod a {\n    pub fn json(n: i64) -> i64 { n }\n    pub fn a(n: i64) -> i64 { json(n) }\n}\n\npub mod b {\n    pub fn json(n: i64) -> i64 { n }\n    pub fn b(n: i64) -> i64 { js¦on(n) }\n}\n\npub fn text() -> i64 { a::json(1) }\n'],
    lynt: ['lib/shop.tcl', 'namespace eval a {\n    proc json {n} { return $n }\n    proc a {n} { json $n }\n}\n\nnamespace eval b {\n    proc json {n} { return $n }\n    proc b {n} { js¦on $n }\n}\n\nproc text {} { a::json 1 }\n'],
  })) {
    const here = asked(langId, text, {}, name);
    assert.equal(here.leads, `${name}:7`, langId);
    assert.ok(here.names.indexOf('json') < here.names.indexOf('text') || langId === 'lyno', langId);
    assert.ok(['json', 'b', 'text'].every((n) => here.names.includes(n)), `${langId}: ${here.names.join(' ')}`);
    // In another file no module is nearer; in OCaml the name says nothing there
    const files = { [name]: text.replace('¦', '') };
    assert.equal(asked(langId, other[langId], files, `src/other${path.extname(name)}`).leads, langId === 'lyno' ? null : `${name}:2`, langId);
  }
});

test('lyncpp: in a class its name is the class, not its constructor', () => {
  const shelf = 'struct Shelf {\n    Shelf(int size) {}\n    Shelf copy() const { return Shelf(3); }\n    int left() const;\n};\n';
  const leads = (text, name = 'shelf.hpp') => asked('lyncpp', text, { 'shelf.hpp': shelf }, name).leads;
  assert.equal(leads(shelf.replace('Shelf copy', 'She¦lf copy')), 'shelf.hpp:1');
  assert.equal(leads(shelf.replace('return Shelf', 'return She¦lf')), 'shelf.hpp:1');
  assert.equal(leads('#include "shelf.hpp"\nint Shelf::left() const { She¦lf one(1); return 1; }\n', 'shelf.cpp'), 'shelf.hpp:1');
  assert.equal(leads('#include "shelf.hpp"\nint Shelf::left() const { return co¦py().left(); }\n', 'shelf.cpp'), 'shelf.hpp:3');
});

test('lyncpp: a namespace has its own names, not those in its classes and functions', () => {
  const files = {
    'fwd.hpp': 'namespace shop {\nstruct Order;\ntemplate <class T, class F = int> T widest(T one, F two);\n}\n',
    'store.hpp': `namespace shop {
struct Order {
    struct Row { int id; };
    int sum() const;
    int twice() const { return sum() * 2; }
};
inline bool operator==(const Order &a, const Order &b) {
    const int first = a.sum();
    return first == b.sum();
}
int sum();
}
`,
    'store.cpp': '#include "store.hpp"\nnamespace shop {\nint Order::sum() const { return 1; }\nint sum() { return 2; }\n}\n',
  };
  const page = (code) => `lyn::Node Index() {\n    ${code}\n    return (<b>x</b>);\n}\n`;
  assert.deepEqual(asked('lyncpp', page('auto a = shop::¦;'), files).names.sort(), ['Order', 'sum', 'widest']);
  assert.equal(asked('lyncpp', page('shop::Ord¦er order;'), files).leads, 'store.hpp:2');
  assert.equal(asked('lyncpp', page('auto a = shop::su¦m();'), files).leads, 'store.cpp:4');
  // In a class and in its functions its own members come first
  assert.equal(asked('lyncpp', files['store.hpp'].replace('return sum() * 2', 'return su¦m() * 2'), files, 'store.hpp').leads, 'store.cpp:3');
  const more = '#include "store.hpp"\nnamespace shop {\nint Order::twice() const { return su¦m() * 2; }\nint thrice() { return sum() * 3; }\n}\n';
  assert.equal(asked('lyncpp', more, { 'store.hpp': files['store.hpp'] }, 'more.cpp').leads, 'store.hpp:4');
  assert.equal(asked('lyncpp', more.replace('su¦m', 'sum').replace('sum() * 3', 'su¦m() * 3'), { 'store.hpp': files['store.hpp'] }, 'more.cpp').leads, 'store.hpp:11');
});

test('lyno: a module that is made from another one has its names', () => {
  const files = {
    'lib/ctx.ml': '(* A value of one request. *)\nmodule Slot (T : sig type t val name : string end) = struct\n  let get () = None\n  let set x = ignore x\nend\n\ntype file = Stdlib.in_channel\n\nlet _ = print_endline ""\n',
    'lib/request.ml': 'module Current = Ctx.Slot (struct type t = int let name = "request" end)\n\nlet id () = Current.get ()\n',
  };
  const page = (code) => `let Index () =\n  let a = ${code} in\n  <b>x</b>\n`;
  assert.deepEqual(asked('lyno', page('Request.Current.¦'), files).names, ['get', 'set']);
  assert.equal(asked('lyno', page('Request.Current.se¦t 1'), files).leads, 'lib/ctx.ml:4');
  assert.equal(asked('lyno', page('Request.Curr¦ent.set 1'), files).leads, 'lib/ctx.ml:2');
  assert.deepEqual(asked('lyno', page('Ctx.¦'), files).names.sort(), ['Slot', 'file']);
});

test('lyne: strings with three quotes, and arguments that are binaries', () => {
  const files = { 'src/shop.erl': '-module(shop).\n-export([parse/2, page/0]).\n\nparse(<<Size, Rest/binary>>, Options) ->\n    {Size, Rest, Options}.\n\npage() ->\n    ~B"""\n    <a title="x">it\'s</a>\n    -export([hidden/0]).\n    hidden() -> no.\n    """.\n\nhidden() -> yes.\n' };
  const page = (code) => `-module(home).\n\n-page("/").\nindex(_Params) ->\n    ${code}.\n`;
  assert.deepEqual(asked('lyne', page('shop:¦'), files).names, ['parse', 'page']);
  assert.equal(asked('lyne', page('shop:par¦se(<<1>>, [])'), files).leads, 'src/shop.erl:4');
  assert.equal(asked('lyne', files['src/shop.erl'].replace('Rest, Options}', 'Re¦st, Options}'), {}, 'src/shop.erl').leads, null); // a name in a pattern
  assert.equal(asked('lyne', files['src/shop.erl'].replace('Rest, Options}', 'Rest, Opt¦ions}'), {}, 'src/shop.erl').leads, 'src/shop.erl:4');
});

test('lynmojo: Mojo 1.3.0 def/struct, var/comptime, parameters with imm/mut, inline def(e):, and pkg/lyn/*.mojo modules', () => {
  const fw = fs.mkdtempSync(path.join(os.tmpdir(), 'lyn-mojo-'));
  fs.mkdirSync(path.join(fw, 'pkg', 'lyn'), { recursive: true });
  fs.writeFileSync(path.join(fw, 'pkg', 'lyn', 'db.mojo'), '# Run a SQL query.\ndef query(sql: String) -> LynVal:\n    return LynVal()\n');
  fs.writeFileSync(path.join(fw, 'pkg', 'lyn', 'page.mojo'), '# Set page title.\ndef title(value: String):\n    pass\n');
  fs.writeFileSync(path.join(fw, 'pkg', 'lyn', 'val.mojo'), 'struct LynVal:\n    var raw: String\n    def get_str(self, key: String, default: String = "") -> String:\n        return default\n\n# Build JSON object.\ndef lyn_obj() -> LynVal:\n    return LynVal()\n');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lyn-intel-mojo-'));
  fs.mkdirSync(path.join(root, 'app'), { recursive: true });
  fs.writeFileSync(path.join(root, 'app', 'board_engine.mojo'), '# Current signed-in user.\ndef current_user() -> LynVal:\n    return lyn_obj()\n');
  const index = new ProjectIndex('lynmojo', root, fw);
  const pagePath = path.join(root, 'ui/Pages/index.lynmojo');
  const text = `import board_engine

def helper(mut target: LynVal, imm label: String, var tag: String) -> String:
    return label

@rpc
@public
def ping_server(message: String = "") -> LynVal:
    var out = lyn_obj()
    return out

@page("/")
def index(props: LynVal) -> String:
    page.title("SprintFlow")
    var user = board_engine.current_user()
    var rows = db.query("SELECT * FROM tasks")
    var count = state(0)
    var theme = context("theme", "light")
    var feed = live("tasks", rows)
    return (
        <section>
            <h1>{props.get_str("title", "")}</h1>
            <form onSubmit={def(ev):
                ev.preventDefault()
                count = count + 1
                var reply = ping_server(theme)
            }>
                <button type="submit">{count}</button>
            </form>
            <ul>
                {[<li key={r.get_str("id", "")}>{r.get_str("title", "")}</li> for r in feed.items()]}
            </ul>
        </section>
    )
`;
  // Parameters with a word in front (mut, imm, var) resolve to their own name
  const labelHit = resolveAt(index, pagePath, text, text.indexOf('return label') + 8);
  assert.ok(labelHit, 'imm label param did not resolve');
  assert.equal(labelHit.symbol.name, 'label');
  assert.equal(labelHit.symbol.type, 'String');

  // Contextual keyword variable `var out = ...` resolves cleanly
  const outHit = resolveAt(index, pagePath, text, text.indexOf('return out') + 8);
  assert.ok(outHit, 'var out did not resolve');
  assert.equal(outHit.symbol.name, 'out');

  // Inline def(ev): parameter resolves inside event handler
  const evHit = resolveAt(index, pagePath, text, text.indexOf('ev.preventDefault') + 1);
  assert.ok(evHit, 'inline def(ev) param did not resolve');
  assert.equal(evHit.symbol.name, 'ev');

  // @page("/") def index(...) is recognized as a component
  const indexSym = index.file(pagePath, text).symbols.find((s) => s.name === 'index');
  assert.equal(indexSym.kind, 'component');

  // Framework modules db.query, page.title, LynVal.get_str, and bare lyn_obj resolve
  const dbQuery = resolveAt(index, pagePath, text, text.indexOf('db.query') + 4);
  assert.ok(dbQuery && dbQuery.framework, 'db.query did not resolve from pkg/lyn/db.mojo');
  assert.match(dbQuery.symbol.doc, /Run a SQL query/);

  const pageTitle = resolveAt(index, pagePath, text, text.indexOf('page.title') + 6);
  assert.ok(pageTitle && pageTitle.framework, 'page.title did not resolve from pkg/lyn/page.mojo');

  const lynObj = resolveAt(index, pagePath, text, text.indexOf('lyn_obj') + 2);
  assert.ok(lynObj && lynObj.framework, 'lyn_obj did not resolve from pkg/lyn/val.mojo');

  const getStr = resolveAt(index, pagePath, text, text.indexOf('props.get_str') + 7);
  assert.ok(getStr && getStr.framework, 'props.get_str did not resolve from struct LynVal');
  assert.equal(getStr.symbol.owner, 'LynVal');

  // Cross-file project module board_engine.current_user resolves
  const curUser = resolveAt(index, pagePath, text, text.indexOf('board_engine.current_user') + 14);
  assert.ok(curUser && !curUser.framework, 'board_engine.current_user did not resolve from app/board_engine.mojo');
  assert.match(curUser.symbol.doc, /Current signed-in user/);

  // Zero false-positive tag problems
  assert.deepEqual(tagProblems('lynmojo', text), []);
});

/** A Lyn Mojo app in a folder of its own, with a small Lyn beside it. `«name»` is the declaration `¦` must lead to. */
function mojoApp(files = {}) {
  const fw = fs.mkdtempSync(path.join(os.tmpdir(), 'lyn-mojo-'));
  const lyn = {
    'val.mojo': 'struct LynVal(Copyable):\n    var raw: String\n    def get(self, key: String) -> LynVal:\n        return self\n    def get_str(self, key: String, default: String = "") -> String:\n        return default\n'
      + '    def items(self) -> List[LynVal]:\n        return []\n\ndef lyn_obj() -> LynVal:\n    return LynVal()\n',
    'state.mojo': '# A note for the authors.\ndef state(init: Int) -> Int:\n    return init\n',
    'db.mojo': '"""The database."""\n\ndef query(sql: String) -> LynVal:\n    return LynVal()\n\ndef exec(sql: String) -> Int:\n    return 0\n',
  };
  for (const [name, text] of Object.entries(lyn)) {
    fs.mkdirSync(path.join(fw, 'pkg/lyn'), { recursive: true });
    fs.writeFileSync(path.join(fw, 'pkg/lyn', name), text);
  }
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lyn-intel-mojo-'));
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), text);
  }
  const index = new ProjectIndex('lynmojo', root, fw);
  const page = path.join(root, 'ui/Pages/index.lynmojo');
  const read = (marked) => ({ at: marked.replace(/[«»]/g, '').indexOf('¦'), text: marked.replace(/[«»¦]/g, '') });
  return {
    index, page,
    /** `file:line` of what the name at ¦ stands for, or null */
    find(marked, file = page) {
      const { at, text } = read(marked);
      const hit = resolveAt(index, file, text, at);
      return hit && `${path.relative(hit.framework ? fw : root, hit.symbol.file)}:${hit.symbol.line + 1}`;
    },
    offers(marked) {
      const { at, text } = read(marked);
      return completeAt(index, page, text, at).items.map((s) => s.name);
    },
    /** The name at ¦ is found at its « », and offered when only its first letter is there. */
    right(marked) {
      const want = marked.replace('¦', '').indexOf('«');
      const { at, text } = read(marked);
      const hit = resolveAt(index, page, text, at);
      assert.ok(hit, `nothing found: ${marked}`);
      const { start } = index.file(page, text).symbols.find((s) => s.name === hit.symbol.name && s.line === hit.symbol.line && s.col === hit.symbol.col);
      assert.equal(start, want, marked);
      const { name } = hit.symbol;
      const typed = completeAt(index, page, text.slice(0, at + 1) + text.slice(at + name.length), at + 1);
      assert.ok(typed.items.some((s) => s.name === name), `not offered: ${marked}`);
    },
  };
}
const inMojo = (body, params = 'xs: List[Int]') => `def part(${params}) -> String:\n${body.replace(/^/gm, '    ')}\n    return ""\n`;

test('lynmojo: <StatusBadge /> is the component status_badge, with the attributes it reads', () => {
  const badge = '# A small label.\n@component\ndef status_badge(props: LynVal) -> String:\n    var label = props.get_str("label", "Open")\n    var big = props.get_bool("big", False)\n    return <b>{label}</b>\n';
  const app = mojoApp({ 'ui/Components/badge.lynmojo': badge });
  const page = '@page("/")\ndef index(props: LynVal) -> String:\n    return <p>MARK</p>\n';
  assert.equal(app.find(page.replace('MARK', '<Status¦Badge label="4 open" />')), 'ui/Components/badge.lynmojo:3');
  const tags = app.offers(page.replace('MARK', '<¦'));
  assert.ok(tags.includes('StatusBadge') && !tags.includes('status_badge') && !tags.includes('Index'), tags.slice(0, 4).join());
  assert.deepEqual(app.offers(page.replace('MARK', '<StatusBadge ¦ />')), ['label', 'big']);
  assert.equal(app.find(page.replace('MARK', '<status¦_badge />')), null); // a tag of its own for lynmojo
  const { tagName } = createRequire(import.meta.url)('../mojo.js');
  assert.deepEqual(['row', 'status_badge', 'k_p_i_card', 'card2', 'Row', 'statusBadge', '_x'].map(tagName), ['Row', 'StatusBadge', 'KPICard', 'Card2', '', '', '']);
});

test('lynmojo: a comprehension\'s name is known in all of its brackets, and nowhere else', () => {
  const app = mojoApp();
  app.right(inMojo('var rows = xs\nreturn <ul>{[<li>{¦x.get_str("n")}</li> for «x» in rows]}</ul>'));
  app.right(inMojo('var n = [lambda a: a, 1]\nreturn <ul>{[<li>{¦a}</li> for «a» in xs]}</ul>'));
  app.right(inMojo('return <ul>{[<li>{[<b>{¦x}</b> for «x» in y]}</li> for x in xs]}</ul>'));
  app.right(inMojo('var pairs = [(¦i, v) for («i», v) in enumerate(xs)]'));
  assert.equal(app.find(inMojo('var ys = [x for x in xs]\nprint(¦x)')), null);
  assert.ok(!app.offers(inMojo('var ys = [x for x in xs]\nprint(¦)')).includes('x'));
});

test('lynmojo: names end with their block, their handler and their lambda', () => {
  const app = mojoApp();
  app.right(inMojo('for «i» in xs:\n    print(¦i)'));
  app.right(inMojo('for «n» in xs:\n    print(¦n)'));
  app.right(inMojo('var «a» = 1\nif a:\n    var b = 2\nprint(¦a)'));
  app.right(inMojo('var «a» = 1\nif xs:\n    var a = ¦a + 1'));
  for (const gone of ['if xs:\n    var k = 1\nprint(¦k)', 'for k in xs:\n    pass\nprint(¦k)', 'try:\n    pass\nexcept k:\n    pass\nprint(¦k)',
    'return (\n    <p onClick={def(k): go(k)} onInput={def(e): go(¦k)}>x</p>\n)', 'log(\n    k="red",\n    size=¦k,\n)', 'print(¦k)\nvar k = 1']) {
    assert.equal(app.find(inMojo(gone)), null, gone);
    assert.ok(!app.offers(inMojo(gone.replace('¦k', '¦'))).includes('k'), gone);
  }
});

test('lynmojo: the ways Mojo 1.3.0 declares a name', () => {
  const app = mojoApp();
  for (const body of ['var («a», b) = two()\nprint(¦a)', 'var a, «b» = two()\nprint(¦b)', 'ref «a» = xs[0]\nprint(¦a)', 'for ref «a» in xs:\n    print(¦a)',
    'for (i, «a») in enumerate(xs):\n    print(¦a)', 'try:\n    pass\nexcept «e»:\n    print(¦e)', 'try:\n    pass\nexcept Error as «e»:\n    print(¦e)',
    'with one() as a, two() as «b»:\n    print(¦b)', 'match xs:\n    case var «other»:\n        print(¦other)', 'var f = lambda («a»: Int) -> Int: ¦a + 1',
    'var «alias» = 1\nprint(¦alias)', 'var «mut» = 1\nprint(¦mut)', 'var «first» = 1\nprint(xs[¦first:2])', 'var «total» = 1\nprint(t"{¦total} in all")',
    'comptime «N» = 4\nprint(¦N)', 'var «a»: Int\na = 1\nprint(¦a)']) app.right(inMojo(body));
  for (const params of ['imm «a»: Int', 'mut «a»: Int', 'deinit «a»: Int', 'ref [_] «a»: Int', 'xs: Dict[Int, Int], «a»: Int = 3', '*«a»: Int']) app.right(inMojo('print(¦a)', params));
  app.right('def part[«size»: Tuple[Int, Int]](a: Int):\n    print(¦size)\n');
  app.right('struct «_Point»(Copyable):\n    var x: Int\n\ndef part(p: ¦_Point):\n    pass\n');
  app.right('struct «point»:\n    var x: Int\n\ndef part(p: ¦point):\n    pass\n');
  app.right('enum «Colour»:\n    case red\n\ndef part(p: ¦Colour):\n    pass\n');
  app.right('struct Box:\n    comptime «SIZE» = 4\n    def full(self) -> Int:\n        return Self.¦SIZE\n');
});

test('lynmojo: data has the members of LynVal, everything else has not', () => {
  const app = mojoApp();
  const has = (body) => app.offers(inMojo(body, 'props: LynVal, xs: List[Int]')).includes('get_str');
  for (const body of ['var rows = db.query("x")\nrows.¦', 'props.get("a").¦', 'props["a"].¦', 'for r in props.items():\n    r.¦', 'var s = [r.¦ for r in props.items()]',
    'var s = state(lyn_obj())\ns.¦', 'var s = find(props, lambda a: a.¦)', 'var one = db.query("x")[0]\none.¦']) assert.ok(has(body), body);
  for (const body of ['var s = "text"\ns.¦', 'var n = 3\nn.¦', 'var n = db.exec("x")\nn.¦', 'var s = String(props)\ns.¦', 'props.get_str("a").¦', 'for i in range(3):\n    i.¦',
    'return <p onClick={def(e): e.¦}>x</p>', 'var n = len(props)\nn.¦', 'xs.¦']) assert.ok(!has(body), body);
  assert.equal(app.find(inMojo('for r in props.items():\n    r.get¦_str("a")', 'props: LynVal')), 'pkg/lyn/val.mojo:5');
  assert.ok(app.offers('def part() -> Ly¦:\n    pass\n').includes('LynVal'));
});

test('lynmojo: imports say which module a name is from', () => {
  const app = mojoApp({
    'app/alpha.mojo': 'def total(a: Int) -> Int:\n    return a\n',
    'app/beta.mojo': '\ndef total(a: Int) -> Int:\n    return a\n\ncomptime LIMIT = 3\n',
    'ui/Actions/actions.lynmojo': '@rpc\ndef total(a: Int) -> LynVal:\n    return lyn_obj()\n',
    'ui/Components/card.lynmojo': '\n\n\ndef info_card(props: LynVal) -> String:\n    return ""\n',
  });
  const after = (imports, use) => `${imports}\n${inMojo(use)}`;
  for (const [imports, use, where] of [
    ['from beta import total', 'tot¦al(1)', 'app/beta.mojo:2'], ['from beta import total as sum_up', 'sum¦_up(1)', 'app/beta.mojo:2'], ['from beta import (\n    LIMIT,\n    total,\n)', 'tot¦al(1)', 'app/beta.mojo:2'],
    ['import beta as b', 'b.tot¦al(1)', 'app/beta.mojo:2'], ['import alpha, beta', 'beta.tot¦al(1)', 'app/beta.mojo:2'], ['import beta', 'be¦ta.total(1)', 'app/beta.mojo:1'],
    ['', 'tot¦al(1)', 'ui/Actions/actions.lynmojo:2'], ['import lm_ui_components_card', 'lm_ui_components_card.info¦_card(x)', 'ui/Components/card.lynmojo:4'],
    ['', 'd¦b.query("x")', 'pkg/lyn/db.mojo:1'], ['', 'db.que¦ry("x")', 'pkg/lyn/db.mojo:3'],
  ]) assert.equal(app.find(after(imports, use)), where, `${imports} / ${use}`);
  assert.equal(app.find('from alpha import tot¦al\n'), 'app/alpha.mojo:1');
  for (const [imports, name] of [['from beta import LIMIT', 'LIMIT'], ['from beta import total as sum_up', 'sum_up'], ['import beta as b', 'b'], ['', 'db']]) assert.ok(app.offers(after(imports, 'print(¦)')).includes(name), name);
  assert.deepEqual(app.offers(after('import beta as b', 'b.¦')), ['total', 'LIMIT']);
});

test('lynmojo: hover shows docstrings, and parameters as Mojo writes them', () => {
  const app = mojoApp();
  const shown = (text, name) => {
    const doc = app.index.file(app.page, text);
    const s = doc.symbols.find((x) => x.name === name);
    return [describe(doc, s), s.doc || ''];
  };
  assert.deepEqual(shown('def add(\n    a: Int,\n    b: Int,\n) -> Int:\n    """\n    Adds.\n\n    Twice.\n    """\n    return a\n', 'add'), ['def add(a: Int, b: Int) -> Int', 'Adds.\n\nTwice.']);
  assert.deepEqual(shown('struct Point(Copyable):\n    """A place."""\n    var x: Int\n', 'Point'), ['struct Point(Copyable)', 'A place.']);
  assert.equal(shown('# A place.\nstruct Point:\n    var x: Int\n', 'Point')[1], 'A place.');
  assert.equal(shown('def f(props: LynVal):\n    pass\n', 'props')[0], 'props: LynVal');
});

test('lynmojo: tags after the outermost element, and } between tags', () => {
  const kinds = (markup) => tagProblems('lynmojo', `def index() -> String:\n    return (\n        ${markup}\n    )\n`).map((p) => `${p.kind} ${p.name}`);
  assert.deepEqual(kinds('<main><p>x</p></main></main>'), ['stray main']);
  assert.deepEqual(kinds('<main></main></section>'), ['stray section']);
  assert.deepEqual(kinds('<><p>x</p></></>'), ['stray ']);
  assert.deepEqual(kinds('<main></main><p>y</p>'), ['outside p']);
  assert.deepEqual(kinds('<div><p>a } b</p></div>'), []);
  assert.deepEqual(kinds('<div>{[<p>{x}</p> for x in xs]}</div>'), []);
  assert.ok(kinds('<div>{<p>x}</div>').includes('unclosed p'));
  assert.deepEqual(tagProblems('lynmojo', 'def f(a: Int, b: Int) -> Bool:\n    return a <b and b> a or a << 2 > b\n'), []);
});

test('lynmojo: a long comment after else: costs no time', () => {
  const app = mojoApp();
  const text = `if xs:\n    pass\nelse:\n${'    # some words about what happens here, which nobody has to read twice\n'.repeat(150)}    print(xs)`;
  const start = process.cpuUsage().user;
  app.index.file(app.page, inMojo(text));
  assert.ok(process.cpuUsage(undefined).user - start < 500000, 'reading 150 lines of comment took over half a second');
});

// Code that looks like a tag, or a string that seems to end early: everything after it must be read as before.
const NO_TAG = {
  lynd: ["final a = <String>['x'];", 'final b = <int>{};', 'final c = <int>{1, 2};', "final d = <String, List<int>>{'a': []};", 'final e = <Map<String, dynamic>>[];', 'final f = <Row>[];', 'final g = <Row>{};', 'final h = <void Function()>[];'],
  lyne: ['A = [$", $\', $<, ${, $%],', 'A = <<"\n  body { it\'s }\n">>,', 'A = """\n  <b> "\n  """,', 'A = ~s("),', 'A = "it\'s <b>\n  more",'],
  lynx: ['a = [?", ?\', ?{, ?#]', 'a = "it\'s <b>\n  more"', 'a = ~r/"[^"]*/', 'a = ~s(it\'s "#{b}")', "a = ~w[\" ']", 'a = b ? "c" : d'],
  lyngl: ['let a = "it\'s <b>\n  more"', 'let a = "x" <> b'],
  lyn: ["$a = <<<'HTML'\n  <p>it's {\n  HTML;", '$a = f(<<<HTML\n  <p class="$b">it\'s {$c["d"]}\n  HTML, 1);', '$a = $b <=> $c;', '$a = 1 << 2;'],
};
const MARKED = {
  lynd: 'Node P() {\n  @@\n  return (<Card>{title}</Card>);\n}\n', lyne: 'p(Props) ->\n    @@\n    <Card>{Title}</Card>.\n', lynx: 'defcomponent p(assigns) do\n  @@\n  <Card>{title}</Card>\nend\n',
  lyngl: 'pub fn p() {\n  @@\n  return (<Card>{title}</Card>)\n}\n', lyn: 'function P(): mixed {\n    @@\n    return (<Card>{$title}</Card>);\n}\n',
};
for (const [id, list] of Object.entries(NO_TAG)) {
  test(`${id}: lists of types, characters and long strings are no markup, and what follows them is read`, () => {
    for (const code of list) {
      const text = MARKED[id].replace('@@', () => code);
      assert.deepEqual(scan(id, text).tags.map((t) => t.name), ['Card'], text);
      assert.deepEqual(tagProblems(id, text), [], text);
      const cut = text.replace('</Card>', '');
      assert.deepEqual(tagProblems(id, cut).map((t) => t.name), ['Card'], cut);
    }
  });
}

test('lynd: <Card>{x}</Card> is an element, and Card without its end an error', () => {
  for (const [markup, wrong] of [['<Card>{title}</Card>', 0], ['<Card>[a]</Card>', 0], ['<Card>{ }</Card>', 0], ['<Card title="a">{title}', 1]]) {
    assert.equal(tagProblems('lynd', `Node P() {\n  return (${markup});\n}\n`).length, wrong, markup);
  }
});
