" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lyne', {
\ 'line': ['%'],
\ 'block': [],
\ 'strings': ['"', ''''],
\ 'long': [],
\ 'raw': 0,
\ 'char': 0,
\ 'var': '',
\ 'dash': '',
\ 'define': [],
\ 'icase': 0,
\ 'keyword': ['admin', 'after', 'and', 'andalso', 'auth', 'band', 'begin', 'bnot', 'bor', 'bsl', 'bsr', 'bxor', 'case', 'catch', 'component', 'define', 'div', 'end', 'export', 'fun', 'if', 'import', 'include', 'layout', 'middleware', 'module', 'not', 'not_found', 'of', 'or', 'orelse', 'page', 'permission', 'rate_limit', 'receive', 'record', 'rem', 'route', 'rpc', 'scheduled', 'server', 'service', 'try', 'when', 'xor'],
\ 'type': [],
\ 'constant': ['error', 'false', 'nil', 'ok', 'true', 'undefined'],
\ 'builtin': ['call', 'can', 'classes', 'context', 'isAllowed', 'is_allowed', 'live', 'live_channel', 'lyn_auth', 'lyn_db', 'lyn_page', 'lyn_permissions', 'lyn_queue', 'lyn_schedule', 'lyn_session', 'navigate', 'raw', 'set', 'state', 'z_index', 'z_index_current', 'z_index_next', 'z_index_release'],
\ })
let b:current_syntax = 'lyne'
