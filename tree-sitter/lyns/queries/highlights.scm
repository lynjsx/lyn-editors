; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "Admin" "Middleware" "NoLayout" "Permission" "Public" "RateLimit" "Route" "Scheduled" "Self" "Server" "Service" "Any" "Array" "Auth" "Bool" "Data" "Date" "Db" "Dictionary" "Double" "Error" "Event" "Float" "Int" "Int64" "LynNode" "LynRequest" "LynResponse" "Model" "Optional" "Page" "Permissions" "Result" "Schema" "Session" "Set" "String" "URL" "UploadedFile" "Void" "Cache" "Mail" "Mesh" "Queue" "Schedule" "Storage" "Validator"))
((identifier) @keyword
  (#any-of? @keyword "Admin" "Middleware" "NoLayout" "Permission" "Public" "RateLimit" "Route" "Scheduled" "Self" "Server" "Service" "as" "async" "await" "break" "case" "catch" "continue" "default" "defer" "deinit" "do" "else" "fallthrough" "fileprivate" "final" "for" "guard" "if" "import" "in" "init" "inout" "internal" "is" "lazy" "let" "mutating" "nonmutating" "open" "override" "private" "public" "repeat" "rethrows" "return" "self" "static" "subscript" "super" "switch" "throw" "throws" "try" "typealias" "unowned" "var" "weak" "where" "while"))
((identifier) @type.builtin
  (#any-of? @type.builtin "Any" "Array" "Auth" "Bool" "Data" "Date" "Db" "Dictionary" "Double" "Error" "Event" "Float" "Int" "Int64" "LynNode" "LynRequest" "LynResponse" "Model" "Optional" "Page" "Permissions" "Result" "Schema" "Session" "Set" "String" "URL" "UploadedFile" "Void"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "false" "nil" "true"))
((identifier) @function.builtin
  (#any-of? @function.builtin "Cache" "Mail" "Mesh" "Queue" "Schedule" "Storage" "Validator" "call" "can" "check" "context" "dispatch" "head" "isAllowed" "is_allowed" "jobProgress" "live" "liveChannel" "navigate" "query" "rawHtml" "redirect" "state" "status" "table" "title" "user" "zIndex" "zIndexCurrent" "zIndexNext" "zIndexRelease"))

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
