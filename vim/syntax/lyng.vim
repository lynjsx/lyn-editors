" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lyng', {
\ 'line': ['//'],
\ 'block': [['/*', '*/']],
\ 'strings': ['"', '`'],
\ 'long': [],
\ 'raw': 0,
\ 'char': 1,
\ 'var': '',
\ 'dash': '',
\ 'define': ['func', 'type'],
\ 'icase': 0,
\ 'keyword': ['admin', 'async', 'auth', 'await', 'break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else', 'fallthrough', 'for', 'func', 'go', 'goto', 'if', 'import', 'interface', 'map', 'middleware', 'package', 'permission', 'range', 'ratelimit', 'return', 'route', 'select', 'service', 'struct', 'switch', 'type', 'var'],
\ 'type': ['Attr', 'CallOption', 'Event', 'EventTarget', 'Handler', 'LiveBinding', 'LiveTrackResult', 'NavOption', 'Node', 'Response', 'RpcError', 'UploadRules', 'UploadedFile', 'any', 'bool', 'byte', 'comparable', 'complex128', 'complex64', 'error', 'float32', 'float64', 'int', 'int16', 'int32', 'int64', 'int8', 'rune', 'string', 'uint', 'uint16', 'uint32', 'uint64', 'uint8', 'uintptr'],
\ 'constant': ['false', 'iota', 'nil', 'true'],
\ 'builtin': ['Any', 'Call', 'CallBody', 'CallCredentials', 'CallHeaders', 'CallLazy', 'CallMethod', 'Context', 'Cookie', 'Count', 'Element', 'FakeUploadedFile', 'Filter', 'FindOr', 'Float', 'FormatNumber', 'Fragment', 'If', 'Int', 'IsAllowed', 'Keys', 'Live', 'LiveChannel', 'Map', 'MapIndexed', 'MapSlice', 'Navigate', 'NewRpcError', 'PageContext', 'PageCookie', 'PageHead', 'PageNotFound', 'PagePath', 'PageRedirect', 'PageRequest', 'PageStatus', 'PageTitle', 'PageURL', 'Query', 'QueryBool', 'QueryInt', 'RawHTML', 'RegisterAdmin', 'RegisterPermission', 'Request', 'RequirePermission', 'ResponseWriter', 'SetCookie', 'State', 'Str', 'Substr', 'Sum', 'SumBy', 'SumSlice', 'Text', 'TrackLiveReads', 'UploadedFileFromContext', 'UploadedFileFromHeader', 'UploadedFilesFromContext', 'Values', 'WithHTTP', 'WithReload', 'WithReplace', 'WithShallow', 'WithTitle', 'WithUploadedFiles', 'ZIndex', 'ZIndexCSSVars', 'ZIndexConfigure', 'ZIndexCurrent', 'ZIndexLayers', 'ZIndexNext', 'ZIndexRelease', 'ZIndexReset', 'ZIndexStack', 'append', 'cap', 'clear', 'close', 'copy', 'delete', 'isAllowed', 'is_allowed', 'len', 'make', 'max', 'min', 'new', 'panic', 'print', 'println', 'recover'],
\ })
let b:current_syntax = 'lyng'
