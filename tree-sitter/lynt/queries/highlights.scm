; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "Admin" "Auth" "Middleware" "NoLayout" "Permission" "Public" "RateLimit" "Route" "Scheduled" "Server" "Service" "Cache" "Db" "Mail" "Page" "Permissions" "Queue" "Schedule" "Session" "Storage"))
((identifier) @keyword
  (#any-of? @keyword "Admin" "Auth" "Middleware" "NoLayout" "Permission" "Public" "RateLimit" "Route" "Scheduled" "Server" "Service" "apply" "break" "catch" "const" "continue" "else" "elseif" "error" "eval" "expr" "finally" "fn" "for" "foreach" "global" "if" "let" "namespace" "on" "package" "provide" "require" "return" "set" "source" "switch" "then" "throw" "trap" "try" "unset" "uplevel" "upvar" "var" "variable" "while"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "false" "nil" "null" "true" "undefined"))
((identifier) @function.builtin
  (#any-of? @function.builtin "Cache" "Db" "Mail" "Page" "Permissions" "Queue" "Schedule" "Session" "Storage" "after" "append" "array" "binary" "call" "can" "chan" "check" "clock" "close" "concat" "context" "dict" "dispatch" "encoding" "exec" "file" "flush" "format" "gets" "glob" "head" "incr" "info" "isAllowed" "is_allowed" "jarr" "jbool" "jnum" "job_progress" "jobj" "join" "jstr" "lappend" "lassign" "lindex" "linsert" "list" "live" "live_channel" "llength" "lmap" "lrange" "lrepeat" "lreplace" "lsearch" "lset" "lsort" "navigate" "open" "prop" "puts" "query" "raw_html" "read" "redirect" "regexp" "regsub" "scan" "socket" "split" "state" "status" "string" "subst" "title" "user" "vwait" "z_index" "z_index_next" "z_index_release"))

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
