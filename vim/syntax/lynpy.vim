" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lynpy', {
\ 'line': ['#'],
\ 'block': [],
\ 'strings': ['"""', '''''''', '"', ''''],
\ 'long': [],
\ 'raw': 0,
\ 'char': 0,
\ 'var': '',
\ 'dash': '',
\ 'define': ['def', 'class'],
\ 'icase': 0,
\ 'keyword': ['and', 'as', 'assert', 'async', 'await', 'break', 'case', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'match', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield'],
\ 'type': ['Any', 'Callable', 'Iterable', 'Mapping', 'Optional', 'Page', 'Sequence', 'Union', 'bool', 'bytes', 'dict', 'float', 'int', 'list', 'object', 'set', 'str', 'tuple'],
\ 'constant': ['Ellipsis', 'False', 'None', 'True'],
\ 'builtin': ['call', 'config', 'context', 'csrf_field', 'csrf_token', 'dispatch', 'env', 'isAllowed', 'is_allowed', 'job_progress', 'live', 'live_notify', 'navigate', 'raw_html', 'redirect', 'state', 'use_state', 'validate', 'z_index', 'z_index_configure', 'z_index_css_vars', 'z_index_current', 'z_index_next', 'z_index_release'],
\ })
let b:current_syntax = 'lynpy'
