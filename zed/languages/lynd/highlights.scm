; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "Admin" "AdminField" "Middleware" "Permission" "RateLimit" "Route" "Scheduled" "Server" "Service" "Auth" "Cache" "Config" "Db" "Dict" "Env" "Event" "Future" "List" "Live" "LynNode" "LynQueue" "LynRequest" "LynResponse" "LynSchedule" "Mailer" "Map" "Mesh" "Model" "Object" "Page" "Permissions" "Schema" "ServiceAuth" "Session" "Set" "Storage" "Stream" "String" "Validator"))
((identifier) @keyword
  (#any-of? @keyword "Admin" "AdminField" "Middleware" "Permission" "RateLimit" "Route" "Scheduled" "Server" "Service" "abstract" "as" "async" "await" "base" "break" "case" "catch" "const" "continue" "default" "do" "else" "export" "extends" "factory" "final" "finally" "for" "get" "if" "implements" "import" "in" "interface" "is" "late" "new" "on" "override" "part" "required" "rethrow" "return" "sealed" "set" "static" "super" "switch" "this" "throw" "try" "typedef" "var" "while" "with" "yield"))
((identifier) @type.builtin
  (#any-of? @type.builtin "Auth" "Cache" "Config" "Db" "Dict" "Env" "Event" "Future" "List" "Live" "LynNode" "LynQueue" "LynRequest" "LynResponse" "LynSchedule" "Mailer" "Map" "Mesh" "Model" "Object" "Page" "Permissions" "Schema" "ServiceAuth" "Session" "Set" "Storage" "Stream" "String" "Validator" "bool" "double" "dynamic" "int" "num" "void"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "false" "null" "true"))
((identifier) @function.builtin
  (#any-of? @function.builtin "call" "can" "check" "context" "dispatch" "head" "isAllowed" "is_allowed" "jobProgress" "live" "liveChannel" "navigate" "query" "rawHtml" "redirect" "state" "status" "table" "title" "truthy" "user" "zIndex" "zIndexCurrent" "zIndexNext" "zIndexRelease"))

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
