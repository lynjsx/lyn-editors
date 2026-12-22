// One grammar for all Lyn languages: the markup is parsed fully, the host language as names, strings, comments and brackets.
// Each language's grammar.js calls this with its line of data/languages.json.
const VAR = { '$': '[$][$]*', '@': '@@?', '$@%': '[$@%][$#]*' };
const NAME = { lynr: /[A-Za-z_][A-Za-z0-9_]*[?!]?/, lynx: /[A-Za-z_][A-Za-z0-9_]*[?!]?/, lyno: /[A-Za-z_][A-Za-z0-9_']*/, lyncb: /[A-Za-z0-9]*[A-Za-z_][A-Za-z0-9_]*(-+[A-Za-z0-9_]+)*/ };
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');

// From an opening to the first closing text, as a regular expression that can't go past it
function between(open, close) {
  const [a, b, c] = close.split('');
  const not = (...x) => `[^${x.map((ch) => '\\' + ch).join('')}]`;
  if (!b) return new RegExp(`${esc(open)}${not(a)}*${esc(a)}`);
  if (!c) return a === b ? new RegExp(`${esc(open)}(${not(a)}|${esc(a)}${not(a)})*${esc(a)}${esc(a)}`)
    : new RegExp(`${esc(open)}(${not(a)}|${esc(a)}+${not(a, b)})*${esc(a)}+${esc(b)}`);
  return new RegExp(`${esc(open)}(${not(a)}|${esc(a)}${not(a)}|${esc(a)}{2}${not(a)})*${esc(a)}{3}`);
}

// "a ${m["b"]} c": quotes inside an interpolation don't end the string. Two levels of brackets are enough in practice.
const INTERPOLATION = { lynr: ['#', '\\{', '\\}'], lynx: ['#', '\\{', '\\}'], lynd: ['\\$', '\\{', '\\}'], lyns: ['\\\\', '\\(', '\\)'] };
// Pascal has no backslash escapes: 'C:\' ends at its second quote, and '' inside a string is two strings side by side.
const NO_ESCAPES = ['lynpa'];
function quoted(q, id) {
  if (NO_ESCAPES.includes(id)) return new RegExp(`${q}[^${q}\\n]*${q}`);
  const [sign, open, close] = INTERPOLATION[id] || [];
  if (!sign) return new RegExp(`${q}([^${q}\\\\]|\\\\(.|\\n))*${q}`);
  const text = `"([^"\\\\]|\\\\.)*"|'([^'\\\\\\n]|\\\\.)*'`, not = `[^"'${open}${close}]`;
  const inner = `(${not}|${text}|${open}(${not}|${text}|${open}(${not}|${text})*${close})*${close})*`;
  const rest = id === 'lyns' ? '\\\\[^(]' : `\\\\(.|\\n)|${sign}[^${open}${q}]`;
  return new RegExp(`${q}([^${q}\\\\${id === 'lyns' ? '' : sign}]|${rest}|${sign}${open}${inner}${close})*${id === 'lyns' ? '' : `${sign}?`}${q}`);
}

// Elixir's ~r/^#[0-9a-f]+/ and the like, whose # starts no comment
const SIGILS = [/~[A-Za-z]+\/([^\/\\\n]|\\.)*\/[a-z]*/, /~[A-Za-z]+\|([^|\\\n]|\\.)*\|[a-z]*/, /~[A-Za-z]+\{([^}\\\n]|\\.)*\}[a-z]*/,
  /~[A-Za-z]+\(([^)\\\n]|\\.)*\)[a-z]*/, /~[A-Za-z]+\[([^\]\\\n]|\\.)*\][a-z]*/, /~[A-Za-z]+"([^"\\\n]|\\.)*"[a-z]*/];

module.exports = function lyn(lang) {
  const strings = lang.strings.map((q) => (q.length === 3 ? between(q, q)
    : lang.rawStrings || q === '`' ? between(q, q)
      : quoted(q, lang.id))).concat((lang.long || []).map(([a, b]) => between(a, b)))
    .concat(lang.id === 'lynx' ? SIGILS : []);
  const line = lang.line.map((c) => (c === '#' && lang.id === 'lyn' ? /#([^\[\n][^\n]*)?/ : new RegExp(`${esc(c)}[^\\n]*`)));
  const comments = [...line, ...lang.block.map(([a, b]) => between(a, b))];
  const atoms = ($) => [
    $.definition, $.element, $.attribute_list, $.block, $.parenthesized, $.bracketed, $.string, $.number, $.annotation, $._name, $.operator,
    ...(lang.id === 'lynrs' ? [$._path] : []),
    ...(lang.char ? [$.character] : []), ...(lang.var ? [$.variable] : []), ...(lang.host === 'c' || lang.host === 'cpp' ? [$.preprocessor] : []),
  ];

  return grammar({
    name: lang.id,
    word: ($) => $.identifier,
    externals: ($) => [$._tag_start, $._void_start, $._fragment_start, $._less_than, $._heredoc],
    extras: ($) => [/\s/, $.comment],
    supertypes: () => [],
    rules: {
      source_file: ($) => repeat($._item),
      _item: ($) => choice(...atoms($)),

      definition: ($) => prec.right(seq(
        alias(choice(...(lang.define.length ? lang.define : ['component']).map((w) => w.replace('.', ''))), $.definer),
        ...(lang.id === 'lyncb' ? [optional('.')] : []),
        optional(seq(field('name', alias($.identifier, $.definition_name)), optional($._less_than))),
      )),
      _name: ($) => prec.right(seq($.identifier, optional(alias($._less_than, $.operator)))),
      identifier: () => NAME[lang.id] || /[A-Za-z_][A-Za-z0-9_]*/,
      ...(lang.id === 'lynrs' ? { _path: ($) => prec.right(seq(alias('::', $.operator), optional(alias($._less_than, $.operator)))) } : {}),
      ...(lang.var ? { variable: () => token(prec(1, new RegExp(`${VAR[lang.var]}([A-Za-z_][A-Za-z0-9_]*|\\{[A-Za-z_][A-Za-z0-9_:]*\\})`))) } : {}),
      annotation: () => /@+[A-Za-z_][A-Za-z0-9_.]*/,
      attribute_list: ($) => seq('#[', repeat($._item), ']'),
      ...(lang.host === 'c' || lang.host === 'cpp' ? { preprocessor: () => token(prec(1, /#[ \t]*(include|define|undef|ifdef|ifndef|if|else|elif|endif|pragma|error|line)([^\n\\]|\\\r?\n|\\.)*/)) } : {}),

      block: ($) => seq('{', repeat($._item), '}'),
      parenthesized: ($) => prec.right(seq('(', repeat($._item), ')', optional(alias($._less_than, $.operator)))),
      bracketed: ($) => prec.right(seq('[', repeat($._item), ']', optional(alias($._less_than, $.operator)))),

      string: ($) => choice(token(choice(...strings)), $._heredoc),
      ...(lang.char ? { character: () => token(choice(/'[^'\\\n]'/, /'\\[^\n][^'\n]{0,9}'/)) } : {}),
      number: () => /[0-9][A-Za-z0-9_]*(\.[0-9][A-Za-z0-9_]*)?/,
      comment: () => token(prec(1, choice(...comments))),
      operator: () => token(choice(/[^\sA-Za-z0-9_(){}\[\]<"@]/, /<+[=|~\-]*/, '@', ...(lang.strings.includes('"""') || lang.strings.includes('"') ? [] : ['"']))),

      element: ($) => choice(
        seq(alias($._fragment_start, $.tag_bracket), repeat($._child), alias('</', $.tag_bracket), alias(token.immediate('>'), $.tag_bracket)),
        seq($.open_tag, repeat($._child), $.close_tag),
        $.self_closing_tag,
        alias($.void_tag, $.self_closing_tag),
      ),
      open_tag: ($) => seq(alias($._tag_start, $.tag_bracket), $._tag, repeat($._attribute), alias('>', $.tag_bracket)),
      self_closing_tag: ($) => seq(alias($._tag_start, $.tag_bracket), $._tag, repeat($._attribute), alias('/>', $.tag_bracket)),
      void_tag: ($) => seq(alias($._void_start, $.tag_bracket), $._tag, repeat($._attribute), alias(choice('>', '/>'), $.tag_bracket)),
      close_tag: ($) => seq(alias('</', $.tag_bracket), $._tag, alias('>', $.tag_bracket)),
      _tag: ($) => choice($.tag_name, $.component_name),
      tag_name: () => /[a-z][A-Za-z0-9_\-]*/,
      component_name: () => choice(/[A-Z][A-Za-z0-9_.:\-]*/, /[a-z][A-Za-z0-9_\-]*[.:][A-Za-z0-9_.:\-]+/),

      _attribute: ($) => choice($.attribute, $.block),
      attribute: ($) => seq(
        field('name', choice($.event_name, $.attribute_name)),
        optional(seq('=', field('value', choice(alias($.attribute_string, $.string), $.block, $.number, $.identifier, ...(lang.var ? [$.variable] : []))))),
      ),
      event_name: () => token(prec(1, /on[A-Z][A-Za-z]*/)),
      attribute_name: () => /[A-Za-z_@:][A-Za-z0-9_:.@\-]*/,
      attribute_string: () => choice(/"[^"]*"/, /'[^']*'/),

      _child: ($) => choice($.element, $.block, $.text, alias($.html_comment, $.comment)),
      html_comment: () => token(prec(3, /<!--([^-]|-[^-])*-->/)),
      text: () => token(prec(2, /[^<{\s][^<{]*/)),
    },
  });
};
