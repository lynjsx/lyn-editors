" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lynj', {
\ 'line': ['//'],
\ 'block': [['/*', '*/']],
\ 'strings': ['"""', '"'],
\ 'long': [],
\ 'raw': 0,
\ 'char': 1,
\ 'var': '',
\ 'dash': '',
\ 'define': ['class', 'interface', 'enum', 'record'],
\ 'icase': 0,
\ 'keyword': ['abstract', 'assert', 'break', 'case', 'catch', 'class', 'continue', 'default', 'do', 'else', 'enum', 'final', 'finally', 'for', 'if', 'implements', 'import', 'instanceof', 'interface', 'native', 'new', 'non-sealed', 'package', 'permits', 'private', 'protected', 'public', 'record', 'return', 'sealed', 'static', 'strictfp', 'switch', 'synchronized', 'this', 'throw', 'throws', 'transient', 'try', 'var', 'volatile', 'while', 'yield'],
\ 'type': ['LynAdmin', 'LynAuth', 'LynCache', 'LynCall', 'LynDb', 'LynMail', 'LynNode', 'LynPermissions', 'LynQueue', 'LynSchedule', 'LynStorage', 'Page', 'boolean', 'byte', 'char', 'double', 'extends', 'float', 'int', 'long', 'short', 'super', 'void'],
\ 'constant': ['false', 'null', 'true'],
\ 'builtin': ['call', 'config', 'context', 'count', 'csrfToken', 'dispatch', 'env', 'eq', 'fieldErrors', 'filter', 'get', 'isAllowed', 'is_allowed', 'jobProgress', 'listOf', 'live', 'liveNotify', 'lower', 'map', 'mapOf', 'navigate', 'neq', 'rawHtml', 'size', 'state', 'str', 'stringMap', 'toDouble', 'toInt', 'trim', 'truthy', 'upper', 'validate', 'zIndex', 'zIndexConfigure', 'zIndexCssVars', 'zIndexCurrent', 'zIndexNext', 'zIndexRelease'],
\ })
let b:current_syntax = 'lynj'
