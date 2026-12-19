; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]"))
((identifier) @keyword
  (#any-of? @keyword "admin" "and" "auth" "bless" "catch" "cmp" "default" "defined" "delete" "die" "do" "each" "else" "elsif" "eq" "eval" "exists" "finally" "for" "foreach" "ge" "given" "grep" "gt" "if" "join" "keys" "last" "le" "length" "local" "lt" "map" "middleware" "my" "ne" "next" "no" "not" "or" "our" "permission" "pop" "push" "rate_limit" "redo" "ref" "require" "return" "route" "scalar" "service" "shift" "sort" "splice" "split" "state" "substr" "try" "unless" "unshift" "until" "use" "values" "warn" "when" "while" "xor"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "false" "true" "undef"))
((identifier) @function.builtin
  (#any-of? @function.builtin "call" "config" "context" "csrf_field" "csrf_token" "dispatch" "env" "isAllowed" "is_allowed" "job_progress" "live" "live_notify" "navigate" "raw_html" "redirect" "use_state" "validate" "z_index" "z_index_configure" "z_index_css_vars" "z_index_current" "z_index_next" "z_index_release"))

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
