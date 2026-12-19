; Made by scripts/build.mjs
((identifier) @keyword
  (#any-of? @keyword "ADD" "ALL" "AND" "Admin" "Auth" "BY" "CALL" "COMPUTE" "CONTENT" "CONTEXT" "Context" "DATA" "DELIMITED" "DIVIDE" "ELSE" "END-EVALUATE" "END-IF" "END-PERFORM" "END-RENDER" "ENVIRONMENT" "EVALUATE" "EVENT-VALUE" "Endpoint" "FILE" "FOR" "FROM" "FUNCTION" "GOBACK" "IDENTIFICATION" "IF" "INSPECT" "INTO" "Init" "JSON" "Json" "LENGTH" "LINKAGE" "LIVE" "LOCAL-STORAGE" "LOWER-CASE" "Live" "MOVE" "MULTIPLY" "Middleware" "NAVIGATE" "NOT" "NUMVAL" "NoLayout" "OCCURS" "OF" "OR" "OTHER" "PERFORM" "POINTER" "PREVENT-DEFAULT" "PROCEDURE" "Params" "Permission" "Public" "REFERENCE" "RELOAD" "RENDER" "RETURN" "RUN" "RateLimit" "Route" "Rpc" "SIZE" "SPACES" "STATE" "STOP" "STRING" "SUBTRACT" "Scheduled" "Service" "State" "TALLYING" "THEN" "TIMES" "TO" "TOGGLE" "TRIM" "UNTIL" "UPPER-CASE" "USING" "VARYING" "WHEN" "WITH" "WORKING-STORAGE" "ZERO" "ZEROS"))
((identifier) @type.builtin
  (#any-of? @type.builtin "BINARY-DOUBLE" "BINARY-LONG" "COMP" "COMP-3" "PACKED-DECIMAL" "PIC" "PICTURE" "VALUE"))
((identifier) @function.builtin
  (#any-of? @function.builtin "AUTH-CHECK" "AUTH-USER" "DB-EXEC" "DB-QUERY" "IS-ALLOWED" "LIVE-NOTIFY" "PAGE-HEAD" "PAGE-REDIRECT" "PAGE-TITLE" "QUEUE-PUSH" "call" "context" "isAllowed" "is_allowed" "live" "navigate" "state" "zIndex" "zIndexNext" "zIndexRelease"))

(definer) @keyword
(definition_name) @function
(annotation) @attribute
(string) @string
(number) @number
(comment) @comment
(operator) @operator
(block ["{" "}"] @punctuation.bracket)
(parenthesized ["(" ")"] @punctuation.bracket)
(bracketed ["[" "]"] @punctuation.bracket)

(tag_bracket) @punctuation.bracket
(tag_name) @tag
(component_name) @type
(attribute_name) @attribute
(event_name) @attribute
(attribute "=" @operator)
