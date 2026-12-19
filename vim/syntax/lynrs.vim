" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lynrs', {
\ 'line': ['//'],
\ 'block': [['/*', '*/']],
\ 'strings': ['"'],
\ 'long': [['r#"', '"#']],
\ 'raw': 0,
\ 'char': 1,
\ 'var': '',
\ 'dash': '',
\ 'define': ['fn', 'struct', 'enum', 'trait', 'mod'],
\ 'icase': 0,
\ 'keyword': ['Self', 'admin', 'as', 'async', 'auth', 'await', 'box', 'break', 'const', 'continue', 'crate', 'dyn', 'else', 'enum', 'extern', 'fn', 'for', 'if', 'impl', 'in', 'let', 'loop', 'match', 'middleware', 'mod', 'move', 'mut', 'permission', 'pub', 'rate_limit', 'ratelimit', 'ref', 'return', 'route', 'scheduled', 'self', 'server', 'service', 'static', 'struct', 'super', 'trait', 'type', 'unsafe', 'use', 'where', 'while', 'yield'],
\ 'type': ['Arc', 'Auth', 'BTreeMap', 'Box', 'Cow', 'Db', 'Event', 'HashMap', 'Node', 'Option', 'Page', 'Permissions', 'Rc', 'Request', 'Response', 'Result', 'Session', 'String', 'UploadedFile', 'Vec', 'bool', 'char', 'f32', 'f64', 'i128', 'i16', 'i32', 'i64', 'i8', 'isize', 'str', 'u128', 'u16', 'u32', 'u64', 'u8', 'usize'],
\ 'constant': ['Err', 'None', 'Ok', 'Some', 'false', 'true'],
\ 'builtin': ['Cache', 'Mail', 'Mesh', 'Queue', 'Schedule', 'Storage', 'call', 'can', 'check', 'context', 'dispatch', 'head', 'isAllowed', 'is_allowed', 'job_progress', 'live', 'live_channel', 'live_notify', 'navigate', 'push', 'query', 'raw_html', 'redirect', 'state', 'status', 'table', 'title', 'user', 'z_index', 'z_index_current', 'z_index_next', 'z_index_release'],
\ })
let b:current_syntax = 'lynrs'
