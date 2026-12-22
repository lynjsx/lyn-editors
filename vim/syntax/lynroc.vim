" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lynroc', {
\ 'line': ['#'],
\ 'block': [],
\ 'strings': ['"""', '"'],
\ 'long': [],
\ 'raw': 0,
\ 'char': 1,
\ 'var': '$',
\ 'dash': '',
\ 'define': ['app', 'platform', 'import', 'var'],
\ 'icase': 0,
\ 'keyword': ['Admin', 'Auth', 'Component', 'Layout', 'Middleware', 'Module', 'NotFound', 'Page', 'Permission', 'Public', 'RateLimit', 'Route', 'Rpc', 'Schedule', 'Service', 'and', 'app', 'as', 'break', 'continue', 'crash', 'dbg', 'else', 'expect', 'expects', 'exposing', 'for', 'if', 'import', 'in', 'is', 'match', 'module', 'or', 'package', 'packages', 'platform', 'provides', 'return', 'then', 'try', 'var', 'when', 'while'],
\ 'type': ['Bool', 'Box', 'Dec', 'Dict', 'F32', 'F64', 'Frac', 'I128', 'I16', 'I32', 'I64', 'I8', 'Int', 'List', 'Num', 'Option', 'Result', 'Set', 'Str', 'Try', 'U128', 'U16', 'U32', 'U64', 'U8'],
\ 'constant': ['Err', 'False', 'None', 'Ok', 'Some', 'True', 'false', 'null', 'true'],
\ 'builtin': ['Cache', 'Db', 'Env', 'Html', 'Http', 'Lyn', 'LynCrypto', 'Mail', 'Queue', 'State', 'Storage', 'append', 'as_bool', 'as_int', 'as_str', 'call', 'can', 'classes', 'coalesce', 'context', 'el', 'encodeURIComponent', 'entries', 'escape', 'filter', 'format_money', 'fragment', 'get_bool', 'get_int', 'get_str', 'has_key', 'isAllowed', 'is_allowed', 'is_null', 'items', 'join_with', 'keep_if', 'len', 'live', 'map', 'navigate', 'push', 'raw', 'safe_url', 'state', 'sublist', 'trim', 'truthy', 'val'],
\ })
let b:current_syntax = 'lynroc'
