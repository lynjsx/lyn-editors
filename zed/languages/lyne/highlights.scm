; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]"))
((identifier) @keyword
  (#any-of? @keyword "admin" "after" "and" "andalso" "auth" "band" "begin" "bnot" "bor" "bsl" "bsr" "bxor" "case" "catch" "component" "define" "div" "end" "export" "fun" "if" "import" "include" "layout" "middleware" "module" "not" "not_found" "of" "or" "orelse" "page" "permission" "rate_limit" "receive" "record" "rem" "route" "rpc" "scheduled" "server" "service" "try" "when" "xor"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "error" "false" "nil" "ok" "true" "undefined"))
((identifier) @function.builtin
  (#any-of? @function.builtin "call" "can" "classes" "context" "isAllowed" "is_allowed" "live" "live_channel" "lyn_auth" "lyn_db" "lyn_page" "lyn_permissions" "lyn_queue" "lyn_schedule" "lyn_session" "navigate" "raw" "set" "state" "z_index" "z_index_current" "z_index_next" "z_index_release"))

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
