; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]"))
((identifier) @keyword
  (#any-of? @keyword "admin" "and" "auth" "break" "do" "else" "elseif" "end" "for" "goto" "if" "in" "local" "middleware" "not" "or" "param" "permission" "rate_limit" "repeat" "return" "route" "service" "then" "until" "while"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "false" "nil" "true"))
((identifier) @function.builtin
  (#any-of? @function.builtin "assert" "call" "context" "db" "dispatch" "error" "ipairs" "isAllowed" "is_allowed" "job_progress" "live" "live_notify" "navigate" "next" "pairs" "pcall" "raw_html" "require" "select" "state" "table_filter" "table_map" "table_merge" "tonumber" "tostring" "trim" "type" "unpack" "validate" "xpcall" "z_index" "z_index_configure" "z_index_css_vars" "z_index_current" "z_index_next" "z_index_release"))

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
