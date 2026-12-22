; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "Admin" "Auth" "Component" "Layout" "Middleware" "Module" "NotFound" "Page" "Permission" "Public" "RateLimit" "Route" "Rpc" "Schedule" "Service" "Bool" "Box" "Dec" "Dict" "F32" "F64" "Frac" "I128" "I16" "I32" "I64" "I8" "Int" "List" "Num" "Option" "Result" "Set" "Str" "Try" "U128" "U16" "U32" "U64" "U8" "Err" "False" "None" "Ok" "Some" "True" "Cache" "Db" "Env" "Html" "Http" "Lyn" "LynCrypto" "Mail" "Queue" "State" "Storage"))
((identifier) @keyword
  (#any-of? @keyword "Admin" "Auth" "Component" "Layout" "Middleware" "Module" "NotFound" "Page" "Permission" "Public" "RateLimit" "Route" "Rpc" "Schedule" "Service" "and" "as" "break" "continue" "crash" "dbg" "else" "expect" "expects" "exposing" "for" "if" "in" "is" "match" "module" "or" "package" "packages" "provides" "return" "then" "try" "when" "while"))
((identifier) @type.builtin
  (#any-of? @type.builtin "Bool" "Box" "Dec" "Dict" "F32" "F64" "Frac" "I128" "I16" "I32" "I64" "I8" "Int" "List" "Num" "Option" "Result" "Set" "Str" "Try" "U128" "U16" "U32" "U64" "U8"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "Err" "False" "None" "Ok" "Some" "True" "false" "null" "true"))
((identifier) @function.builtin
  (#any-of? @function.builtin "Cache" "Db" "Env" "Html" "Http" "Lyn" "LynCrypto" "Mail" "Queue" "State" "Storage" "append" "as_bool" "as_int" "as_str" "call" "can" "classes" "coalesce" "context" "el" "encodeURIComponent" "entries" "escape" "filter" "format_money" "fragment" "get_bool" "get_int" "get_str" "has_key" "isAllowed" "is_allowed" "is_null" "items" "join_with" "keep_if" "len" "live" "map" "navigate" "push" "raw" "safe_url" "state" "sublist" "trim" "truthy" "val"))

(definer) @keyword
(definition_name) @function
(variable) @variable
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
