; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "Auth" "Cache" "Mailer" "Page" "Permissions" "Query" "Queue" "Repo" "Schedule" "Session" "Storage"))
((identifier) @keyword
  (#any-of? @keyword "admin" "after" "alias" "and" "auth" "case" "catch" "component" "cond" "defimpl" "defprotocol" "defstruct" "do" "else" "end" "fn" "for" "if" "import" "in" "middleware" "not" "or" "permission" "raise" "rate_limit" "receive" "require" "rescue" "route" "scheduled" "server" "service" "throw" "try" "unless" "use" "when" "with"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "false" "nil" "true"))
((identifier) @function.builtin
  (#any-of? @function.builtin "Auth" "Cache" "Mailer" "Page" "Permissions" "Query" "Queue" "Repo" "Schedule" "Session" "Storage" "all" "call" "can" "check" "context" "db" "dispatch" "get" "head" "isAllowed" "is_allowed" "job_progress" "live" "live_channel" "navigate" "order_by" "raw_html" "redirect" "state" "status" "title" "use_state" "user" "where" "z_index" "z_index_current" "z_index_next" "z_index_release"))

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
