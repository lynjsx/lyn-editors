; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "Admin" "Middleware" "NoLayout" "Permission" "Public" "RateLimit" "Route" "Scheduled" "Server" "Service" "Auth" "BitArray" "Bool" "Db" "Dict" "Float" "Int" "List" "Node" "Option" "Page" "Permissions" "Result" "Session" "String" "Error" "False" "Nil" "None" "Ok" "Some" "True" "Cache" "Mail" "Queue" "Schedule" "Storage"))
((identifier) @keyword
  (#any-of? @keyword "Admin" "Middleware" "NoLayout" "Permission" "Public" "RateLimit" "Route" "Scheduled" "Server" "Service" "as" "assert" "async" "await" "case" "catch" "echo" "else" "external" "if" "import" "let" "opaque" "panic" "pub" "return" "todo" "try" "use" "var"))
((identifier) @type.builtin
  (#any-of? @type.builtin "Auth" "BitArray" "Bool" "Db" "Dict" "Float" "Int" "List" "Node" "Option" "Page" "Permissions" "Result" "Session" "String"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "Error" "False" "Nil" "None" "Ok" "Some" "True" "false" "null" "true" "undefined"))
((identifier) @function.builtin
  (#any-of? @function.builtin "Cache" "Mail" "Queue" "Schedule" "Storage" "call" "can" "check" "context" "context_set" "dispatch" "head" "isAllowed" "is_allowed" "job_progress" "live" "live_channel" "navigate" "prop" "query" "raw_html" "redirect" "state" "status" "title" "user" "z_index" "z_index_next" "z_index_release"))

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
