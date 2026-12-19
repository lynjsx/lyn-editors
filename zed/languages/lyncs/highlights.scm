; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "Admin" "AdminType" "Auth" "Dict" "LynAdmin" "LynAuth" "LynBase" "LynCache" "LynCall" "LynDb" "LynMail" "LynNode" "LynPermissions" "LynQueue" "LynSchedule" "LynStorage" "Middleware" "Page" "Permission" "RateLimit" "Route" "Service" "UploadedFile"))
((identifier) @keyword
  (#any-of? @keyword "abstract" "as" "async" "await" "base" "break" "case" "catch" "checked" "const" "continue" "default" "delegate" "do" "else" "event" "explicit" "extern" "finally" "for" "foreach" "from" "get" "goto" "group" "if" "implicit" "in" "init" "internal" "is" "join" "let" "lock" "nameof" "namespace" "new" "operator" "orderby" "out" "override" "params" "partial" "private" "protected" "public" "readonly" "ref" "return" "sealed" "select" "set" "sizeof" "static" "switch" "this" "throw" "try" "typeof" "unchecked" "unsafe" "using" "value" "var" "virtual" "volatile" "when" "where" "while" "yield"))
((identifier) @type.builtin
  (#any-of? @type.builtin "Admin" "AdminType" "Auth" "Dict" "LynAdmin" "LynAuth" "LynBase" "LynCache" "LynCall" "LynDb" "LynMail" "LynNode" "LynPermissions" "LynQueue" "LynSchedule" "LynStorage" "Middleware" "Page" "Permission" "RateLimit" "Route" "Service" "UploadedFile" "bool" "byte" "char" "decimal" "double" "dynamic" "float" "int" "long" "nint" "nuint" "object" "sbyte" "short" "string" "uint" "ulong" "ushort" "void"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "false" "null" "true"))
((identifier) @function.builtin
  (#any-of? @function.builtin "call" "config" "context" "count" "csrfToken" "dict" "dispatch" "env" "eq" "fieldErrors" "filter" "isAllowed" "is_allowed" "jobProgress" "list" "live" "liveNotify" "lower" "map" "navigate" "neq" "rawHtml" "size" "state" "str" "stringMap" "toDouble" "toInt" "trim" "truthy" "upper" "validate" "zIndex" "zIndexConfigure" "zIndexCssVars" "zIndexCurrent" "zIndexNext" "zIndexRelease"))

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
