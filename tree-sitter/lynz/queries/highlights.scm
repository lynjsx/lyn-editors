; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "Admin" "Cache" "Db" "Event" "Handler" "Mail" "Node" "Permissions" "Queue" "Request" "Response" "Schedule" "Storage" "UploadRules" "UploadedFile"))
((identifier) @keyword
  (#any-of? @keyword "admin" "align" "allowzero" "and" "asm" "async" "auth" "await" "break" "callconv" "catch" "comptime" "const" "continue" "defer" "else" "enum" "errdefer" "error" "export" "extern" "for" "if" "inline" "linksection" "middleware" "noinline" "nosuspend" "opaque" "or" "orelse" "packed" "permission" "pub" "ratelimit" "resume" "return" "route" "service" "struct" "suspend" "switch" "test" "threadlocal" "try" "union" "unreachable" "var" "volatile" "while"))
((identifier) @type.builtin
  (#any-of? @type.builtin "Admin" "Cache" "Db" "Event" "Handler" "Mail" "Node" "Permissions" "Queue" "Request" "Response" "Schedule" "Storage" "UploadRules" "UploadedFile"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "false" "null" "true" "undefined"))
((identifier) @function.builtin
  (#any-of? @function.builtin "call" "context" "dispatch" "isAllowed" "is_allowed" "jobProgress" "live" "liveChannel" "liveNotify" "navigate" "pageHead" "pageRedirect" "pageStatus" "pageTitle" "rawHtml" "state" "validate" "zIndex" "zIndexConfigure" "zIndexCssVars" "zIndexCurrent" "zIndexNext" "zIndexRelease"))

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
