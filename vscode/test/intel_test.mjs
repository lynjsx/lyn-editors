// Code intelligence (intel.js) in each of the 23 languages. `¦` marks the cursor.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const { ProjectIndex, SPECS, resolveAt, completeAt, describe, tagProblems, scan, indexText } = createRequire(import.meta.url)('../intel.js');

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
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lyn-intel-'));
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), text);
  }
  return { index: new ProjectIndex(langId, root), at: (name) => path.join(root, name) };
}

const page = (langId) => `page${SPECS[langId].exts[0]}`;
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
  const fw = fs.mkdtempSync(path.join(os.tmpdir(), 'lyn-go-'));
  fs.mkdirSync(path.join(fw, 'lyn'));
  fs.writeFileSync(path.join(fw, 'lyn', 'page.go'), 'package lyn\n\n// PageRequest is the request of the page being rendered.\nfunc PageRequest() *http.Request { return nil }\n');
  const files = { 'ui/components/badge.lyng': badge, 'ui/pages/panel.lyng': mine, 'ui/widgets/panel.lyng': other };
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lyn-intel-'));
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
  const fw = fs.mkdtempSync(path.join(os.tmpdir(), 'lyn-roc-'));
  fs.mkdirSync(path.join(fw, 'platform'));
  fs.writeFileSync(path.join(fw, 'platform', 'Lyn.roc'), 'Lyn := [].{\n    ## Escape a Roc Str into JSON.\n    str : Str -> Str\n    str = |s| s\n}\n');
  fs.writeFileSync(path.join(fw, 'platform', 'State.roc'), 'State := [].{\n    ## Declare reactive island state.\n    use! : Str, Str => Str\n    use! = |name, init| init\n}\n');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lyn-intel-roc-'));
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
