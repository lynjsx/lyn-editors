; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "FALSE" "NULL" "TRUE"))
((identifier) @keyword
  (#any-of? @keyword "abstract" "and" "as" "async" "await" "break" "case" "catch" "clone" "const" "continue" "declare" "default" "do" "echo" "else" "elseif" "extends" "final" "finally" "fn" "for" "foreach" "if" "implements" "include" "include_once" "instanceof" "match" "namespace" "new" "or" "print" "private" "protected" "public" "readonly" "require" "require_once" "return" "static" "switch" "throw" "try" "use" "while" "xor" "yield"))
((identifier) @type.builtin
  (#any-of? @type.builtin "array" "bool" "callable" "float" "int" "iterable" "mixed" "never" "object" "parent" "self" "string" "void"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "FALSE" "NULL" "TRUE" "false" "null" "true"))
((identifier) @function.builtin
  (#any-of? @function.builtin "call" "config" "context" "csrf_field" "csrf_token" "dispatch" "env" "isAllowed" "is_allowed" "job_progress" "live" "live_notify" "navigate" "redirect" "route" "state" "url" "useState" "validate" "z_index" "z_index_configure" "z_index_css_vars" "z_index_current" "z_index_next" "z_index_release"))

(definer) @keyword
(definition_name) @function
(variable) @variable
(annotation) @attribute
(attribute_list ["#[" "]"] @punctuation.bracket)
(string) @string
(number) @number
(comment) @comment
(operator) @operator
(block ["{" "}"] @punctuation.bracket)
(parenthesized ["(" ")"] @punctuation.bracket)
(bracketed ["[" "]"] @punctuation.bracket)

(tag_bracket) @punctuation.bracket
(tag_name) @tag
(component_name) @type
(attribute_name) @attribute
(event_name) @attribute
(attribute "=" @operator)
