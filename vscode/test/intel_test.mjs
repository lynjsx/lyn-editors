// Code intelligence (intel.js) in each of the 18 languages. `¦` marks the cursor.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const { ProjectIndex, SPECS, resolveAt, completeAt, describe, tagProblems, scan } = createRequire(import.meta.url)('../intel.js');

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
