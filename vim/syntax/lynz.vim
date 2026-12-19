" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lynz', {
\ 'line': ['//'],
\ 'block': [],
\ 'strings': ['"'],
\ 'long': [],
\ 'raw': 0,
\ 'char': 1,
\ 'var': '',
\ 'dash': '',
\ 'define': ['fn'],
\ 'icase': 0,
\ 'keyword': ['admin', 'align', 'allowzero', 'and', 'asm', 'async', 'auth', 'await', 'break', 'callconv', 'catch', 'comptime', 'const', 'continue', 'defer', 'else', 'enum', 'errdefer', 'error', 'export', 'extern', 'fn', 'for', 'if', 'inline', 'linksection', 'middleware', 'noinline', 'nosuspend', 'opaque', 'or', 'orelse', 'packed', 'permission', 'pub', 'ratelimit', 'resume', 'return', 'route', 'service', 'struct', 'suspend', 'switch', 'test', 'threadlocal', 'try', 'union', 'unreachable', 'var', 'volatile', 'while'],
\ 'type': ['Admin', 'Cache', 'Db', 'Event', 'Handler', 'Mail', 'Node', 'Permissions', 'Queue', 'Request', 'Response', 'Schedule', 'Storage', 'UploadRules', 'UploadedFile'],
\ 'constant': ['false', 'null', 'true', 'undefined'],
\ 'builtin': ['call', 'context', 'dispatch', 'isAllowed', 'is_allowed', 'jobProgress', 'live', 'liveChannel', 'liveNotify', 'navigate', 'pageHead', 'pageRedirect', 'pageStatus', 'pageTitle', 'rawHtml', 'state', 'validate', 'zIndex', 'zIndexConfigure', 'zIndexCssVars', 'zIndexCurrent', 'zIndexNext', 'zIndexRelease'],
\ })
let b:current_syntax = 'lynz'
