; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "Admin" "Auth" "Endpoint" "Init" "Job" "Layout" "NoLayout" "NotFound" "Permission" "Public" "RateLimit" "Route" "Rpc" "Scheduled" "Service" "NULL"))
((identifier) @keyword
  (#any-of? @keyword "Admin" "Auth" "Endpoint" "Init" "Job" "Layout" "NoLayout" "NotFound" "Permission" "Public" "RateLimit" "Route" "Rpc" "Scheduled" "Service" "alignas" "alignof" "auto" "break" "case" "catch" "co_await" "co_return" "co_yield" "concept" "const" "const_cast" "consteval" "constinit" "continue" "decltype" "default" "define" "delete" "do" "dynamic_cast" "elif" "else" "endif" "error" "explicit" "extern" "final" "for" "friend" "goto" "if" "ifdef" "ifndef" "line" "mutable" "new" "noexcept" "operator" "override" "pragma" "private" "protected" "public" "reinterpret_cast" "requires" "return" "sizeof" "static_cast" "switch" "template" "this" "thread_local" "throw" "try" "typedef" "typename" "undef" "union" "using" "virtual" "volatile" "warning" "while"))
((identifier) @type.builtin
  (#any-of? @type.builtin "constexpr" "inline" "static"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "NULL" "false" "nullptr" "true"))
((identifier) @function.builtin
  (#any-of? @function.builtin "isAllowed" "is_allowed"))

(definer) @keyword
(definition_name) @function
(annotation) @attribute
(string) @string
(character) @string
(preprocessor) @keyword.directive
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
