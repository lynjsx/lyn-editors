" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lynmojo', {
\ 'line': ['#'],
\ 'block': [],
\ 'strings': ['"""', '''''''', '"', ''''],
\ 'long': [],
\ 'raw': 0,
\ 'char': 0,
\ 'var': '',
\ 'dash': '',
\ 'define': ['def', 'fn', 'struct', 'trait'],
\ 'icase': 0,
\ 'keyword': ['alias', 'and', 'as', 'assert', 'async', 'await', 'break', 'case', 'class', 'comptime', 'continue', 'def', 'deinit', 'del', 'elif', 'else', 'except', 'finally', 'fn', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'match', 'mut', 'nonlocal', 'not', 'or', 'out', 'owned', 'pass', 'raise', 'raises', 'read', 'ref', 'return', 'struct', 'trait', 'try', 'var', 'while', 'with', 'yield'],
\ 'type': ['AnyType', 'Bool', 'Boolable', 'CollectionElement', 'Copyable', 'DType', 'Dict', 'Equatable', 'Float16', 'Float32', 'Float64', 'Hashable', 'HtmlAttr', 'ImplicitlyCopyable', 'Int', 'Int16', 'Int32', 'Int64', 'Int8', 'List', 'LynVal', 'Movable', 'OpaquePointer', 'Optional', 'Pointer', 'Representable', 'SIMD', 'Scalar', 'Self', 'Set', 'Sized', 'Slice', 'Span', 'StaticString', 'String', 'StringSlice', 'Stringable', 'Tuple', 'UInt', 'UInt16', 'UInt32', 'UInt64', 'UInt8', 'UnsafePointer', 'Variant', 'Writable'],
\ 'constant': ['False', 'None', 'True'],
\ 'builtin': ['abs', 'append', 'call', 'contains_ci', 'context', 'ctx_get', 'ctx_provide', 'dispatch', 'enumerate', 'filter', 'format_money', 'initials', 'isAllowed', 'is_allowed', 'len', 'live', 'live_publish', 'live_use', 'lyn_arr', 'lyn_bool', 'lyn_float', 'lyn_int', 'lyn_json', 'lyn_null', 'lyn_obj', 'lyn_obj_raw', 'lyn_str', 'lyn_throw', 'lyn_throw_str', 'lyn_to_json', 'lyn_val', 'map', 'max', 'min', 'navigate', 'print', 'range', 'rpc_arg_bool', 'rpc_arg_float', 'rpc_arg_int', 'rpc_arg_str', 'rpc_arg_val', 'short_date', 'sorted', 'state', 'state_use', 'ucfirst', 'zip'],
\ })
let b:current_syntax = 'lynmojo'
