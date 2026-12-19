// Made by scripts/tree-sitter.mjs
#define LYN(name) tree_sitter_lynp_external_scanner_##name
#define HEREDOC HEREDOC_RUBY
// Tells the < of a tag from the < of the host language, and finds the end of a heredoc.
// Included by each language's scanner.c after LYN(name) and, where the language has them, HEREDOC.
#include "tree_sitter/parser.h"
#include <string.h>

enum { TAG_START, VOID_START, FRAGMENT_START, LESS_THAN, HEREDOC_TEXT };
#define HEREDOC_PHP 1
#define HEREDOC_RUBY 2
#ifndef HEREDOC
#define HEREDOC 0
#endif

static bool letter(int32_t c) { return (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z'); }
static bool part(int32_t c) { return letter(c) || (c >= '0' && c <= '9') || c == '_'; }
static bool space(int32_t c) { return c == ' ' || c == '\t' || c == '\n' || c == '\r'; }

static bool one_of(const char *name, const char *const *names, unsigned count) {
  for (unsigned i = 0; i < count; i++) if (!strcmp(names[i], name)) return true;
  return false;
}
#define ONE_OF(name, names) one_of(name, names, sizeof names / sizeof *names)

// <int>[] and <class T> belong to the host language
static bool type_name(const char *name) {
  static const char *const names[] = {"class", "typename", "int", "num", "bool", "double", "dynamic", "void", "String", "Object"};
  return ONE_OF(name, names);
}

static bool void_tag(const char *name) {
  static const char *const names[] = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"};
  return ONE_OF(name, names);
}

// After << : the name, then everything up to a line that has only that name in front
static bool heredoc(TSLexer *lexer) {
  if (HEREDOC == HEREDOC_PHP) {
    if (lexer->lookahead != '<') return false;
    lexer->advance(lexer, false);
    while (lexer->lookahead == ' ') lexer->advance(lexer, false);
  } else if (lexer->lookahead == '~' || lexer->lookahead == '-') lexer->advance(lexer, false);
  int32_t quote = 0;
  if (lexer->lookahead == '"' || lexer->lookahead == '\'') { quote = lexer->lookahead; lexer->advance(lexer, false); }
  char name[64];
  unsigned n = 0;
  if (!(letter(lexer->lookahead) || lexer->lookahead == '_')) return false;
  if (!quote && HEREDOC == HEREDOC_RUBY && !(lexer->lookahead >= 'A' && lexer->lookahead <= 'Z')) return false;
  while (part(lexer->lookahead) && n < sizeof name - 1) { name[n++] = (char)lexer->lookahead; lexer->advance(lexer, false); }
  name[n] = 0;
  if (quote) { if (lexer->lookahead != quote) return false; lexer->advance(lexer, false); }
  while (!lexer->eof(lexer)) {
    while (!lexer->eof(lexer) && lexer->lookahead != '\n') lexer->advance(lexer, false);
    while (space(lexer->lookahead)) lexer->advance(lexer, false);
    unsigned i = 0;
    while (i < n && lexer->lookahead == name[i]) { i++; lexer->advance(lexer, false); }
    if (i == n && !part(lexer->lookahead)) { lexer->mark_end(lexer); lexer->result_symbol = HEREDOC_TEXT; return true; }
  }
  return false;
}

static bool scan(TSLexer *lexer, const bool *valid) {
  bool gap = false;
  while (space(lexer->lookahead)) { lexer->advance(lexer, true); gap = true; }
  if (lexer->lookahead != '<') return false;
  lexer->advance(lexer, false);
  lexer->mark_end(lexer);
  if (lexer->lookahead == '<') {
    if (!HEREDOC || !valid[HEREDOC_TEXT]) return false;
    lexer->advance(lexer, false);
    return heredoc(lexer);
  }
  // Right behind a name or a bracket it is a comparison or a type: Vec<String>
  if (valid[LESS_THAN] && !gap) { lexer->result_symbol = LESS_THAN; return true; }
  if (lexer->lookahead == '>') {
    if (!valid[FRAGMENT_START]) return false;
    lexer->advance(lexer, false);
    lexer->mark_end(lexer);
    // a <> b joins or compares in some languages: behind the <> of a fragment comes its content
    if (space(lexer->lookahead)) {
      while (space(lexer->lookahead)) lexer->advance(lexer, false);
      if (lexer->lookahead == '<') {
        lexer->advance(lexer, false);
        if (lexer->lookahead == '<') return false;
      } else if (lexer->lookahead != '{') return false;
    }
    lexer->result_symbol = FRAGMENT_START;
    return true;
  }
  if (!letter(lexer->lookahead)) return false;
  char name[16];
  unsigned n = 0;
  bool one_capital = lexer->lookahead >= 'A' && lexer->lookahead <= 'Z';
  while (part(lexer->lookahead) || lexer->lookahead == '-' || lexer->lookahead == '.' || lexer->lookahead == ':') {
    if (n < sizeof name - 1) name[n] = (char)lexer->lookahead;
    n++;
    lexer->advance(lexer, false);
  }
  name[n < sizeof name ? n : sizeof name - 1] = 0;
  if (one_capital && n == 1) return false;  // <T> of the host language
  if (type_name(name)) return false;
  if (!(space(lexer->lookahead) || lexer->lookahead == '/' || lexer->lookahead == '>')) return false;
  bool is_void = n < sizeof name && void_tag(name);
  if (!valid[is_void ? VOID_START : TAG_START]) return false;
  lexer->result_symbol = is_void ? VOID_START : TAG_START;
  return true;
}

void *LYN(create)(void) { return NULL; }
void LYN(destroy)(void *payload) { (void)payload; }
unsigned LYN(serialize)(void *payload, char *buffer) { (void)payload; (void)buffer; return 0; }
void LYN(deserialize)(void *payload, const char *buffer, unsigned length) { (void)payload; (void)buffer; (void)length; }
bool LYN(scan)(void *payload, TSLexer *lexer, const bool *valid) { (void)payload; return scan(lexer, valid); }
