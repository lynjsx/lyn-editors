; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "Error" "None" "Ok" "Some" "Auth" "Cache" "Db" "Mail" "Page" "Permissions" "Queue" "Schedule" "Session" "Storage"))
((identifier) @keyword
  (#any-of? @keyword "admin" "and" "as" "asr" "auth" "begin" "do" "done" "downto" "else" "end" "exception" "for" "fun" "function" "if" "in" "include" "land" "lor" "lsl" "lsr" "lxor" "match" "middleware" "mod" "not" "of" "open" "permission" "raise" "rate_limit" "ratelimit" "rec" "ref" "route" "scheduled" "server" "service" "sig" "struct" "then" "to" "try" "val" "when" "while" "with"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "Error" "None" "Ok" "Some" "false" "null" "true"))
((identifier) @function.builtin
  (#any-of? @function.builtin "Auth" "Cache" "Db" "Mail" "Page" "Permissions" "Queue" "Schedule" "Session" "Storage" "call" "can" "check" "context" "dispatch" "head" "isAllowed" "is_allowed" "live" "live_channel" "navigate" "query" "raw_html" "redirect" "state" "status" "title" "user" "z_index" "z_index_current" "z_index_next" "z_index_release"))

(definer) @keyword
(definition_name) @function
(annotation) @attribute
(string) @string
(character) @string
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
