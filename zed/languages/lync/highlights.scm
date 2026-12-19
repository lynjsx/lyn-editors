; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "Admin" "Auth" "Endpoint" "Init" "Job" "Layout" "Middleware" "NoLayout" "NotFound" "Params" "Permission" "RateLimit" "Route" "Rpc" "Scheduled" "Server" "Service" "FILE" "LynAmortResult" "LynApp" "LynDb" "LynNode" "LynPage" "LynPayrollResult" "LynPermissions" "LynReqCtx" "LynSession" "LynVal" "EOF" "NULL" "Page_head" "Page_meta" "Page_notFound" "Page_path" "Page_raw" "Page_redirect" "Page_status" "Page_stylesheet" "Page_title"))
((identifier) @keyword
  (#any-of? @keyword "Admin" "Auth" "Endpoint" "Init" "Job" "Layout" "Middleware" "NoLayout" "NotFound" "Params" "Permission" "RateLimit" "Route" "Rpc" "Scheduled" "Server" "Service" "_Alignas" "_Alignof" "_Atomic" "_Generic" "_Noreturn" "_Static_assert" "_Thread_local" "admin" "async" "auth" "auto" "await" "break" "case" "const" "continue" "default" "define" "do" "elif" "else" "endif" "endpoint" "error" "for" "goto" "if" "ifdef" "ifndef" "init" "job" "layout" "let" "line" "middleware" "nolayout" "notfound" "params" "permission" "pragma" "rate_limit" "ratelimit" "register" "restrict" "return" "route" "rpc" "scheduled" "server" "service" "sizeof" "switch" "typedef" "undef" "var" "volatile" "warning" "while"))
((identifier) @type.builtin
  (#any-of? @type.builtin "FILE" "LynAmortResult" "LynApp" "LynDb" "LynNode" "LynPage" "LynPayrollResult" "LynPermissions" "LynReqCtx" "LynSession" "LynVal" "_Bool" "bool" "char" "double" "extern" "float" "inline" "int" "int16_t" "int32_t" "int64_t" "int8_t" "long" "ptrdiff_t" "short" "signed" "size_t" "ssize_t" "static" "time_t" "uint16_t" "uint32_t" "uint64_t" "uint8_t" "unsigned" "void"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "EOF" "NULL" "false" "null" "true" "undefined"))
((identifier) @function.builtin
  (#any-of? @function.builtin "Page_head" "Page_meta" "Page_notFound" "Page_path" "Page_raw" "Page_redirect" "Page_status" "Page_stylesheet" "Page_title" "auth_can" "auth_login" "auth_logout" "auth_user" "call" "context" "db_exec" "db_last_id" "db_query" "db_query_one" "isAllowed" "is_allowed" "live" "live_emit" "lyn_arr" "lyn_arr_get" "lyn_arr_len" "lyn_arr_push" "lyn_bool" "lyn_clone" "lyn_double" "lyn_fmt" "lyn_int" "lyn_null" "lyn_obj" "lyn_obj_get" "lyn_obj_get_bool" "lyn_obj_get_double" "lyn_obj_get_int" "lyn_obj_get_str" "lyn_obj_set" "lyn_p" "lyn_str" "lyn_throw" "navigate" "queue_get" "queue_progress" "queue_push" "req_body" "req_files" "req_param" "req_query" "session_del" "session_get" "session_set" "state"))

(definer) @keyword
(definition_name) @function
(annotation) @attribute
(string) @string
(character) @string
(preprocessor) @keyword.directive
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
