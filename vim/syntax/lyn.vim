" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lyn', {
\ 'line': ['//', '#'],
\ 'block': [['/*', '*/']],
\ 'strings': ['"', ''''],
\ 'long': [],
\ 'raw': 0,
\ 'char': 0,
\ 'var': '$',
\ 'dash': '',
\ 'define': ['function', 'class', 'interface', 'trait', 'enum'],
\ 'icase': 0,
\ 'keyword': ['abstract', 'and', 'as', 'async', 'await', 'break', 'case', 'catch', 'class', 'clone', 'const', 'continue', 'declare', 'default', 'do', 'echo', 'else', 'elseif', 'enum', 'extends', 'final', 'finally', 'fn', 'for', 'foreach', 'function', 'if', 'implements', 'include', 'include_once', 'instanceof', 'interface', 'match', 'namespace', 'new', 'or', 'print', 'private', 'protected', 'public', 'readonly', 'require', 'require_once', 'return', 'static', 'switch', 'throw', 'trait', 'try', 'use', 'while', 'xor', 'yield'],
\ 'type': ['array', 'bool', 'callable', 'float', 'int', 'iterable', 'mixed', 'never', 'object', 'parent', 'self', 'string', 'void'],
\ 'constant': ['FALSE', 'NULL', 'TRUE', 'false', 'null', 'true'],
\ 'builtin': ['call', 'config', 'context', 'csrf_field', 'csrf_token', 'dispatch', 'env', 'isAllowed', 'is_allowed', 'job_progress', 'live', 'live_notify', 'navigate', 'redirect', 'route', 'state', 'url', 'useState', 'validate', 'z_index', 'z_index_configure', 'z_index_css_vars', 'z_index_current', 'z_index_next', 'z_index_release'],
\ })
let b:current_syntax = 'lyn'
