" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lyno', {
\ 'line': [],
\ 'block': [['(*', '*)']],
\ 'strings': ['"'],
\ 'long': [['{|', '|}']],
\ 'raw': 0,
\ 'char': 1,
\ 'var': '',
\ 'dash': '',
\ 'define': ['let', 'module', 'type'],
\ 'icase': 0,
\ 'keyword': ['admin', 'and', 'as', 'asr', 'auth', 'begin', 'do', 'done', 'downto', 'else', 'end', 'exception', 'for', 'fun', 'function', 'if', 'in', 'include', 'land', 'let', 'lor', 'lsl', 'lsr', 'lxor', 'match', 'middleware', 'mod', 'module', 'not', 'of', 'open', 'permission', 'raise', 'rate_limit', 'ratelimit', 'rec', 'ref', 'route', 'scheduled', 'server', 'service', 'sig', 'struct', 'then', 'to', 'try', 'type', 'val', 'when', 'while', 'with'],
\ 'type': [],
\ 'constant': ['Error', 'None', 'Ok', 'Some', 'false', 'null', 'true'],
\ 'builtin': ['Auth', 'Cache', 'Db', 'Mail', 'Page', 'Permissions', 'Queue', 'Schedule', 'Session', 'Storage', 'call', 'can', 'check', 'context', 'dispatch', 'head', 'isAllowed', 'is_allowed', 'live', 'live_channel', 'navigate', 'query', 'raw_html', 'redirect', 'state', 'status', 'title', 'user', 'z_index', 'z_index_current', 'z_index_next', 'z_index_release'],
\ })
let b:current_syntax = 'lyno'
