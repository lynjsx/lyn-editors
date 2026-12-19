" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lynl', {
\ 'line': ['--'],
\ 'block': [['--[[', ']]']],
\ 'strings': ['"', ''''],
\ 'long': [['[[', ']]']],
\ 'raw': 0,
\ 'char': 0,
\ 'var': '',
\ 'dash': '',
\ 'define': ['function'],
\ 'icase': 0,
\ 'keyword': ['admin', 'and', 'auth', 'break', 'do', 'else', 'elseif', 'end', 'for', 'function', 'goto', 'if', 'in', 'local', 'middleware', 'not', 'or', 'param', 'permission', 'rate_limit', 'repeat', 'return', 'route', 'service', 'then', 'until', 'while'],
\ 'type': [],
\ 'constant': ['false', 'nil', 'true'],
\ 'builtin': ['assert', 'call', 'context', 'db', 'dispatch', 'error', 'ipairs', 'isAllowed', 'is_allowed', 'job_progress', 'live', 'live_notify', 'navigate', 'next', 'pairs', 'pcall', 'raw_html', 'require', 'select', 'state', 'table_filter', 'table_map', 'table_merge', 'tonumber', 'tostring', 'trim', 'type', 'unpack', 'validate', 'xpcall', 'z_index', 'z_index_configure', 'z_index_css_vars', 'z_index_current', 'z_index_next', 'z_index_release'],
\ })
let b:current_syntax = 'lynl'
