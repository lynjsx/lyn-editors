; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "Self" "Arc" "Auth" "BTreeMap" "Box" "Cow" "Db" "Event" "HashMap" "Node" "Option" "Page" "Permissions" "Rc" "Request" "Response" "Result" "Session" "String" "UploadedFile" "Vec" "Err" "None" "Ok" "Some" "Cache" "Mail" "Mesh" "Queue" "Schedule" "Storage"))
((identifier) @keyword
  (#any-of? @keyword "Self" "admin" "as" "async" "auth" "await" "box" "break" "const" "continue" "crate" "dyn" "else" "extern" "for" "if" "impl" "in" "let" "loop" "match" "middleware" "move" "mut" "permission" "pub" "rate_limit" "ratelimit" "ref" "return" "route" "scheduled" "self" "server" "service" "static" "super" "type" "unsafe" "use" "where" "while" "yield"))
((identifier) @type.builtin
  (#any-of? @type.builtin "Arc" "Auth" "BTreeMap" "Box" "Cow" "Db" "Event" "HashMap" "Node" "Option" "Page" "Permissions" "Rc" "Request" "Response" "Result" "Session" "String" "UploadedFile" "Vec" "bool" "char" "f32" "f64" "i128" "i16" "i32" "i64" "i8" "isize" "str" "u128" "u16" "u32" "u64" "u8" "usize"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "Err" "None" "Ok" "Some" "false" "true"))
((identifier) @function.builtin
  (#any-of? @function.builtin "Cache" "Mail" "Mesh" "Queue" "Schedule" "Storage" "call" "can" "check" "context" "dispatch" "head" "isAllowed" "is_allowed" "job_progress" "live" "live_channel" "live_notify" "navigate" "push" "query" "raw_html" "redirect" "state" "status" "table" "title" "user" "z_index" "z_index_current" "z_index_next" "z_index_release"))

(definer) @keyword
(definition_name) @function
(annotation) @attribute
(attribute_list ["#[" "]"] @punctuation.bracket)
(string) @string
(character) @string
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
