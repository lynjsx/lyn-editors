" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lyns', {
\ 'line': ['//'],
\ 'block': [['/*', '*/']],
\ 'strings': ['"""', '"'],
\ 'long': [],
\ 'raw': 0,
\ 'char': 0,
\ 'var': '',
\ 'dash': '',
\ 'define': ['func', 'struct', 'class', 'enum', 'protocol', 'extension'],
\ 'icase': 0,
\ 'keyword': ['Admin', 'Middleware', 'NoLayout', 'Permission', 'Public', 'RateLimit', 'Route', 'Scheduled', 'Self', 'Server', 'Service', 'as', 'async', 'await', 'break', 'case', 'catch', 'class', 'continue', 'default', 'defer', 'deinit', 'do', 'else', 'enum', 'extension', 'fallthrough', 'fileprivate', 'final', 'for', 'func', 'guard', 'if', 'import', 'in', 'init', 'inout', 'internal', 'is', 'lazy', 'let', 'mutating', 'nonmutating', 'open', 'override', 'private', 'protocol', 'public', 'repeat', 'rethrows', 'return', 'self', 'static', 'struct', 'subscript', 'super', 'switch', 'throw', 'throws', 'try', 'typealias', 'unowned', 'var', 'weak', 'where', 'while'],
\ 'type': ['Any', 'Array', 'Auth', 'Bool', 'Data', 'Date', 'Db', 'Dictionary', 'Double', 'Error', 'Event', 'Float', 'Int', 'Int64', 'LynNode', 'LynRequest', 'LynResponse', 'Model', 'Optional', 'Page', 'Permissions', 'Result', 'Schema', 'Session', 'Set', 'String', 'URL', 'UploadedFile', 'Void'],
\ 'constant': ['false', 'nil', 'true'],
\ 'builtin': ['Cache', 'Mail', 'Mesh', 'Queue', 'Schedule', 'Storage', 'Validator', 'call', 'can', 'check', 'context', 'dispatch', 'head', 'isAllowed', 'is_allowed', 'jobProgress', 'live', 'liveChannel', 'navigate', 'query', 'rawHtml', 'redirect', 'state', 'status', 'table', 'title', 'user', 'zIndex', 'zIndexCurrent', 'zIndexNext', 'zIndexRelease'],
\ })
let b:current_syntax = 'lyns'
