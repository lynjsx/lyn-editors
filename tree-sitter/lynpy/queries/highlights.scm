; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "Any" "Callable" "Iterable" "Mapping" "Optional" "Page" "Sequence" "Union" "Ellipsis" "False" "None" "True"))
((identifier) @keyword
  (#any-of? @keyword "and" "as" "assert" "async" "await" "break" "case" "continue" "del" "elif" "else" "except" "finally" "for" "from" "global" "if" "import" "in" "is" "lambda" "match" "nonlocal" "not" "or" "pass" "raise" "return" "try" "while" "with" "yield"))
((identifier) @type.builtin
  (#any-of? @type.builtin "Any" "Callable" "Iterable" "Mapping" "Optional" "Page" "Sequence" "Union" "bool" "bytes" "dict" "float" "int" "list" "object" "set" "str" "tuple"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "Ellipsis" "False" "None" "True"))
((identifier) @function.builtin
  (#any-of? @function.builtin "call" "config" "context" "csrf_field" "csrf_token" "dispatch" "env" "isAllowed" "is_allowed" "job_progress" "live" "live_notify" "navigate" "raw_html" "redirect" "state" "use_state" "validate" "z_index" "z_index_configure" "z_index_css_vars" "z_index_current" "z_index_next" "z_index_release"))

(definer) @keyword
(definition_name) @function
(annotation) @attribute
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
