" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lynr', {
\ 'line': ['#'],
\ 'block': [],
\ 'strings': ['"', ''''],
\ 'long': [],
\ 'raw': 0,
\ 'char': 0,
\ 'var': '@',
\ 'dash': '',
\ 'define': ['def', 'class', 'module'],
\ 'icase': 0,
\ 'keyword': ['admin', 'alias', 'and', 'attr_accessor', 'attr_reader', 'attr_writer', 'auth', 'begin', 'break', 'case', 'catch', 'class', 'def', 'do', 'else', 'elsif', 'end', 'ensure', 'extend', 'for', 'if', 'in', 'include', 'lambda', 'middleware', 'module', 'next', 'not', 'or', 'permission', 'prepend', 'private', 'proc', 'protected', 'public', 'raise', 'rate_limit', 'redo', 'require', 'require_relative', 'rescue', 'retry', 'return', 'route', 'self', 'service', 'super', 'then', 'throw', 'unless', 'until', 'when', 'while', 'yield'],
\ 'type': [],
\ 'constant': ['__FILE__', '__LINE__', '__dir__', 'false', 'nil', 'true'],
\ 'builtin': ['call', 'config', 'context', 'csrf_field', 'csrf_token', 'dispatch', 'env', 'isAllowed', 'is_allowed', 'job_progress', 'live', 'live_notify', 'navigate', 'raw_html', 'redirect', 'state', 'url', 'use_state', 'validate', 'z_index', 'z_index_configure', 'z_index_css_vars', 'z_index_current', 'z_index_next', 'z_index_release'],
\ })
let b:current_syntax = 'lynr'
