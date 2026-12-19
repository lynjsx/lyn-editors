" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lyncs', {
\ 'line': ['//'],
\ 'block': [['/*', '*/']],
\ 'strings': ['"""', '"'],
\ 'long': [],
\ 'raw': 0,
\ 'char': 1,
\ 'var': '',
\ 'dash': '',
\ 'define': ['class', 'interface', 'enum', 'record', 'struct'],
\ 'icase': 0,
\ 'keyword': ['abstract', 'as', 'async', 'await', 'base', 'break', 'case', 'catch', 'checked', 'class', 'const', 'continue', 'default', 'delegate', 'do', 'else', 'enum', 'event', 'explicit', 'extern', 'finally', 'for', 'foreach', 'from', 'get', 'goto', 'group', 'if', 'implicit', 'in', 'init', 'interface', 'internal', 'is', 'join', 'let', 'lock', 'nameof', 'namespace', 'new', 'operator', 'orderby', 'out', 'override', 'params', 'partial', 'private', 'protected', 'public', 'readonly', 'record', 'ref', 'return', 'sealed', 'select', 'set', 'sizeof', 'static', 'struct', 'switch', 'this', 'throw', 'try', 'typeof', 'unchecked', 'unsafe', 'using', 'value', 'var', 'virtual', 'volatile', 'when', 'where', 'while', 'yield'],
\ 'type': ['Admin', 'AdminType', 'Auth', 'Dict', 'LynAdmin', 'LynAuth', 'LynBase', 'LynCache', 'LynCall', 'LynDb', 'LynMail', 'LynNode', 'LynPermissions', 'LynQueue', 'LynSchedule', 'LynStorage', 'Middleware', 'Page', 'Permission', 'RateLimit', 'Route', 'Service', 'UploadedFile', 'bool', 'byte', 'char', 'decimal', 'double', 'dynamic', 'float', 'int', 'long', 'nint', 'nuint', 'object', 'sbyte', 'short', 'string', 'uint', 'ulong', 'ushort', 'void'],
\ 'constant': ['false', 'null', 'true'],
\ 'builtin': ['call', 'config', 'context', 'count', 'csrfToken', 'dict', 'dispatch', 'env', 'eq', 'fieldErrors', 'filter', 'isAllowed', 'is_allowed', 'jobProgress', 'list', 'live', 'liveNotify', 'lower', 'map', 'navigate', 'neq', 'rawHtml', 'size', 'state', 'str', 'stringMap', 'toDouble', 'toInt', 'trim', 'truthy', 'upper', 'validate', 'zIndex', 'zIndexConfigure', 'zIndexCssVars', 'zIndexCurrent', 'zIndexNext', 'zIndexRelease'],
\ })
let b:current_syntax = 'lyncs'
