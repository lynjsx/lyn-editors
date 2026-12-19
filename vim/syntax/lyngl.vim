" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lyngl', {
\ 'line': ['//'],
\ 'block': [],
\ 'strings': ['"'],
\ 'long': [],
\ 'raw': 0,
\ 'char': 0,
\ 'var': '',
\ 'dash': '',
\ 'define': ['fn', 'type', 'const'],
\ 'icase': 0,
\ 'keyword': ['Admin', 'Middleware', 'NoLayout', 'Permission', 'Public', 'RateLimit', 'Route', 'Scheduled', 'Server', 'Service', 'as', 'assert', 'async', 'await', 'case', 'catch', 'const', 'echo', 'else', 'external', 'fn', 'if', 'import', 'let', 'opaque', 'panic', 'pub', 'return', 'todo', 'try', 'type', 'use', 'var'],
\ 'type': ['Auth', 'BitArray', 'Bool', 'Db', 'Dict', 'Float', 'Int', 'List', 'Node', 'Option', 'Page', 'Permissions', 'Result', 'Session', 'String'],
\ 'constant': ['Error', 'False', 'Nil', 'None', 'Ok', 'Some', 'True', 'false', 'null', 'true', 'undefined'],
\ 'builtin': ['Cache', 'Mail', 'Queue', 'Schedule', 'Storage', 'call', 'can', 'check', 'context', 'context_set', 'dispatch', 'head', 'isAllowed', 'is_allowed', 'job_progress', 'live', 'live_channel', 'navigate', 'prop', 'query', 'raw_html', 'redirect', 'state', 'status', 'title', 'user', 'z_index', 'z_index_next', 'z_index_release'],
\ })
let b:current_syntax = 'lyngl'
