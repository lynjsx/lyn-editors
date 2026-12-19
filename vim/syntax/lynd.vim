" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lynd', {
\ 'line': ['//'],
\ 'block': [['/*', '*/']],
\ 'strings': ['"""', '''''''', '"', ''''],
\ 'long': [],
\ 'raw': 0,
\ 'char': 0,
\ 'var': '',
\ 'dash': '',
\ 'define': ['class', 'enum', 'mixin', 'extension'],
\ 'icase': 0,
\ 'keyword': ['Admin', 'AdminField', 'Middleware', 'Permission', 'RateLimit', 'Route', 'Scheduled', 'Server', 'Service', 'abstract', 'as', 'async', 'await', 'base', 'break', 'case', 'catch', 'class', 'const', 'continue', 'default', 'do', 'else', 'enum', 'export', 'extends', 'extension', 'factory', 'final', 'finally', 'for', 'get', 'if', 'implements', 'import', 'in', 'interface', 'is', 'late', 'mixin', 'new', 'on', 'override', 'part', 'required', 'rethrow', 'return', 'sealed', 'set', 'static', 'super', 'switch', 'this', 'throw', 'try', 'typedef', 'var', 'while', 'with', 'yield'],
\ 'type': ['Auth', 'Cache', 'Config', 'Db', 'Dict', 'Env', 'Event', 'Future', 'List', 'Live', 'LynNode', 'LynQueue', 'LynRequest', 'LynResponse', 'LynSchedule', 'Mailer', 'Map', 'Mesh', 'Model', 'Object', 'Page', 'Permissions', 'Schema', 'ServiceAuth', 'Session', 'Set', 'Storage', 'Stream', 'String', 'Validator', 'bool', 'double', 'dynamic', 'int', 'num', 'void'],
\ 'constant': ['false', 'null', 'true'],
\ 'builtin': ['call', 'can', 'check', 'context', 'dispatch', 'head', 'isAllowed', 'is_allowed', 'jobProgress', 'live', 'liveChannel', 'navigate', 'query', 'rawHtml', 'redirect', 'state', 'status', 'table', 'title', 'truthy', 'user', 'zIndex', 'zIndexCurrent', 'zIndexNext', 'zIndexRelease'],
\ })
let b:current_syntax = 'lynd'
