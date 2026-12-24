'use strict';

// What only Lyn Mojo needs of intel.js: tags such as <StatusBadge> for `def status_badge`, names that end with their
// block or their brackets, imports, and the members of a value that holds data (LynVal).

const path = require('path');

const LITERAL = 1; // as in intel.js: strings and comments
const NOT_NAMES = new Set(('and as assert async await break case class comptime continue def del elif else enum except finally for from '
  + 'global if import in is lambda match nonlocal not or pass raise ref return struct trait try var while with yield').split(' '));

/** What Lyn's helpers for browser code give back; they are in no file of the project. */
const BROWSER = { find: '', coalesce: '', merge: 'LynVal', filter: 'List[LynVal]', map: 'List[LynVal]', sorted: 'List[LynVal]', reversed: 'List[LynVal]', push: 'List[LynVal]', append: 'List[LynVal]', range: 'List[Int]' };

/** The tag that calls a component: `status_badge` -> "StatusBadge"; '' when no tag gives this name back. */
function tagName(name) {
  const tag = name.replace(/(^|_)([a-z])/g, (all, line, letter) => letter.toUpperCase());
  const back = tag.replace(/[A-Z]/g, (letter, at) => (at ? '_' : '') + letter.toLowerCase());
  return /^[A-Z]/.test(tag) && back === name ? tag : '';
}

/** The decorators above a declaration, by name. */
function decorators(lines, line) {
  const out = [];
  for (let i = line - 1; i >= 0 && /^\s*[@#]/.test(lines[i]); i--) {
    const m = /^\s*@([\w.]+)/.exec(lines[i]);
    if (m) out.push(m[1]);
  }
  return out;
}

/** The name other files import a file by: `app/store.mojo` -> "store", `ui/Pages/index.lynmojo` -> "lm_ui_pages_index". */
function moduleOf(file) {
  const parts = file.split(/[\\/]/);
  const base = parts.pop() || '';
  if (base === '__init__.mojo') return parts.pop() || '';
  if (path.extname(base) === '.mojo') return base.slice(0, -5);
  return `lm_${[...parts.slice(-2), base.replace(/\.\w+$/, '')].join('_').replace(/[^A-Za-z0-9]+/g, '_').toLowerCase()}`;
}

/** The text between the quotes right below a declaration; `at` is the end of its signature. */
function docstring(text, at) {
  const m = /^\s*:?(?:\s|#[^\n]*\n)*[rR]?(?:"""([\s\S]*?)"""|'''([\s\S]*?)'''|"([^"\n]+)"[ \t]*\n)/.exec(text.slice(at, at + 4000));
  if (!m) return '';
  const lines = (m[1] || m[2] || m[3] || '').split('\n').map((l) => l.trimEnd());
  const deep = Math.min(...lines.slice(1).filter(Boolean).map((l) => /^\s*/.exec(l)[0].length));
  return [lines[0].trim(), ...lines.slice(1).map((l) => l.slice(deep))].join('\n').trim().split('\n').slice(0, 12).join('\n').trim();
}

/** The offset of the bracket that closes the one at `at`, or -1. */
function closing(code, at) {
  let depth = 0;
  for (let i = at; i < code.length; i++) {
    if ('([{'.includes(code[i])) depth++;
    else if (')]}'.includes(code[i]) && --depth === 0) return i;
  }
  return -1;
}

/** The parameters in `(...)` or `[...]`: `imm title: String`, `ref [_] xs: List[Int]`, `*args: Int`, `n: Int = 3`. */
function parameters(list, offset) {
  const out = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i <= list.length; i++) {
    if (i < list.length && '([{'.includes(list[i])) depth++;
    else if (i < list.length && ')]}'.includes(list[i])) depth--;
    if (i < list.length && !(list[i] === ',' && depth <= 0)) continue;
    const m = /^([\s*/]*(?:(?:comptime|imm|mut|out|deinit|var|ref(?:\s*\[[^\]]*\])?)\s+(?=[A-Za-z_*]))?[\s*]*)([A-Za-z_]\w*)(?:\s*:\s*([^=]+))?/.exec(list.slice(from, i));
    if (m && m[2] !== '_' && !NOT_NAMES.has(m[2])) out.push({ name: m[2], type: (m[3] || '').trim(), start: offset + from + m[1].length });
    from = i + 1;
  }
  return out;
}

/**
 * The names declared inside functions, each with the range it can be used in: to the end of its block, handler or
 * lambda, or, for `[x.name for x in xs]`, all of the brackets around it (`early`: also before its declaration).
 * `value` is where a name's value starts, `each` where the list it runs through starts.
 * @param {string} code  the text with strings, comments and markup blanked out
 */
function localNames(code, text, functions) {
  const out = [];
  const opened = []; // { char, at, names, untilComma }
  let blocks = []; // { indent, depth, names }: over at the first line with less indentation
  let lines = []; // { depth, names }: over at the end of the line
  let waiting = []; // { depth, names }: known after their own statement
  const token = /[([{}\])\n;,]|(?<![\w.])(?:var|ref|comptime|for|with|except|case|lambda|def)\b/g;

  const lineStart = (at) => code.lastIndexOf('\n', at - 1) + 1;
  const indentAt = (at) => /^[ \t]*/.exec(code.slice(lineStart(at), at))[0].length;
  const startsStatement = (at) => {
    let i = at - 1;
    while (code[i] === ' ' || code[i] === '\t') i--;
    return i < 0 || '\n:;'.includes(code[i]);
  };
  /** Where the header of a block or a lambda ends; `colon` is false when it has none yet. */
  const header = (at, manyLines = false) => {
    let depth = 0;
    for (let i = at; i < Math.min(code.length, at + 3000); i++) {
      const c = code[i];
      if ('([{'.includes(c)) depth++;
      else if (')]}'.includes(c)) { if (--depth < 0) return { end: i, colon: false }; }
      else if (depth === 0 && c === ':' && code[i + 1] !== '=') return { end: i, colon: true };
      else if (depth === 0 && c === '\n' && !manyLines) return { end: i, colon: false };
    }
    return { end: Math.min(code.length, at + 3000), colon: false };
  };
  const words = (from, to) => [...code.slice(from, to).matchAll(/[A-Za-z_]\w*/g)]
    .filter((m) => m[0] !== '_' && !NOT_NAMES.has(m[0])).map((m) => ({ name: m[0], start: from + m.index }));
  const declare = (names, more) => names.map((n) => {
    const known = { kind: 'variable', type: '', from: n.start, to: -1, ...n, ...more };
    out.push(known);
    return known;
  });
  const inBlock = (names, indent) => blocks.push({ indent, depth: opened.length, names });

  let m;
  while ((m = token.exec(code)) !== null) {
    const at = m.index;
    const word = m[0];
    const around = opened[opened.length - 1];
    if ('([{'.includes(word)) { opened.push({ char: word, at, names: [], untilComma: [] }); continue; }
    if (word === ',') {
      if (around) for (const n of around.untilComma.splice(0)) n.to = at;
      continue;
    }
    if (word === ';' || word === '\n' || ')]}'.includes(word)) {
      const closes = word !== ';' && word !== '\n';
      const depth = opened.length - (closes ? 1 : 0);
      const over = (list, end) => list.filter((x) => {
        if (closes ? x.depth <= depth : x.depth < opened.length) return true;
        for (const n of x.names) end(n);
        return false;
      });
      waiting = over(waiting, (n) => { n.from = at; });
      if (word === ';') continue;
      lines = over(lines, (n) => { n.to = at; });
      if (closes) {
        blocks = over(blocks, (n) => { n.to = at; });
        if (around) for (const n of [...around.names, ...around.untilComma]) n.to = at;
        opened.pop();
        continue;
      }
      const next = /^[ \t]*/.exec(code.slice(at + 1, at + 400))[0].length;
      const first = code[at + 1 + next];
      if (first === '\n' || first === undefined || first === '\r') continue;
      blocks = blocks.filter((b) => {
        if (b.depth !== opened.length || next >= b.indent) return true;
        for (const n of b.names) n.to = at;
        return false;
      });
      continue;
    }

    const inExpression = !!around && around.char !== '{';
    const begins = startsStatement(at);
    if (word === 'var' || word === 'ref' || word === 'comptime') {
      if (!begins || inExpression) continue;
      let i = at + word.length;
      const found = [];
      let value = -1;
      const paren = /^\s*\(/.exec(code.slice(i, i + 40));
      if (paren) {
        const open = i + paren[0].length - 1;
        const close = closing(code, open);
        if (close < 0) continue;
        found.push(...words(open, close));
        i = close + 1;
      } else {
        for (;;) {
          const name = /^[ \t]*([A-Za-z_]\w*)[ \t]*/.exec(code.slice(i, i + 200));
          if (!name || NOT_NAMES.has(name[1])) break;
          const known = { name: name[1], start: i + name[0].indexOf(name[1]) };
          if (known.name !== '_') found.push(known);
          i += name[0].length;
          if (code[i] === ':') {
            const from = ++i;
            for (let depth = 0; i < code.length && !(depth === 0 && /[=\n;,)\]}]/.test(code[i])); i++) {
              if ('([{'.includes(code[i])) depth++;
              else if (')]}'.includes(code[i])) depth--;
            }
            known.type = code.slice(from, i).trim();
          }
          if (code[i] !== ',') break;
          i++;
        }
        if (found.length === 1 && code[i] === '=' && code[i + 1] !== '=') value = i + 1;
      }
      if (!found.length) continue;
      const names = declare(found, value < 0 ? {} : { value });
      waiting.push({ depth: opened.length, names });
      const head = code.slice(lineStart(at), at);
      if (head.trim() === '') inBlock(names, indentAt(at));
      else if (around && around.at >= lineStart(at)) around.names.push(...names);
      else if (/^\s*(?:comptime\s+)?(?:if|elif|else|for|while|try|except|finally|with|case|def)\b/.test(head)) lines.push({ depth: opened.length, names });
      else inBlock(names, indentAt(at));
      continue;
    }
    if (word === 'for') {
      const names = (around ? /^for\b([\w\s,()]*?)\s\bin\b/ : /^for\b([\w \t,()]*?)[ \t]\bin\b/).exec(code.slice(at, at + 300));
      if (!names) continue;
      const each = at + names[0].length;
      const list = words(at + 3, at + 3 + names[1].length);
      const head = header(each, inExpression);
      if (inExpression || (around && !(head.colon && (begins || /\bcomptime[ \t]+$/.test(code.slice(lineStart(at), at)))))) {
        around.names.push(...declare(list, { each, from: around.at + 1, early: true }));
      } else inBlock(declare(list, { each, from: head.end }), indentAt(at) + 1);
      continue;
    }
    if (word === 'with' || word === 'except' || word === 'case') {
      if (!begins || inExpression) continue;
      const from = at + word.length;
      const head = code.slice(from, header(from).end);
      const found = [];
      for (const as of head.matchAll(word === 'case' ? /\b(?:var|ref|as)\s+([A-Za-z_]\w*)/g : /\bas\s+(?:(?:var|ref)\s+)?([A-Za-z_]\w*)/g)) {
        found.push({ name: as[1], start: from + as.index + as[0].lastIndexOf(as[1]) });
      }
      const only = found.length || word === 'with' ? null : /^(\s*)([a-z_]\w*)\s*(?:\bif\b|$)/.exec(head);
      if (only && only[2] !== '_') found.push({ name: only[2], start: from + only[1].length });
      inBlock(declare(found, { type: word === 'except' ? 'Error' : '' }), indentAt(at) + 1);
      continue;
    }

    // lambda e: ..., lambda (a: Int) -> Int: ..., def(e): ...; a named function's parameters are not read here
    if (word === 'def' && !/^def\s*\(/.test(code.slice(at, at + 20))) continue;
    const head = header(at, inExpression || !!around);
    if (!head.colon) continue;
    const open = /^\w+\s*\(/.exec(code.slice(at, at + 40));
    const from = open ? at + open[0].length : at + word.length;
    const list = parameters(code.slice(from, open ? closing(code, from - 1) : head.end), from);
    const event = /\bon[A-Z]\w*\s*=\s*\{\s*$/.test(text.slice(Math.max(0, at - 60), at));
    const names = declare(list.map((p) => (event && !p.type ? { ...p, type: 'Event' } : p)), { kind: 'lambda', from: head.end });
    if (inExpression) around.untilComma.push(...names);
    else if (around) around.names.push(...names);
    else if (word === 'def') inBlock(names, indentAt(at) + 1);
    else lines.push({ depth: opened.length, names });
    token.lastIndex = head.end + 1;
  }

  return out.filter((n) => {
    const fn = functions.filter((f) => f.bodyFrom <= n.start && n.start < f.to).pop();
    if (!fn) return n.to >= 0 && (n.early || n.kind === 'lambda');
    n.to = n.to < 0 ? fn.to : Math.min(n.to, fn.to);
    return true;
  });
}

/** The names that can be used at an offset, the innermost first. */
function visible(doc, at) {
  return doc.symbols.filter((s) => s.from !== undefined && s.from <= at && at <= s.to && (s.early || s.start <= at))
    .sort((a, b) => (a.to - a.from) - (b.to - b.from) || b.start - a.start);
}

const findLocal = (doc, name, at) => visible(doc, at).find((s) => s.name === name) || null;

/** What a file imports: the name it uses -> the module, and the name in it (none when it is the module itself). */
function importsOf(doc) {
  if (doc.imports) return doc.imports;
  doc.imports = new Map();
  const each = (list, add) => {
    for (const part of list.replace(/[()\\]/g, ' ').split(',')) {
      const m = /^\s*([\w.]+)(?:\s+as\s+(\w+))?\s*$/.exec(part);
      if (m) add(m[1], m[2] || m[1].split('.').pop());
    }
  };
  for (const m of doc.scan.code.matchAll(/^[ \t]*import[ \t]+([^\n;]+)/gm)) each(m[1], (name, as) => doc.imports.set(as, { module: name.split('.').pop(), name: '' }));
  for (const m of doc.scan.code.matchAll(/^[ \t]*from[ \t]+([\w.]+)[ \t]+import[ \t]*(\([^)]*\)|[^\n;]+)/gm)) {
    each(m[2], (name, as) => doc.imports.set(as, { module: m[1].split('.').pop(), name }));
  }
  return doc.imports;
}

/** Everything a question about one place in a file needs. Files with pages come before the modules next to them. */
function context(project, doc, open) {
  const files = project.all(open);
  const pages = files.filter((f) => /\.(?:lyn|l)mojo$/.test(f.file));
  return { doc, files: [...pages, ...files.filter((f) => !pages.includes(f))], framework: project.frameworkFiles() };
}

const isTop = (s) => s.from === undefined && !s.owner && s.kind !== 'parameter';
const PRIVATE_MODULES = new Set(['val', 'state', 'lyn']); // their names are there without the module's

function fileOfModule(ctx, name) {
  const own = ctx.files.find((f) => f.module === name);
  const lyn = PRIVATE_MODULES.has(name) ? null : ctx.framework.find((f) => f.module === name);
  return importsOf(ctx.doc).has(name) ? own || lyn || null : lyn || own || null;
}

function moduleSymbol(doc, name = doc.module) {
  return { name, kind: 'module', label: 'module', file: doc.file, line: 0, col: 0, type: '', owner: '', signature: `module ${doc.module}`, doc: docstring(doc.text, 0) };
}

/** The declaration an imported name stands for. */
function imported(ctx, name) {
  const from = importsOf(ctx.doc).get(name);
  if (!from) return null;
  if (!from.name) {
    const file = fileOfModule(ctx, from.module) || ctx.files.find((f) => f.module === from.module);
    return file ? moduleSymbol(file) : null;
  }
  const file = ctx.files.find((f) => f.module === from.module) || ctx.framework.find((f) => f.module === from.module && from.module !== 'lyn');
  if (file) return file.symbols.find((s) => isTop(s) && s.name === from.name) || null;
  if (from.module !== 'lyn') return null;
  const module = ctx.framework.find((f) => f.module === from.name);
  return module ? moduleSymbol(module) : ctx.framework.flatMap((f) => f.symbols).find((s) => isTop(s) && s.name === from.name) || null;
}

/** What a name in code stands for at an offset. */
function lookup(ctx, name, at) {
  const local = findLocal(ctx.doc, name, at) || ctx.doc.symbols.find((s) => isTop(s) && s.name === name) || imported(ctx, name);
  if (local) return local;
  const helpers = ctx.framework.filter((f) => PRIVATE_MODULES.has(f.module));
  for (const f of [...ctx.files, ...helpers]) {
    const s = f.symbols.find((x) => isTop(x) && x.name === name && !(f !== ctx.doc && x.kind === 'field' && !helpers.includes(f)));
    if (s) return s;
  }
  const file = fileOfModule(ctx, name) || ctx.files.find((f) => f.module === name);
  if (file) return moduleSymbol(file);
  return [...ctx.files, ...ctx.framework].flatMap((f) => f.symbols).find((s) => isTop(s) && s.name === name && (s.kind === 'class' || s.kind === 'field')) || null;
}

const returned = (s) => (/->\s*([^:]+?)\s*$/.exec(s.signature || '') || [])[1] || 'None';
const inner = (type) => (/^List\[(.*)\]$/s.exec(type) || [])[1];

/**
 * Tags that stand in code: `</main>` that ends nothing, and `<p>x</p>` beside the element that a page returns.
 * @param {string} code  what is left when all markup in its right place is blanked out
 */
function tagsInCode(code) {
  const open = [];
  const out = [];
  for (const m of code.matchAll(/<(\/|(?=[A-Za-z]))([A-Za-z][\w.:-]*)?(?:\s*>|(?=[\s/]))/g)) {
    const tag = { name: m[2] || '', start: m.index, end: m.index + m[0].length };
    if (!m[1]) { open.push(tag); continue; }
    if (!m[0].endsWith('>')) continue;
    const from = open.map((t) => t.name).lastIndexOf(tag.name);
    out.push(from < 0 ? tag : { ...open[from], outside: true });
    if (from >= 0) open.length = from;
  }
  return out;
}

/** The members of a type. A value nobody knows more about (`''`) holds data: that is what Lyn hands around. */
function membersOfType(ctx, type) {
  const name = type === '' ? 'LynVal' : type.replace(/[\^\s]|\[.*$/gs, '');
  const cls = name === 'LynVal' ? ctx.framework.flatMap((f) => f.symbols).find((s) => s.kind === 'class' && s.name === name) : lookup(ctx, name, 0);
  if (!cls || cls.kind !== 'class') return [];
  const home = [...ctx.files, ...ctx.framework].find((f) => f.file === cls.file);
  return home ? home.symbols.filter((s) => s.owner === cls.name && s.from === undefined && s.kind !== 'parameter') : [];
}

function typeOfSymbol(ctx, s, at, hops) {
  if (s.name === 'self' && s.kind === 'parameter' && !s.type) return classAt(ctx.doc, at);
  if (s.type) return s.type === 'Self' ? classAt(ctx.doc, at) : s.type;
  if (s.each !== undefined) {
    const list = typeAt(ctx, s.each, hops + 1).type;
    return list === '' || list === 'LynVal' ? list : inner(list) || 'other';
  }
  return s.value === undefined ? '' : typeAt(ctx, s.value, hops + 1).type;
}

const classAt = (doc, at) => (doc.symbols.filter((s) => s.kind === 'class' && s.start < at && at < s.to).pop() || { name: 'other' }).name;

/**
 * The type of the value that starts at an offset, as far as it can be told: "LynVal", "String", "List[LynVal]", a struct;
 * "other" for what surely holds no data; '' when nothing is known. With `to`, only what stands before it counts.
 */
function typeAt(ctx, from, hops = 0, to = Infinity) {
  const { code, kinds } = ctx.doc.scan;
  const { text } = ctx.doc;
  const skip = (i) => { while (i < to && /\s/.test(code[i] || '') && kinds[i] !== LITERAL) i++; return i; };
  let i = skip(from);
  let type = '';
  if (hops > 8 || i >= Math.min(to, code.length)) return { type };
  const rest = code.slice(i, i + 200);
  const word = (/^[A-Za-z_]\w*/.exec(rest) || [''])[0];
  if (kinds[i] === LITERAL && !/["']/.test(text[i])) return { type: 'other' };
  if (kinds[i] === LITERAL || /^[tTrR]{1,2}$/.test(word) && /["']/.test(text[i + word.length] || '') || text[i] === '<') return { type: 'String' };
  if (/^[\d.-]/.test(rest)) return { type: 'Int' };
  if (/^(?:not|True|False|None)\b/.test(rest)) return { type: 'Bool' };
  if (/^[([{]/.test(rest)) {
    const end = closing(code, i);
    const first = typeAt(ctx, i + 1, hops + 1).type;
    type = rest[0] === '[' ? `List[${first || 'LynVal'}]` : rest[0] === '{' || header0(code, i + 1, end).includes(',') ? 'other' : first;
    if (end < 0) return { type };
    i = end + 1;
  } else if (word) {
    i += word.length;
    const symbol = word === 'Self' ? null : lookup(ctx, word, i - word.length);
    const args = skip(i);
    const isCall = code[args] === '(' && args < to;
    if (word === 'Self') type = classAt(ctx.doc, i);
    else if (symbol && symbol.from !== undefined) type = typeOfSymbol(ctx, symbol, i, hops);
    else if (symbol && symbol.kind === 'module') {
      const member = /^\s*\.\s*(\w+)/.exec(code.slice(i, Math.min(to, i + 200)));
      const file = [...ctx.files, ...ctx.framework].find((f) => f.file === symbol.file);
      const s = member && file.symbols.find((x) => isTop(x) && x.name === member[1]);
      if (!s) return { type: 'other', symbol };
      i += member[0].length;
      type = s.kind === 'class' ? s.name : s.kind === 'field' ? s.type || 'other' : returned(s);
    } else if (/^(?:state|context|live)$/.test(word) && isCall) {
      const parts = arguments0(code, args + 1, closing(code, args));
      type = typeAt(ctx, parts[word === 'state' ? 0 : 1] || args + 1, hops + 1).type;
    } else if (symbol && (symbol.kind === 'function' || symbol.kind === 'component')) type = returned(symbol);
    else if (symbol && symbol.kind === 'field') type = symbol.type || 'other';
    else if (/^[A-Z]/.test(word) || (symbol && symbol.kind === 'class')) {
      const of = /^\[[^\n]*?\](?=\s*\()/.exec(code.slice(i, i + 200));
      type = word + (of ? of[0] : '');
      if (of) i += of[0].length;
    } else type = isCall && Object.prototype.hasOwnProperty.call(BROWSER, word) ? BROWSER[word] : 'other';
    if (code[skip(i)] === '(') i = closing(code, skip(i)) + 1 || code.length;
  }
  for (;;) {
    const next = skip(i);
    if (next >= to) return { type };
    if (code[next] === '^') { i = next + 1; continue; }
    if (code[next] === '[' && kinds[next] !== LITERAL) {
      const end = closing(code, next);
      const slice = header0(code, next + 1, end).includes(':');
      type = slice ? type : type === 'LynVal' || type === '' ? type : inner(type) || 'other';
      if (end < 0) return { type };
      i = end + 1;
      continue;
    }
    const member = /^\.\s*([A-Za-z_]\w*)/.exec(code.slice(next, Math.min(to, next + 200)));
    if (!member) {
      const after = /^(?:[-+*/%|&]|<<|>>)|^(?:==|!=|[<>]|(?:and|or|in|not|is)\b)/.exec(code.slice(next, next + 8));
      return { type: after && !(after[0] === '-' && code[next + 1] === '>') ? 'other' : type };
    }
    const s = membersOfType(ctx, type).find((x) => x.name === member[1]);
    type = !s ? (type === '' ? '' : 'other') : s.kind === 'field' ? s.type || 'other' : returned(s) === 'Self' ? type : returned(s);
    i = next + member[0].length;
    if (code[skip(i)] === '(' && skip(i) < to) i = closing(code, skip(i)) + 1 || code.length;
  }
}

/** The code between two offsets without what stands in brackets of its own. */
function header0(code, from, to) {
  let out = '';
  let depth = 0;
  for (let i = from; i < (to < 0 ? Math.min(code.length, from + 2000) : to); i++) {
    if ('([{'.includes(code[i])) depth++;
    else if (')]}'.includes(code[i])) depth--;
    else out += depth ? ' ' : code[i];
  }
  return out;
}

/** Where each argument of a call starts. */
function arguments0(code, from, to) {
  const out = [from];
  let depth = 0;
  for (let i = from; i < (to < 0 ? code.length : to); i++) {
    if ('([{'.includes(code[i])) depth++;
    else if (')]}'.includes(code[i])) depth--;
    else if (code[i] === ',' && depth === 0) out.push(i + 1);
  }
  return out;
}

/** Whether a name stands behind a dot: then the offset of that dot, else -1. */
function dotBefore(code, at) {
  const m = /(?:[\w)\]}"']|\^)\s*\.$/.exec(code.slice(Math.max(0, at - 200), at));
  return m && !/(?:^|[^\w.])\d+\.$/.test(code.slice(Math.max(0, at - 30), at)) ? at - 1 : -1;
}

/** The members of what stands before a dot: `props`, `db`, `self`, `x.get("a")`, `rows[0]`. */
function membersBefore(ctx, dot) {
  const { code, kinds } = ctx.doc.scan;
  let i = dot;
  for (;;) {
    while (i > 0 && /\s/.test(code[i - 1]) && kinds[i - 1] !== LITERAL) i--;
    if (kinds[i - 1] === LITERAL) return [];
    if (code[i - 1] === '^') { i--; continue; }
    if (')]'.includes(code[i - 1] || ' ')) {
      let depth = 0;
      do {
        i--;
        if (')]}'.includes(code[i])) depth++;
        else if ('([{'.includes(code[i])) depth--;
      } while (i > 0 && depth > 0);
      if (/[\w)\]]/.test(code[i - 1] || '')) continue;
      break;
    }
    const word = /\w+$/.exec(code.slice(Math.max(0, i - 100), i));
    if (!word || NOT_NAMES.has(word[0])) break;
    i -= word[0].length;
    const more = /\.\s*$/.exec(code.slice(Math.max(0, i - 80), i));
    if (!more) break;
    i -= more[0].length;
  }
  if (i >= dot) return [];
  const name = code.slice(i, dot).trim();
  if (/^\w+$/.test(name)) {
    const symbol = name === 'Self' ? null : lookup(ctx, name, i);
    if (symbol && symbol.kind === 'module') return [...ctx.files, ...ctx.framework].find((f) => f.file === symbol.file).symbols.filter(isTop);
    if (symbol && symbol.from !== undefined) return membersOfType(ctx, typeOfSymbol(ctx, symbol, i, 0));
    if (symbol && (symbol.kind === 'function' || symbol.kind === 'component')) return [];
    if (!symbol && name !== 'Self' && !/^[A-Z]/.test(name)) return [];
  }
  return membersOfType(ctx, typeAt(ctx, i, 0, dot).type);
}

const components = (ctx) => ctx.files.flatMap((f) => f.symbols.filter((s) => s.tag && (s.reusable || f === ctx.doc)));

/** @returns {object|null} what the name at an offset stands for */
function resolve(ctx, word) {
  if (word.tag) {
    const comps = components(ctx).filter((s) => s.tag === word.name);
    return comps.find((s) => s.file === ctx.doc.file) || comps[0] || null;
  }
  const declared = ctx.doc.symbols.find((s) => s.start === word.start && s.name === word.name);
  if (declared) return declared;
  const dot = dotBefore(ctx.doc.text, word.start);
  if (dot >= 0) {
    const from = /(?:^|\n)[ \t]*from[ \t]+[\w.]*\.$/.test(ctx.doc.text.slice(Math.max(0, dot - 100), dot + 1)); // from lyn.db import query
    if (!from) return membersBefore(ctx, dot).find((s) => s.name === word.name) || null;
  }
  return importedHere(ctx, word) || lookup(ctx, word.name, word.start);
}

/** In `from store import total as sum_up`, `store` is the module and `total` its function, whatever else has that name. */
function importedHere(ctx, word) {
  const from = ctx.doc.text.lastIndexOf('\n', word.start - 1) + 1;
  const m = /^[ \t]*(?:from[ \t]+[\w.]*(?:([\w]+)[ \t]+import\b)?|import\b)/.exec(ctx.doc.text.slice(from, word.start));
  if (!m) return null;
  const file = (name) => ctx.files.find((f) => f.module === name) || ctx.framework.find((f) => f.module === name);
  const module = file(m[1] || word.name);
  if (!module) return null;
  return m[1] ? module.symbols.find((s) => isTop(s) && s.name === word.name) || null : moduleSymbol(module);
}

/** The attributes a component reads: `props.get_str("label", "Open")` -> `label: String`. */
function propsOf(ctx, name) {
  const comp = resolve(ctx, { tag: true, name });
  const file = comp && ctx.files.find((f) => f.file === comp.file);
  const props = comp && (/^\s*(\w+)/.exec(comp.params.replace(/^\s*(?:imm|mut|var|ref)\s+(?=\w)/, '')) || [])[1];
  if (!props) return [];
  const reads = new RegExp(String.raw`\b${props}\s*(?:\.\s*(get|get_str|get_int|get_float|get_bool|has)\s*\(|\[)\s*["']([\w:-]+)["']`, 'g');
  const TYPES = { get_str: 'String', get_int: 'Int', get_float: 'Float64', get_bool: 'Bool' };
  return [...file.text.slice(comp.bodyFrom, comp.to).matchAll(reads)].filter((m) => m[2] !== 'children')
    .map((m) => ({ name: m[2], kind: 'prop', type: TYPES[m[1]] || '' }));
}

/** The components a tag can call, by the name of their tag. */
const tags = (ctx) => components(ctx).filter((s) => s.reusable).map((s) => ({ ...s, name: s.tag }));

/** What fits in code at an offset, the nearest first. */
function names(ctx, at, from) {
  const locals = visible(ctx.doc, at).filter((s) => s.early || s.start < from);
  const uses = [...importsOf(ctx.doc).keys()].map((name) => [name, imported(ctx, name)]).filter(([, s]) => s).map(([name, s]) => ({ ...s, name }));
  const others = ctx.files.filter((f) => f !== ctx.doc);
  const lyn = ctx.framework.filter((f) => !PRIVATE_MODULES.has(f.module));
  return [
    ...locals,
    ...ctx.doc.symbols.filter(isTop),
    ...uses,
    ...others.flatMap((f) => f.symbols.filter((s) => isTop(s) && s.kind !== 'field')),
    ...ctx.framework.flatMap((f) => f.symbols.filter((s) => isTop(s) && !s.name.startsWith('_') && (s.kind === 'class' || (s.kind === 'function' && PRIVATE_MODULES.has(f.module))))),
    ...[...lyn, ...others.filter((f) => f.file.endsWith('.mojo'))].map((f) => moduleSymbol(f)),
  ];
}

module.exports = { tagName, decorators, moduleOf, docstring, tagsInCode, parameters, localNames, findLocal, context, dotBefore, membersBefore, resolve, propsOf, tags, names };
