; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "LynAdmin" "LynAuth" "LynCache" "LynCall" "LynDb" "LynMail" "LynNode" "LynPermissions" "LynQueue" "LynSchedule" "LynStorage" "Page"))
((identifier) @keyword
  (#any-of? @keyword "abstract" "assert" "break" "case" "catch" "continue" "default" "do" "else" "final" "finally" "for" "if" "implements" "import" "instanceof" "native" "new" "non-sealed" "package" "permits" "private" "protected" "public" "return" "sealed" "static" "strictfp" "switch" "synchronized" "this" "throw" "throws" "transient" "try" "var" "volatile" "while" "yield"))
((identifier) @type.builtin
  (#any-of? @type.builtin "LynAdmin" "LynAuth" "LynCache" "LynCall" "LynDb" "LynMail" "LynNode" "LynPermissions" "LynQueue" "LynSchedule" "LynStorage" "Page" "boolean" "byte" "char" "double" "extends" "float" "int" "long" "short" "super" "void"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "false" "null" "true"))
((identifier) @function.builtin
  (#any-of? @function.builtin "call" "config" "context" "count" "csrfToken" "dispatch" "env" "eq" "fieldErrors" "filter" "get" "isAllowed" "is_allowed" "jobProgress" "listOf" "live" "liveNotify" "lower" "map" "mapOf" "navigate" "neq" "rawHtml" "size" "state" "str" "stringMap" "toDouble" "toInt" "trim" "truthy" "upper" "validate" "zIndex" "zIndexConfigure" "zIndexCssVars" "zIndexCurrent" "zIndexNext" "zIndexRelease"))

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
