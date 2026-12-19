" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lynt', {
\ 'line': ['#'],
\ 'block': [],
\ 'strings': ['"'],
\ 'long': [],
\ 'raw': 0,
\ 'char': 0,
\ 'var': '$',
\ 'dash': '',
\ 'define': ['proc', 'component'],
\ 'icase': 0,
\ 'keyword': ['Admin', 'Auth', 'Middleware', 'NoLayout', 'Permission', 'Public', 'RateLimit', 'Route', 'Scheduled', 'Server', 'Service', 'apply', 'break', 'catch', 'const', 'continue', 'else', 'elseif', 'error', 'eval', 'expr', 'finally', 'fn', 'for', 'foreach', 'global', 'if', 'let', 'namespace', 'on', 'package', 'proc', 'provide', 'require', 'return', 'set', 'source', 'switch', 'then', 'throw', 'trap', 'try', 'unset', 'uplevel', 'upvar', 'var', 'variable', 'while'],
\ 'type': [],
\ 'constant': ['false', 'nil', 'null', 'true', 'undefined'],
\ 'builtin': ['Cache', 'Db', 'Mail', 'Page', 'Permissions', 'Queue', 'Schedule', 'Session', 'Storage', 'after', 'append', 'array', 'binary', 'call', 'can', 'chan', 'check', 'clock', 'close', 'concat', 'context', 'dict', 'dispatch', 'encoding', 'exec', 'file', 'flush', 'format', 'gets', 'glob', 'head', 'incr', 'info', 'isAllowed', 'is_allowed', 'jarr', 'jbool', 'jnum', 'job_progress', 'jobj', 'join', 'jstr', 'lappend', 'lassign', 'lindex', 'linsert', 'list', 'live', 'live_channel', 'llength', 'lmap', 'lrange', 'lrepeat', 'lreplace', 'lsearch', 'lset', 'lsort', 'navigate', 'open', 'prop', 'puts', 'query', 'raw_html', 'read', 'redirect', 'regexp', 'regsub', 'scan', 'socket', 'split', 'state', 'status', 'string', 'subst', 'title', 'user', 'vwait', 'z_index', 'z_index_next', 'z_index_release'],
\ })
let b:current_syntax = 'lynt'
