; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]"))
((identifier) @keyword
  (#any-of? @keyword "admin" "alias" "and" "attr_accessor" "attr_reader" "attr_writer" "auth" "begin" "break" "case" "catch" "do" "else" "elsif" "end" "ensure" "extend" "for" "if" "in" "include" "lambda" "middleware" "next" "not" "or" "permission" "prepend" "private" "proc" "protected" "public" "raise" "rate_limit" "redo" "require" "require_relative" "rescue" "retry" "return" "route" "self" "service" "super" "then" "throw" "unless" "until" "when" "while" "yield"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "__FILE__" "__LINE__" "__dir__" "false" "nil" "true"))
((identifier) @function.builtin
  (#any-of? @function.builtin "call" "config" "context" "csrf_field" "csrf_token" "dispatch" "env" "isAllowed" "is_allowed" "job_progress" "live" "live_notify" "navigate" "raw_html" "redirect" "state" "url" "use_state" "validate" "z_index" "z_index_configure" "z_index_css_vars" "z_index_current" "z_index_next" "z_index_release"))

(definer) @keyword
(definition_name) @function
(variable) @variable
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
