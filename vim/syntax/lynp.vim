" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lynp', {
\ 'line': ['#'],
\ 'block': [],
\ 'strings': ['"', ''''],
\ 'long': [],
\ 'raw': 0,
\ 'char': 0,
\ 'var': '$@%',
\ 'dash': '',
\ 'define': ['sub', 'package'],
\ 'icase': 0,
\ 'keyword': ['admin', 'and', 'auth', 'bless', 'catch', 'cmp', 'default', 'defined', 'delete', 'die', 'do', 'each', 'else', 'elsif', 'eq', 'eval', 'exists', 'finally', 'for', 'foreach', 'ge', 'given', 'grep', 'gt', 'if', 'join', 'keys', 'last', 'le', 'length', 'local', 'lt', 'map', 'middleware', 'my', 'ne', 'next', 'no', 'not', 'or', 'our', 'package', 'permission', 'pop', 'push', 'rate_limit', 'redo', 'ref', 'require', 'return', 'route', 'scalar', 'service', 'shift', 'sort', 'splice', 'split', 'state', 'sub', 'substr', 'try', 'unless', 'unshift', 'until', 'use', 'values', 'warn', 'when', 'while', 'xor'],
\ 'type': [],
\ 'constant': ['false', 'true', 'undef'],
\ 'builtin': ['call', 'config', 'context', 'csrf_field', 'csrf_token', 'dispatch', 'env', 'isAllowed', 'is_allowed', 'job_progress', 'live', 'live_notify', 'navigate', 'raw_html', 'redirect', 'use_state', 'validate', 'z_index', 'z_index_configure', 'z_index_css_vars', 'z_index_current', 'z_index_next', 'z_index_release'],
\ })
let b:current_syntax = 'lynp'
