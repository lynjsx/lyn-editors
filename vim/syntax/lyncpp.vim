" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lyncpp', {
\ 'line': ['//'],
\ 'block': [['/*', '*/']],
\ 'strings': ['"'],
\ 'long': [['R"(', ')"']],
\ 'raw': 0,
\ 'char': 1,
\ 'var': '',
\ 'dash': '',
\ 'define': ['struct', 'class', 'enum', 'namespace'],
\ 'icase': 0,
\ 'keyword': ['Admin', 'Auth', 'Endpoint', 'Init', 'Job', 'Layout', 'NoLayout', 'NotFound', 'Permission', 'Public', 'RateLimit', 'Route', 'Rpc', 'Scheduled', 'Service', 'alignas', 'alignof', 'auto', 'break', 'case', 'catch', 'class', 'co_await', 'co_return', 'co_yield', 'concept', 'const', 'const_cast', 'consteval', 'constinit', 'continue', 'decltype', 'default', 'define', 'delete', 'do', 'dynamic_cast', 'elif', 'else', 'endif', 'enum', 'error', 'explicit', 'extern', 'final', 'for', 'friend', 'goto', 'if', 'ifdef', 'ifndef', 'line', 'mutable', 'namespace', 'new', 'noexcept', 'operator', 'override', 'pragma', 'private', 'protected', 'public', 'reinterpret_cast', 'requires', 'return', 'sizeof', 'static_cast', 'struct', 'switch', 'template', 'this', 'thread_local', 'throw', 'try', 'typedef', 'typename', 'undef', 'union', 'using', 'virtual', 'volatile', 'warning', 'while'],
\ 'type': ['constexpr', 'inline', 'static'],
\ 'constant': ['NULL', 'false', 'nullptr', 'true'],
\ 'builtin': ['isAllowed', 'is_allowed'],
\ })
let b:current_syntax = 'lyncpp'
