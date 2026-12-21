; Made by scripts/build.mjs
((identifier) @type
  (#match? @type "^[A-Z]")
  (#not-any-of? @type "Attr" "CallOption" "Event" "EventTarget" "Handler" "LiveBinding" "LiveTrackResult" "NavOption" "Node" "Response" "RpcError" "UploadRules" "UploadedFile" "Any" "Call" "CallBody" "CallCredentials" "CallHeaders" "CallLazy" "CallMethod" "Context" "Cookie" "Count" "Element" "FakeUploadedFile" "Filter" "FindOr" "Float" "FormatNumber" "Fragment" "If" "Int" "IsAllowed" "Keys" "Live" "LiveChannel" "Map" "MapIndexed" "MapSlice" "Navigate" "NewRpcError" "PageContext" "PageCookie" "PageHead" "PageNotFound" "PagePath" "PageRedirect" "PageRequest" "PageStatus" "PageTitle" "PageURL" "Query" "QueryBool" "QueryInt" "RawHTML" "RegisterAdmin" "RegisterPermission" "Request" "RequirePermission" "ResponseWriter" "SetCookie" "State" "Str" "Substr" "Sum" "SumBy" "SumSlice" "Text" "TrackLiveReads" "UploadedFileFromContext" "UploadedFileFromHeader" "UploadedFilesFromContext" "Values" "WithHTTP" "WithReload" "WithReplace" "WithShallow" "WithTitle" "WithUploadedFiles" "ZIndex" "ZIndexCSSVars" "ZIndexConfigure" "ZIndexCurrent" "ZIndexLayers" "ZIndexNext" "ZIndexRelease" "ZIndexReset" "ZIndexStack"))
((identifier) @keyword
  (#any-of? @keyword "admin" "async" "auth" "await" "break" "case" "chan" "const" "continue" "default" "defer" "else" "fallthrough" "for" "go" "goto" "if" "import" "interface" "map" "middleware" "package" "permission" "range" "ratelimit" "return" "route" "select" "service" "struct" "switch" "var"))
((identifier) @type.builtin
  (#any-of? @type.builtin "Attr" "CallOption" "Event" "EventTarget" "Handler" "LiveBinding" "LiveTrackResult" "NavOption" "Node" "Response" "RpcError" "UploadRules" "UploadedFile" "any" "bool" "byte" "comparable" "complex128" "complex64" "error" "float32" "float64" "int" "int16" "int32" "int64" "int8" "rune" "string" "uint" "uint16" "uint32" "uint64" "uint8" "uintptr"))
((identifier) @constant.builtin
  (#any-of? @constant.builtin "false" "iota" "nil" "true"))
((identifier) @function.builtin
  (#any-of? @function.builtin "Any" "Call" "CallBody" "CallCredentials" "CallHeaders" "CallLazy" "CallMethod" "Context" "Cookie" "Count" "Element" "FakeUploadedFile" "Filter" "FindOr" "Float" "FormatNumber" "Fragment" "If" "Int" "IsAllowed" "Keys" "Live" "LiveChannel" "Map" "MapIndexed" "MapSlice" "Navigate" "NewRpcError" "PageContext" "PageCookie" "PageHead" "PageNotFound" "PagePath" "PageRedirect" "PageRequest" "PageStatus" "PageTitle" "PageURL" "Query" "QueryBool" "QueryInt" "RawHTML" "RegisterAdmin" "RegisterPermission" "Request" "RequirePermission" "ResponseWriter" "SetCookie" "State" "Str" "Substr" "Sum" "SumBy" "SumSlice" "Text" "TrackLiveReads" "UploadedFileFromContext" "UploadedFileFromHeader" "UploadedFilesFromContext" "Values" "WithHTTP" "WithReload" "WithReplace" "WithShallow" "WithTitle" "WithUploadedFiles" "ZIndex" "ZIndexCSSVars" "ZIndexConfigure" "ZIndexCurrent" "ZIndexLayers" "ZIndexNext" "ZIndexRelease" "ZIndexReset" "ZIndexStack" "append" "cap" "clear" "close" "copy" "delete" "isAllowed" "is_allowed" "len" "make" "max" "min" "new" "panic" "print" "println" "recover"))

(definer) @keyword
(definition_name) @function
(annotation) @attribute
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
