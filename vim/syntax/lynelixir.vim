" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lynx', {
\ 'line': ['#'],
\ 'block': [],
\ 'strings': ['"""', '"'],
\ 'long': [],
\ 'raw': 0,
\ 'char': 0,
\ 'var': '@',
\ 'dash': '',
\ 'define': ['def', 'defp', 'defcomponent', 'defmodule'],
\ 'icase': 0,
\ 'keyword': ['admin', 'after', 'alias', 'and', 'auth', 'case', 'catch', 'component', 'cond', 'def', 'defcomponent', 'defimpl', 'defmodule', 'defp', 'defprotocol', 'defstruct', 'do', 'else', 'end', 'fn', 'for', 'if', 'import', 'in', 'middleware', 'not', 'or', 'permission', 'raise', 'rate_limit', 'receive', 'require', 'rescue', 'route', 'scheduled', 'server', 'service', 'throw', 'try', 'unless', 'use', 'when', 'with'],
\ 'type': [],
\ 'constant': ['false', 'nil', 'true'],
\ 'builtin': ['Auth', 'Cache', 'Mailer', 'Page', 'Permissions', 'Query', 'Queue', 'Repo', 'Schedule', 'Session', 'Storage', 'all', 'call', 'can', 'check', 'context', 'db', 'dispatch', 'get', 'head', 'isAllowed', 'is_allowed', 'job_progress', 'live', 'live_channel', 'navigate', 'order_by', 'raw_html', 'redirect', 'state', 'status', 'title', 'use_state', 'user', 'where', 'z_index', 'z_index_current', 'z_index_next', 'z_index_release'],
\ })
let b:current_syntax = 'lynelixir'
