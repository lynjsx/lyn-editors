" Made by scripts/build.mjs
if exists('b:current_syntax') | finish | endif
call lyn#syntax#load('lyncb', {
\ 'line': ['*>'],
\ 'block': [],
\ 'strings': ['"', ''''],
\ 'long': [],
\ 'raw': 1,
\ 'char': 0,
\ 'var': '',
\ 'dash': '-',
\ 'define': ['PROGRAM-ID'],
\ 'icase': 1,
\ 'keyword': ['ADD', 'ALL', 'AND', 'Admin', 'Auth', 'BY', 'CALL', 'COMPUTE', 'CONTENT', 'CONTEXT', 'Context', 'DATA', 'DELIMITED', 'DIVIDE', 'ELSE', 'END-EVALUATE', 'END-IF', 'END-PERFORM', 'END-RENDER', 'ENVIRONMENT', 'EVALUATE', 'EVENT-VALUE', 'Endpoint', 'FILE', 'FOR', 'FROM', 'FUNCTION', 'GOBACK', 'IDENTIFICATION', 'IF', 'INSPECT', 'INTO', 'Init', 'JSON', 'Json', 'LENGTH', 'LINKAGE', 'LIVE', 'LOCAL-STORAGE', 'LOWER-CASE', 'Live', 'MOVE', 'MULTIPLY', 'Middleware', 'NAVIGATE', 'NOT', 'NUMVAL', 'NoLayout', 'OCCURS', 'OF', 'OR', 'OTHER', 'PERFORM', 'POINTER', 'PREVENT-DEFAULT', 'PROCEDURE', 'Params', 'Permission', 'Public', 'REFERENCE', 'RELOAD', 'RENDER', 'RETURN', 'RUN', 'RateLimit', 'Route', 'Rpc', 'SIZE', 'SPACES', 'STATE', 'STOP', 'STRING', 'SUBTRACT', 'Scheduled', 'Service', 'State', 'TALLYING', 'THEN', 'TIMES', 'TO', 'TOGGLE', 'TRIM', 'UNTIL', 'UPPER-CASE', 'USING', 'VARYING', 'WHEN', 'WITH', 'WORKING-STORAGE', 'ZERO', 'ZEROS'],
\ 'type': ['BINARY-DOUBLE', 'BINARY-LONG', 'COMP', 'COMP-3', 'PACKED-DECIMAL', 'PIC', 'PICTURE', 'VALUE'],
\ 'constant': [],
\ 'builtin': ['AUTH-CHECK', 'AUTH-USER', 'DB-EXEC', 'DB-QUERY', 'IS-ALLOWED', 'LIVE-NOTIFY', 'PAGE-HEAD', 'PAGE-REDIRECT', 'PAGE-TITLE', 'QUEUE-PUSH', 'call', 'context', 'isAllowed', 'is_allowed', 'live', 'navigate', 'state', 'zIndex', 'zIndexNext', 'zIndexRelease'],
\ })
let b:current_syntax = 'lyncb'
