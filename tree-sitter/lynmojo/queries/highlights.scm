; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "AnyType" "Bool" "Boolable" "CollectionElement" "Copyable" "DType" "Dict" "Equatable" "Float16" "Float32" "Float64" "Hashable" "HtmlAttr" "ImplicitlyCopyable" "Int" "Int16" "Int32" "Int64" "Int8" "List" "LynVal" "Movable" "OpaquePointer" "Optional" "Pointer" "Representable" "SIMD" "Scalar" "Self" "Set" "Sized" "Slice" "Span" "StaticString" "String" "StringSlice" "Stringable" "Tuple" "UInt" "UInt16" "UInt32" "UInt64" "UInt8" "UnsafePointer" "Variant" "Writable" "False" "None" "True"))
((identifier) @keyword
  (#any-of? @keyword "alias" "and" "as" "assert" "async" "await" "break" "case" "class" "comptime" "continue" "deinit" "del" "elif" "else" "except" "finally" "for" "from" "global" "if" "import" "in" "is" "lambda" "match" "mut" "nonlocal" "not" "or" "out" "owned" "pass" "raise" "raises" "read" "ref" "return" "try" "var" "while" "with" "yield"))
((identifier) @type.builtin
  (#any-of? @type.builtin "AnyType" "Bool" "Boolable" "CollectionElement" "Copyable" "DType" "Dict" "Equatable" "Float16" "Float32" "Float64" "Hashable" "HtmlAttr" "ImplicitlyCopyable" "Int" "Int16" "Int32" "Int64" "Int8" "List" "LynVal" "Movable" "OpaquePointer" "Optional" "Pointer" "Representable" "SIMD" "Scalar" "Self" "Set" "Sized" "Slice" "Span" "StaticString" "String" "StringSlice" "Stringable" "Tuple" "UInt" "UInt16" "UInt32" "UInt64" "UInt8" "UnsafePointer" "Variant" "Writable"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "False" "None" "True"))
((identifier) @function.builtin
  (#any-of? @function.builtin "abs" "append" "call" "contains_ci" "context" "ctx_get" "ctx_provide" "dispatch" "enumerate" "filter" "format_money" "initials" "isAllowed" "is_allowed" "len" "live" "live_publish" "live_use" "lyn_arr" "lyn_bool" "lyn_float" "lyn_int" "lyn_json" "lyn_null" "lyn_obj" "lyn_obj_raw" "lyn_str" "lyn_throw" "lyn_throw_str" "lyn_to_json" "lyn_val" "map" "max" "min" "navigate" "print" "range" "rpc_arg_bool" "rpc_arg_float" "rpc_arg_int" "rpc_arg_str" "rpc_arg_val" "short_date" "sorted" "state" "state_use" "ucfirst" "zip"))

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
