" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lynpa', {
\ 'line': ['//'],
\ 'block': [['(*', '*)']],
\ 'strings': [''''],
\ 'long': [],
\ 'raw': 0,
\ 'char': 0,
\ 'var': '',
\ 'dash': '',
\ 'define': ['function', 'procedure', 'unit', 'program', 'type'],
\ 'icase': 1,
\ 'keyword': ['Admin', 'Auth', 'Component', 'Layout', 'Middleware', 'NotFound', 'Page', 'Permission', 'Public', 'RateLimit', 'Route', 'Rpc', 'Schedule', 'Service', 'Unit', 'abstract', 'and', 'array', 'as', 'begin', 'break', 'case', 'cdecl', 'class', 'const', 'continue', 'default', 'div', 'do', 'downto', 'else', 'end', 'except', 'exit', 'external', 'file', 'finalization', 'finally', 'for', 'function', 'goto', 'if', 'implementation', 'in', 'inherited', 'initialization', 'inline', 'interface', 'is', 'let', 'mod', 'not', 'object', 'of', 'on', 'or', 'out', 'overload', 'override', 'packed', 'private', 'procedure', 'program', 'property', 'protected', 'public', 'published', 'raise', 'read', 'record', 'repeat', 'result', 'self', 'set', 'shl', 'shr', 'stdcall', 'then', 'threadvar', 'to', 'try', 'type', 'unit', 'until', 'uses', 'var', 'virtual', 'while', 'with', 'write', 'xor'],
\ 'type': ['AnsiChar', 'AnsiString', 'Boolean', 'Byte', 'Char', 'Currency', 'Double', 'Extended', 'Int64', 'Integer', 'LongInt', 'Pointer', 'QWord', 'RawByteString', 'Real', 'ShortInt', 'Single', 'SizeInt', 'SmallInt', 'String', 'TLynConfig', 'TLynNode', 'TLynQuery', 'TLynRequest', 'TLynResponse', 'TLynUploadedFile', 'TLynVal', 'TStringArray', 'TStringBuilder', 'TStringList', 'UnicodeString', 'Variant', 'WideChar', 'Word'],
\ 'constant': ['false', 'nil', 'null', 'true'],
\ 'builtin': ['LynArr', 'LynAuthCheck', 'LynAuthId', 'LynAuthLogin', 'LynAuthLogout', 'LynAuthUser', 'LynBool', 'LynCacheGet', 'LynCacheSet', 'LynDbExec', 'LynDbLastInsertId', 'LynDbQuery', 'LynDbQueryOne', 'LynDbTransaction', 'LynFloat', 'LynFrag', 'LynH', 'LynInt', 'LynLivePublish', 'LynMailSend', 'LynNull', 'LynObj', 'LynPageHead', 'LynPageMeta', 'LynPageNotFound', 'LynPagePath', 'LynPageRedirect', 'LynPageStatus', 'LynPageTitle', 'LynPermAssignRole', 'LynPermRegister', 'LynQueueDispatch', 'LynQueueProgress', 'LynQueueRegister', 'LynRaw', 'LynResHtml', 'LynResJson', 'LynResRedirect', 'LynResText', 'LynSessionDelete', 'LynSessionGet', 'LynSessionSet', 'LynStorageGet', 'LynStoragePut', 'LynStr', 'LynThrow', 'LynVal', 'LynValidate', 'call', 'can', 'classes', 'coalesce', 'concat', 'containsStr', 'containsText', 'context', 'count', 'endsWith', 'every', 'filter', 'find', 'formatMoney', 'hasKey', 'includes', 'isAllowed', 'is_allowed', 'join', 'keys', 'live', 'lower', 'map', 'merge', 'navigate', 'num', 'push', 'range', 'reverse', 'slice', 'some', 'sort', 'startsWith', 'state', 'str', 'sum', 'trimStr', 'truthy', 'upper', 'values', 'z_index', 'z_index_current', 'z_index_next', 'z_index_release'],
\ })
let b:current_syntax = 'lynpa'
