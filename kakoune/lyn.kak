# Made by scripts/build.mjs
# Lyn's 23 languages for Kakoune

# Kakoune's own comment.kak declares these too, unless your autoload folder replaces Kakoune's
try %{ declare-option -docstring 'characters to insert at the beginning of a commented line' str comment_line '#' }
try %{ declare-option -docstring 'characters to insert before a commented block' str comment_block_begin }
try %{ declare-option -docstring 'characters to insert after a commented block' str comment_block_end }

hook global BufCreate .*\.(?:lyn|lphp) %{ set-option buffer filetype lyn }
hook global WinSetOption filetype=lyn %{
    require-module lyn
    add-highlighter window/lyn ref lyn
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lyn }
}
hook global BufSetOption filetype=lyn %{
    set-option buffer comment_line '//'
    set-option buffer comment_block_begin '/*'
    set-option buffer comment_block_end '*/'
}
provide-module lyn %§
add-highlighter shared/lyn regions
add-highlighter shared/lyn/code default-region group
add-highlighter shared/lyn/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lyn/block0 region '/\*' '\*/' fill comment
add-highlighter shared/lyn/line0 region '//' '$' fill comment
add-highlighter shared/lyn/line1 region '#(?!\[)' '$' fill comment
add-highlighter shared/lyn/string0 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lyn/code/ regex '\b(abstract|and|as|async|await|break|case|catch|class|clone|const|continue|declare|default|do|echo|else|elseif|enum|extends|final|finally|fn|for|foreach|function|if|implements|include|include_once|instanceof|interface|match|namespace|new|or|print|private|protected|public|readonly|require|require_once|return|static|switch|throw|trait|try|use|while|xor|yield)\b' 0:keyword
add-highlighter shared/lyn/code/ regex '\b(array|bool|callable|float|int|iterable|mixed|never|object|parent|self|string|void)\b' 0:type
add-highlighter shared/lyn/code/ regex '\b(FALSE|NULL|TRUE|false|null|true)\b' 0:value
add-highlighter shared/lyn/code/ regex '\b(call|config|context|csrf_field|csrf_token|dispatch|env|isAllowed|is_allowed|job_progress|live|live_notify|navigate|redirect|route|state|url|useState|validate|z_index|z_index_configure|z_index_css_vars|z_index_current|z_index_next|z_index_release)\b' 0:builtin
add-highlighter shared/lyn/code/ regex '[$]+[A-Za-z_]\w*' 0:variable
add-highlighter shared/lyn/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lyn/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lyn/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lyn/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lyn/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lyn/code/ regex '(?<![A-Za-z])''([^''\\\n]|\\.)*''' 0:string
§

hook global BufCreate .*\.(?:lyng|lgo) %{ set-option buffer filetype lyng }
hook global WinSetOption filetype=lyng %{
    require-module lyng
    add-highlighter window/lyng ref lyng
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lyng }
}
hook global BufSetOption filetype=lyng %{
    set-option buffer comment_line '//'
    set-option buffer comment_block_begin '/*'
    set-option buffer comment_block_end '*/'
}
provide-module lyng %§
add-highlighter shared/lyng regions
add-highlighter shared/lyng/code default-region group
add-highlighter shared/lyng/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lyng/block0 region '/\*' '\*/' fill comment
add-highlighter shared/lyng/line0 region '//' '$' fill comment
add-highlighter shared/lyng/string0 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lyng/string1 region '`' '`' fill string
add-highlighter shared/lyng/code/ regex '\b(admin|async|auth|await|break|case|chan|const|continue|default|defer|else|fallthrough|for|func|go|goto|if|import|interface|map|middleware|package|permission|range|ratelimit|return|route|select|service|struct|switch|type|var)\b' 0:keyword
add-highlighter shared/lyng/code/ regex '\b(Attr|CallOption|Event|EventTarget|Handler|LiveBinding|LiveTrackResult|NavOption|Node|Response|RpcError|UploadRules|UploadedFile|any|bool|byte|comparable|complex128|complex64|error|float32|float64|int|int16|int32|int64|int8|rune|string|uint|uint16|uint32|uint64|uint8|uintptr)\b' 0:type
add-highlighter shared/lyng/code/ regex '\b(false|iota|nil|true)\b' 0:value
add-highlighter shared/lyng/code/ regex '\b(Any|Call|CallBody|CallCredentials|CallHeaders|CallLazy|CallMethod|Context|Cookie|Count|Element|FakeUploadedFile|Filter|FindOr|Float|FormatNumber|Fragment|If|Int|IsAllowed|Keys|Live|LiveChannel|Map|MapIndexed|MapSlice|Navigate|NewRpcError|PageContext|PageCookie|PageHead|PageNotFound|PagePath|PageRedirect|PageRequest|PageStatus|PageTitle|PageURL|Query|QueryBool|QueryInt|RawHTML|RegisterAdmin|RegisterPermission|Request|RequirePermission|ResponseWriter|SetCookie|State|Str|Substr|Sum|SumBy|SumSlice|Text|TrackLiveReads|UploadedFileFromContext|UploadedFileFromHeader|UploadedFilesFromContext|Values|WithHTTP|WithReload|WithReplace|WithShallow|WithTitle|WithUploadedFiles|ZIndex|ZIndexCSSVars|ZIndexConfigure|ZIndexCurrent|ZIndexLayers|ZIndexNext|ZIndexRelease|ZIndexReset|ZIndexStack|append|cap|clear|close|copy|delete|isAllowed|is_allowed|len|make|max|min|new|panic|print|println|recover)\b' 0:builtin
add-highlighter shared/lyng/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lyng/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lyng/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lyng/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lyng/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lyng/code/ regex '''([^''\\]|\\[^'']{1,9})''' 0:string
§

hook global BufCreate .*\.(?:lynr|lrb) %{ set-option buffer filetype lynr }
hook global WinSetOption filetype=lynr %{
    require-module lynr
    add-highlighter window/lynr ref lynr
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lynr }
}
hook global BufSetOption filetype=lynr %{
    set-option buffer comment_line '#'
}
provide-module lynr %§
add-highlighter shared/lynr regions
add-highlighter shared/lynr/code default-region group
add-highlighter shared/lynr/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lynr/line0 region '#' '$' fill comment
add-highlighter shared/lynr/string0 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lynr/code/ regex '\b(admin|alias|and|attr_accessor|attr_reader|attr_writer|auth|begin|break|case|catch|class|def|do|else|elsif|end|ensure|extend|for|if|in|include|lambda|middleware|module|next|not|or|permission|prepend|private|proc|protected|public|raise|rate_limit|redo|require|require_relative|rescue|retry|return|route|self|service|super|then|throw|unless|until|when|while|yield)\b' 0:keyword
add-highlighter shared/lynr/code/ regex '\b(__FILE__|__LINE__|__dir__|false|nil|true)\b' 0:value
add-highlighter shared/lynr/code/ regex '\b(call|config|context|csrf_field|csrf_token|dispatch|env|isAllowed|is_allowed|job_progress|live|live_notify|navigate|raw_html|redirect|state|url|use_state|validate|z_index|z_index_configure|z_index_css_vars|z_index_current|z_index_next|z_index_release)\b' 0:builtin
add-highlighter shared/lynr/code/ regex '[@]+[A-Za-z_]\w*' 0:variable
add-highlighter shared/lynr/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lynr/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lynr/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lynr/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lynr/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lynr/code/ regex '(?<![A-Za-z])''([^''\\\n]|\\.)*''' 0:string
§

hook global BufCreate .*\.(?:lynp|lpl) %{ set-option buffer filetype lynp }
hook global WinSetOption filetype=lynp %{
    require-module lynp
    add-highlighter window/lynp ref lynp
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lynp }
}
hook global BufSetOption filetype=lynp %{
    set-option buffer comment_line '#'
}
provide-module lynp %§
add-highlighter shared/lynp regions
add-highlighter shared/lynp/code default-region group
add-highlighter shared/lynp/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lynp/line0 region '#' '$' fill comment
add-highlighter shared/lynp/string0 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lynp/code/ regex '\b(admin|and|auth|bless|catch|cmp|default|defined|delete|die|do|each|else|elsif|eq|eval|exists|finally|for|foreach|ge|given|grep|gt|if|join|keys|last|le|length|local|lt|map|middleware|my|ne|next|no|not|or|our|package|permission|pop|push|rate_limit|redo|ref|require|return|route|scalar|service|shift|sort|splice|split|state|sub|substr|try|unless|unshift|until|use|values|warn|when|while|xor)\b' 0:keyword
add-highlighter shared/lynp/code/ regex '\b(false|true|undef)\b' 0:value
add-highlighter shared/lynp/code/ regex '\b(call|config|context|csrf_field|csrf_token|dispatch|env|isAllowed|is_allowed|job_progress|live|live_notify|navigate|raw_html|redirect|use_state|validate|z_index|z_index_configure|z_index_css_vars|z_index_current|z_index_next|z_index_release)\b' 0:builtin
add-highlighter shared/lynp/code/ regex '[$@%]+[A-Za-z_]\w*' 0:variable
add-highlighter shared/lynp/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lynp/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lynp/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lynp/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lynp/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lynp/code/ regex '(?<![A-Za-z])''([^''\\\n]|\\.)*''' 0:string
§

hook global BufCreate .*\.(?:lynpy|lpy) %{ set-option buffer filetype lynpy }
hook global WinSetOption filetype=lynpy %{
    require-module lynpy
    add-highlighter window/lynpy ref lynpy
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lynpy }
}
hook global BufSetOption filetype=lynpy %{
    set-option buffer comment_line '#'
}
provide-module lynpy %§
add-highlighter shared/lynpy regions
add-highlighter shared/lynpy/code default-region group
add-highlighter shared/lynpy/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lynpy/line0 region '#' '$' fill comment
add-highlighter shared/lynpy/string0 region '"""' '"""' fill string
add-highlighter shared/lynpy/string1 region '''''''' '''''''' fill string
add-highlighter shared/lynpy/string2 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lynpy/code/ regex '\b(and|as|assert|async|await|break|case|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|match|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b' 0:keyword
add-highlighter shared/lynpy/code/ regex '\b(Any|Callable|Iterable|Mapping|Optional|Page|Sequence|Union|bool|bytes|dict|float|int|list|object|set|str|tuple)\b' 0:type
add-highlighter shared/lynpy/code/ regex '\b(Ellipsis|False|None|True)\b' 0:value
add-highlighter shared/lynpy/code/ regex '\b(call|config|context|csrf_field|csrf_token|dispatch|env|isAllowed|is_allowed|job_progress|live|live_notify|navigate|raw_html|redirect|state|use_state|validate|z_index|z_index_configure|z_index_css_vars|z_index_current|z_index_next|z_index_release)\b' 0:builtin
add-highlighter shared/lynpy/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lynpy/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lynpy/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lynpy/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lynpy/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lynpy/code/ regex '(?<![A-Za-z])''([^''\\\n]|\\.)*''' 0:string
§

hook global BufCreate .*\.(?:lynj|ljava) %{ set-option buffer filetype lynj }
hook global WinSetOption filetype=lynj %{
    require-module lynj
    add-highlighter window/lynj ref lynj
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lynj }
}
hook global BufSetOption filetype=lynj %{
    set-option buffer comment_line '//'
    set-option buffer comment_block_begin '/*'
    set-option buffer comment_block_end '*/'
}
provide-module lynj %§
add-highlighter shared/lynj regions
add-highlighter shared/lynj/code default-region group
add-highlighter shared/lynj/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lynj/block0 region '/\*' '\*/' fill comment
add-highlighter shared/lynj/line0 region '//' '$' fill comment
add-highlighter shared/lynj/string0 region '"""' '"""' fill string
add-highlighter shared/lynj/string1 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lynj/code/ regex '\b(abstract|assert|break|case|catch|class|continue|default|do|else|enum|final|finally|for|if|implements|import|instanceof|interface|native|new|non-sealed|package|permits|private|protected|public|record|return|sealed|static|strictfp|switch|synchronized|this|throw|throws|transient|try|var|volatile|while|yield)\b' 0:keyword
add-highlighter shared/lynj/code/ regex '\b(LynAdmin|LynAuth|LynCache|LynCall|LynDb|LynMail|LynNode|LynPermissions|LynQueue|LynSchedule|LynStorage|Page|boolean|byte|char|double|extends|float|int|long|short|super|void)\b' 0:type
add-highlighter shared/lynj/code/ regex '\b(false|null|true)\b' 0:value
add-highlighter shared/lynj/code/ regex '\b(call|config|context|count|csrfToken|dispatch|env|eq|fieldErrors|filter|get|isAllowed|is_allowed|jobProgress|listOf|live|liveNotify|lower|map|mapOf|navigate|neq|rawHtml|size|state|str|stringMap|toDouble|toInt|trim|truthy|upper|validate|zIndex|zIndexConfigure|zIndexCssVars|zIndexCurrent|zIndexNext|zIndexRelease)\b' 0:builtin
add-highlighter shared/lynj/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lynj/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lynj/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lynj/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lynj/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lynj/code/ regex '''([^''\\]|\\[^'']{1,9})''' 0:string
§

hook global BufCreate .*\.(?:lyncs|lcs) %{ set-option buffer filetype lyncs }
hook global WinSetOption filetype=lyncs %{
    require-module lyncs
    add-highlighter window/lyncs ref lyncs
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lyncs }
}
hook global BufSetOption filetype=lyncs %{
    set-option buffer comment_line '//'
    set-option buffer comment_block_begin '/*'
    set-option buffer comment_block_end '*/'
}
provide-module lyncs %§
add-highlighter shared/lyncs regions
add-highlighter shared/lyncs/code default-region group
add-highlighter shared/lyncs/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lyncs/block0 region '/\*' '\*/' fill comment
add-highlighter shared/lyncs/line0 region '//' '$' fill comment
add-highlighter shared/lyncs/string0 region '"""' '"""' fill string
add-highlighter shared/lyncs/string1 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lyncs/code/ regex '\b(abstract|as|async|await|base|break|case|catch|checked|class|const|continue|default|delegate|do|else|enum|event|explicit|extern|finally|for|foreach|from|get|goto|group|if|implicit|in|init|interface|internal|is|join|let|lock|nameof|namespace|new|operator|orderby|out|override|params|partial|private|protected|public|readonly|record|ref|return|sealed|select|set|sizeof|static|struct|switch|this|throw|try|typeof|unchecked|unsafe|using|value|var|virtual|volatile|when|where|while|yield)\b' 0:keyword
add-highlighter shared/lyncs/code/ regex '\b(Admin|AdminType|Auth|Dict|LynAdmin|LynAuth|LynBase|LynCache|LynCall|LynDb|LynMail|LynNode|LynPermissions|LynQueue|LynSchedule|LynStorage|Middleware|Page|Permission|RateLimit|Route|Service|UploadedFile|bool|byte|char|decimal|double|dynamic|float|int|long|nint|nuint|object|sbyte|short|string|uint|ulong|ushort|void)\b' 0:type
add-highlighter shared/lyncs/code/ regex '\b(false|null|true)\b' 0:value
add-highlighter shared/lyncs/code/ regex '\b(call|config|context|count|csrfToken|dict|dispatch|env|eq|fieldErrors|filter|isAllowed|is_allowed|jobProgress|list|live|liveNotify|lower|map|navigate|neq|rawHtml|size|state|str|stringMap|toDouble|toInt|trim|truthy|upper|validate|zIndex|zIndexConfigure|zIndexCssVars|zIndexCurrent|zIndexNext|zIndexRelease)\b' 0:builtin
add-highlighter shared/lyncs/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lyncs/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lyncs/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lyncs/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lyncs/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lyncs/code/ regex '''([^''\\]|\\[^'']{1,9})''' 0:string
§

hook global BufCreate .*\.(?:lynl|llua) %{ set-option buffer filetype lynl }
hook global WinSetOption filetype=lynl %{
    require-module lynl
    add-highlighter window/lynl ref lynl
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lynl }
}
hook global BufSetOption filetype=lynl %{
    set-option buffer comment_line '--'
    set-option buffer comment_block_begin '--[['
    set-option buffer comment_block_end ']]'
}
provide-module lynl %§
add-highlighter shared/lynl regions
add-highlighter shared/lynl/code default-region group
add-highlighter shared/lynl/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lynl/block0 region '--\[\[' '\]\]' fill comment
add-highlighter shared/lynl/line0 region '--' '$' fill comment
add-highlighter shared/lynl/string0 region '\[\[' '\]\]' fill string
add-highlighter shared/lynl/string1 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lynl/code/ regex '\b(admin|and|auth|break|do|else|elseif|end|for|function|goto|if|in|local|middleware|not|or|param|permission|rate_limit|repeat|return|route|service|then|until|while)\b' 0:keyword
add-highlighter shared/lynl/code/ regex '\b(false|nil|true)\b' 0:value
add-highlighter shared/lynl/code/ regex '\b(assert|call|context|db|dispatch|error|ipairs|isAllowed|is_allowed|job_progress|live|live_notify|navigate|next|pairs|pcall|raw_html|require|select|state|table_filter|table_map|table_merge|tonumber|tostring|trim|type|unpack|validate|xpcall|z_index|z_index_configure|z_index_css_vars|z_index_current|z_index_next|z_index_release)\b' 0:builtin
add-highlighter shared/lynl/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lynl/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lynl/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lynl/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lynl/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lynl/code/ regex '(?<![A-Za-z])''([^''\\\n]|\\.)*''' 0:string
§

hook global BufCreate .*\.(?:lynz|lzig) %{ set-option buffer filetype lynz }
hook global WinSetOption filetype=lynz %{
    require-module lynz
    add-highlighter window/lynz ref lynz
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lynz }
}
hook global BufSetOption filetype=lynz %{
    set-option buffer comment_line '//'
}
provide-module lynz %§
add-highlighter shared/lynz regions
add-highlighter shared/lynz/code default-region group
add-highlighter shared/lynz/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lynz/line0 region '//' '$' fill comment
add-highlighter shared/lynz/string0 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lynz/code/ regex '\b(admin|align|allowzero|and|asm|async|auth|await|break|callconv|catch|comptime|const|continue|defer|else|enum|errdefer|error|export|extern|fn|for|if|inline|linksection|middleware|noinline|nosuspend|opaque|or|orelse|packed|permission|pub|ratelimit|resume|return|route|service|struct|suspend|switch|test|threadlocal|try|union|unreachable|var|volatile|while)\b' 0:keyword
add-highlighter shared/lynz/code/ regex '\b(Admin|Cache|Db|Event|Handler|Mail|Node|Permissions|Queue|Request|Response|Schedule|Storage|UploadRules|UploadedFile)\b' 0:type
add-highlighter shared/lynz/code/ regex '\b(false|null|true|undefined)\b' 0:value
add-highlighter shared/lynz/code/ regex '\b(call|context|dispatch|isAllowed|is_allowed|jobProgress|live|liveChannel|liveNotify|navigate|pageHead|pageRedirect|pageStatus|pageTitle|rawHtml|state|validate|zIndex|zIndexConfigure|zIndexCssVars|zIndexCurrent|zIndexNext|zIndexRelease)\b' 0:builtin
add-highlighter shared/lynz/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lynz/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lynz/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lynz/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lynz/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lynz/code/ regex '''([^''\\]|\\[^'']{1,9})''' 0:string
§

hook global BufCreate .*\.(?:lynrs|lrs) %{ set-option buffer filetype lynrs }
hook global WinSetOption filetype=lynrs %{
    require-module lynrs
    add-highlighter window/lynrs ref lynrs
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lynrs }
}
hook global BufSetOption filetype=lynrs %{
    set-option buffer comment_line '//'
    set-option buffer comment_block_begin '/*'
    set-option buffer comment_block_end '*/'
}
provide-module lynrs %§
add-highlighter shared/lynrs regions
add-highlighter shared/lynrs/code default-region group
add-highlighter shared/lynrs/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lynrs/block0 region '/\*' '\*/' fill comment
add-highlighter shared/lynrs/line0 region '//' '$' fill comment
add-highlighter shared/lynrs/string0 region 'r#"' '"#' fill string
add-highlighter shared/lynrs/string1 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lynrs/code/ regex '\b(Self|admin|as|async|auth|await|box|break|const|continue|crate|dyn|else|enum|extern|fn|for|if|impl|in|let|loop|match|middleware|mod|move|mut|permission|pub|rate_limit|ratelimit|ref|return|route|scheduled|self|server|service|static|struct|super|trait|type|unsafe|use|where|while|yield)\b' 0:keyword
add-highlighter shared/lynrs/code/ regex '\b(Arc|Auth|BTreeMap|Box|Cow|Db|Event|HashMap|Node|Option|Page|Permissions|Rc|Request|Response|Result|Session|String|UploadedFile|Vec|bool|char|f32|f64|i128|i16|i32|i64|i8|isize|str|u128|u16|u32|u64|u8|usize)\b' 0:type
add-highlighter shared/lynrs/code/ regex '\b(Err|None|Ok|Some|false|true)\b' 0:value
add-highlighter shared/lynrs/code/ regex '\b(Cache|Mail|Mesh|Queue|Schedule|Storage|call|can|check|context|dispatch|head|isAllowed|is_allowed|job_progress|live|live_channel|live_notify|navigate|push|query|raw_html|redirect|state|status|table|title|user|z_index|z_index_current|z_index_next|z_index_release)\b' 0:builtin
add-highlighter shared/lynrs/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lynrs/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lynrs/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lynrs/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lynrs/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lynrs/code/ regex '''([^''\\]|\\[^'']{1,9})''' 0:string
§

hook global BufCreate .*\.(?:lynd|ldart) %{ set-option buffer filetype lynd }
hook global WinSetOption filetype=lynd %{
    require-module lynd
    add-highlighter window/lynd ref lynd
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lynd }
}
hook global BufSetOption filetype=lynd %{
    set-option buffer comment_line '//'
    set-option buffer comment_block_begin '/*'
    set-option buffer comment_block_end '*/'
}
provide-module lynd %§
add-highlighter shared/lynd regions
add-highlighter shared/lynd/code default-region group
add-highlighter shared/lynd/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lynd/block0 region '/\*' '\*/' fill comment
add-highlighter shared/lynd/line0 region '//' '$' fill comment
add-highlighter shared/lynd/string0 region '"""' '"""' fill string
add-highlighter shared/lynd/string1 region '''''''' '''''''' fill string
add-highlighter shared/lynd/string2 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lynd/code/ regex '\b(Admin|AdminField|Middleware|Permission|RateLimit|Route|Scheduled|Server|Service|abstract|as|async|await|base|break|case|catch|class|const|continue|default|do|else|enum|export|extends|extension|factory|final|finally|for|get|if|implements|import|in|interface|is|late|mixin|new|on|override|part|required|rethrow|return|sealed|set|static|super|switch|this|throw|try|typedef|var|while|with|yield)\b' 0:keyword
add-highlighter shared/lynd/code/ regex '\b(Auth|Cache|Config|Db|Dict|Env|Event|Future|List|Live|LynNode|LynQueue|LynRequest|LynResponse|LynSchedule|Mailer|Map|Mesh|Model|Object|Page|Permissions|Schema|ServiceAuth|Session|Set|Storage|Stream|String|Validator|bool|double|dynamic|int|num|void)\b' 0:type
add-highlighter shared/lynd/code/ regex '\b(false|null|true)\b' 0:value
add-highlighter shared/lynd/code/ regex '\b(call|can|check|context|dispatch|head|isAllowed|is_allowed|jobProgress|live|liveChannel|navigate|query|rawHtml|redirect|state|status|table|title|truthy|user|zIndex|zIndexCurrent|zIndexNext|zIndexRelease)\b' 0:builtin
add-highlighter shared/lynd/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lynd/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lynd/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lynd/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lynd/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lynd/code/ regex '(?<![A-Za-z])''([^''\\\n]|\\.)*''' 0:string
§

hook global BufCreate .*\.(?:lynx|lex) %{ set-option buffer filetype lynx }
hook global WinSetOption filetype=lynx %{
    require-module lynx
    add-highlighter window/lynx ref lynx
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lynx }
}
hook global BufSetOption filetype=lynx %{
    set-option buffer comment_line '#'
}
provide-module lynx %§
add-highlighter shared/lynx regions
add-highlighter shared/lynx/code default-region group
add-highlighter shared/lynx/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lynx/line0 region '#' '$' fill comment
add-highlighter shared/lynx/string0 region '"""' '"""' fill string
add-highlighter shared/lynx/string1 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lynx/code/ regex '\b(admin|after|alias|and|auth|case|catch|component|cond|def|defcomponent|defimpl|defmodule|defp|defprotocol|defstruct|do|else|end|fn|for|if|import|in|middleware|not|or|permission|raise|rate_limit|receive|require|rescue|route|scheduled|server|service|throw|try|unless|use|when|with)\b' 0:keyword
add-highlighter shared/lynx/code/ regex '\b(false|nil|true)\b' 0:value
add-highlighter shared/lynx/code/ regex '\b(Auth|Cache|Mailer|Page|Permissions|Query|Queue|Repo|Schedule|Session|Storage|all|call|can|check|context|db|dispatch|get|head|isAllowed|is_allowed|job_progress|live|live_channel|navigate|order_by|raw_html|redirect|state|status|title|use_state|user|where|z_index|z_index_current|z_index_next|z_index_release)\b' 0:builtin
add-highlighter shared/lynx/code/ regex '[@]+[A-Za-z_]\w*' 0:variable
add-highlighter shared/lynx/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lynx/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lynx/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lynx/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lynx/code/ regex '</?([A-Z][\w.:-]*)' 1:type
§

hook global BufCreate .*\.(?:lyne|lerl) %{ set-option buffer filetype lyne }
hook global WinSetOption filetype=lyne %{
    require-module lyne
    add-highlighter window/lyne ref lyne
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lyne }
}
hook global BufSetOption filetype=lyne %{
    set-option buffer comment_line '%'
}
provide-module lyne %§
add-highlighter shared/lyne regions
add-highlighter shared/lyne/code default-region group
add-highlighter shared/lyne/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lyne/line0 region '%' '$' fill comment
add-highlighter shared/lyne/string0 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lyne/code/ regex '\b(admin|after|and|andalso|auth|band|begin|bnot|bor|bsl|bsr|bxor|case|catch|component|define|div|end|export|fun|if|import|include|layout|middleware|module|not|not_found|of|or|orelse|page|permission|rate_limit|receive|record|rem|route|rpc|scheduled|server|service|try|when|xor)\b' 0:keyword
add-highlighter shared/lyne/code/ regex '\b(error|false|nil|ok|true|undefined)\b' 0:value
add-highlighter shared/lyne/code/ regex '\b(call|can|classes|context|isAllowed|is_allowed|live|live_channel|lyn_auth|lyn_db|lyn_page|lyn_permissions|lyn_queue|lyn_schedule|lyn_session|navigate|raw|set|state|z_index|z_index_current|z_index_next|z_index_release)\b' 0:builtin
add-highlighter shared/lyne/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lyne/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lyne/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lyne/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lyne/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lyne/code/ regex '(?<![A-Za-z])''([^''\\\n]|\\.)*''' 0:string
§

hook global BufCreate .*\.(?:lyno|lml) %{ set-option buffer filetype lyno }
hook global WinSetOption filetype=lyno %{
    require-module lyno
    add-highlighter window/lyno ref lyno
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lyno }
}
hook global BufSetOption filetype=lyno %{
    set-option buffer comment_block_begin '(*'
    set-option buffer comment_block_end '*)'
}
provide-module lyno %§
add-highlighter shared/lyno regions
add-highlighter shared/lyno/code default-region group
add-highlighter shared/lyno/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lyno/block0 region '\(\*' '\*\)' fill comment
add-highlighter shared/lyno/string0 region '\{\|' '\|\}' fill string
add-highlighter shared/lyno/string1 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lyno/code/ regex '\b(admin|and|as|asr|auth|begin|do|done|downto|else|end|exception|for|fun|function|if|in|include|land|let|lor|lsl|lsr|lxor|match|middleware|mod|module|not|of|open|permission|raise|rate_limit|ratelimit|rec|ref|route|scheduled|server|service|sig|struct|then|to|try|type|val|when|while|with)\b' 0:keyword
add-highlighter shared/lyno/code/ regex '\b(Error|None|Ok|Some|false|null|true)\b' 0:value
add-highlighter shared/lyno/code/ regex '\b(Auth|Cache|Db|Mail|Page|Permissions|Queue|Schedule|Session|Storage|call|can|check|context|dispatch|head|isAllowed|is_allowed|live|live_channel|navigate|query|raw_html|redirect|state|status|title|user|z_index|z_index_current|z_index_next|z_index_release)\b' 0:builtin
add-highlighter shared/lyno/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lyno/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lyno/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lyno/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lyno/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lyno/code/ regex '''([^''\\]|\\[^'']{1,9})''' 0:string
§

hook global BufCreate .*\.(?:lyncb|lcob) %{ set-option buffer filetype lyncb }
hook global WinSetOption filetype=lyncb %{
    require-module lyncb
    add-highlighter window/lyncb ref lyncb
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lyncb }
}
hook global BufSetOption filetype=lyncb %{
    set-option buffer comment_line '*>'
}
provide-module lyncb %§
add-highlighter shared/lyncb regions
add-highlighter shared/lyncb/code default-region group
add-highlighter shared/lyncb/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lyncb/line0 region '\*>' '$' fill comment
add-highlighter shared/lyncb/string0 region '"' '"' fill string
add-highlighter shared/lyncb/code/ regex '\b(ADD|ALL|AND|Admin|Auth|BY|CALL|COMPUTE|CONTENT|CONTEXT|Context|DATA|DELIMITED|DIVIDE|ELSE|END-EVALUATE|END-IF|END-PERFORM|END-RENDER|ENVIRONMENT|EVALUATE|EVENT-VALUE|Endpoint|FILE|FOR|FROM|FUNCTION|GOBACK|IDENTIFICATION|IF|INSPECT|INTO|Init|JSON|Json|LENGTH|LINKAGE|LIVE|LOCAL-STORAGE|LOWER-CASE|Live|MOVE|MULTIPLY|Middleware|NAVIGATE|NOT|NUMVAL|NoLayout|OCCURS|OF|OR|OTHER|PERFORM|POINTER|PREVENT-DEFAULT|PROCEDURE|Params|Permission|Public|REFERENCE|RELOAD|RENDER|RETURN|RUN|RateLimit|Route|Rpc|SIZE|SPACES|STATE|STOP|STRING|SUBTRACT|Scheduled|Service|State|TALLYING|THEN|TIMES|TO|TOGGLE|TRIM|UNTIL|UPPER-CASE|USING|VARYING|WHEN|WITH|WORKING-STORAGE|ZERO|ZEROS|PROGRAM-ID)\b' 0:keyword
add-highlighter shared/lyncb/code/ regex '\b(BINARY-DOUBLE|BINARY-LONG|COMP|COMP-3|PACKED-DECIMAL|PIC|PICTURE|VALUE)\b' 0:type
add-highlighter shared/lyncb/code/ regex '\b(AUTH-CHECK|AUTH-USER|DB-EXEC|DB-QUERY|IS-ALLOWED|LIVE-NOTIFY|PAGE-HEAD|PAGE-REDIRECT|PAGE-TITLE|QUEUE-PUSH|call|context|isAllowed|is_allowed|live|navigate|state|zIndex|zIndexNext|zIndexRelease)\b' 0:builtin
add-highlighter shared/lyncb/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lyncb/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lyncb/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lyncb/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lyncb/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lyncb/code/ regex '(?<![A-Za-z])''([^''\\\n]|\\.)*''' 0:string
§

hook global BufCreate .*\.(?:lyns|lswift) %{ set-option buffer filetype lyns }
hook global WinSetOption filetype=lyns %{
    require-module lyns
    add-highlighter window/lyns ref lyns
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lyns }
}
hook global BufSetOption filetype=lyns %{
    set-option buffer comment_line '//'
    set-option buffer comment_block_begin '/*'
    set-option buffer comment_block_end '*/'
}
provide-module lyns %§
add-highlighter shared/lyns regions
add-highlighter shared/lyns/code default-region group
add-highlighter shared/lyns/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lyns/block0 region '/\*' '\*/' fill comment
add-highlighter shared/lyns/line0 region '//' '$' fill comment
add-highlighter shared/lyns/string0 region '"""' '"""' fill string
add-highlighter shared/lyns/string1 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lyns/code/ regex '\b(Admin|Middleware|NoLayout|Permission|Public|RateLimit|Route|Scheduled|Self|Server|Service|as|async|await|break|case|catch|class|continue|default|defer|deinit|do|else|enum|extension|fallthrough|fileprivate|final|for|func|guard|if|import|in|init|inout|internal|is|lazy|let|mutating|nonmutating|open|override|private|protocol|public|repeat|rethrows|return|self|static|struct|subscript|super|switch|throw|throws|try|typealias|unowned|var|weak|where|while)\b' 0:keyword
add-highlighter shared/lyns/code/ regex '\b(Any|Array|Auth|Bool|Data|Date|Db|Dictionary|Double|Error|Event|Float|Int|Int64|LynNode|LynRequest|LynResponse|Model|Optional|Page|Permissions|Result|Schema|Session|Set|String|URL|UploadedFile|Void)\b' 0:type
add-highlighter shared/lyns/code/ regex '\b(false|nil|true)\b' 0:value
add-highlighter shared/lyns/code/ regex '\b(Cache|Mail|Mesh|Queue|Schedule|Storage|Validator|call|can|check|context|dispatch|head|isAllowed|is_allowed|jobProgress|live|liveChannel|navigate|query|rawHtml|redirect|state|status|table|title|user|zIndex|zIndexCurrent|zIndexNext|zIndexRelease)\b' 0:builtin
add-highlighter shared/lyns/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lyns/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lyns/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lyns/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lyns/code/ regex '</?([A-Z][\w.:-]*)' 1:type
§

hook global BufCreate .*\.(?:lynt|ltcl) %{ set-option buffer filetype lynt }
hook global WinSetOption filetype=lynt %{
    require-module lynt
    add-highlighter window/lynt ref lynt
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lynt }
}
hook global BufSetOption filetype=lynt %{
    set-option buffer comment_line '#'
}
provide-module lynt %§
add-highlighter shared/lynt regions
add-highlighter shared/lynt/code default-region group
add-highlighter shared/lynt/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lynt/line0 region '^\h*#' '$' fill comment
add-highlighter shared/lynt/string0 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lynt/code/ regex '\b(Admin|Auth|Middleware|NoLayout|Permission|Public|RateLimit|Route|Scheduled|Server|Service|apply|break|catch|const|continue|else|elseif|error|eval|expr|finally|fn|for|foreach|global|if|let|namespace|on|package|proc|provide|require|return|set|source|switch|then|throw|trap|try|unset|uplevel|upvar|var|variable|while|component)\b' 0:keyword
add-highlighter shared/lynt/code/ regex '\b(false|nil|null|true|undefined)\b' 0:value
add-highlighter shared/lynt/code/ regex '\b(Cache|Db|Mail|Page|Permissions|Queue|Schedule|Session|Storage|after|append|array|binary|call|can|chan|check|clock|close|concat|context|dict|dispatch|encoding|exec|file|flush|format|gets|glob|head|incr|info|isAllowed|is_allowed|jarr|jbool|jnum|job_progress|jobj|join|jstr|lappend|lassign|lindex|linsert|list|live|live_channel|llength|lmap|lrange|lrepeat|lreplace|lsearch|lset|lsort|navigate|open|prop|puts|query|raw_html|read|redirect|regexp|regsub|scan|socket|split|state|status|string|subst|title|user|vwait|z_index|z_index_next|z_index_release)\b' 0:builtin
add-highlighter shared/lynt/code/ regex '[$]+[A-Za-z_]\w*' 0:variable
add-highlighter shared/lynt/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lynt/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lynt/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lynt/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lynt/code/ regex '</?([A-Z][\w.:-]*)' 1:type
§

hook global BufCreate .*\.(?:lyngl|lgleam) %{ set-option buffer filetype lyngl }
hook global WinSetOption filetype=lyngl %{
    require-module lyngl
    add-highlighter window/lyngl ref lyngl
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lyngl }
}
hook global BufSetOption filetype=lyngl %{
    set-option buffer comment_line '//'
}
provide-module lyngl %§
add-highlighter shared/lyngl regions
add-highlighter shared/lyngl/code default-region group
add-highlighter shared/lyngl/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lyngl/line0 region '//' '$' fill comment
add-highlighter shared/lyngl/string0 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lyngl/code/ regex '\b(Admin|Middleware|NoLayout|Permission|Public|RateLimit|Route|Scheduled|Server|Service|as|assert|async|await|case|catch|const|echo|else|external|fn|if|import|let|opaque|panic|pub|return|todo|try|type|use|var)\b' 0:keyword
add-highlighter shared/lyngl/code/ regex '\b(Auth|BitArray|Bool|Db|Dict|Float|Int|List|Node|Option|Page|Permissions|Result|Session|String)\b' 0:type
add-highlighter shared/lyngl/code/ regex '\b(Error|False|Nil|None|Ok|Some|True|false|null|true|undefined)\b' 0:value
add-highlighter shared/lyngl/code/ regex '\b(Cache|Mail|Queue|Schedule|Storage|call|can|check|context|context_set|dispatch|head|isAllowed|is_allowed|job_progress|live|live_channel|navigate|prop|query|raw_html|redirect|state|status|title|user|z_index|z_index_next|z_index_release)\b' 0:builtin
add-highlighter shared/lyngl/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lyngl/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lyngl/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lyngl/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lyngl/code/ regex '</?([A-Z][\w.:-]*)' 1:type
§

hook global BufCreate .*\.(?:lync|lc) %{ set-option buffer filetype lync }
hook global WinSetOption filetype=lync %{
    require-module lync
    add-highlighter window/lync ref lync
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lync }
}
hook global BufSetOption filetype=lync %{
    set-option buffer comment_line '//'
    set-option buffer comment_block_begin '/*'
    set-option buffer comment_block_end '*/'
}
provide-module lync %§
add-highlighter shared/lync regions
add-highlighter shared/lync/code default-region group
add-highlighter shared/lync/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lync/block0 region '/\*' '\*/' fill comment
add-highlighter shared/lync/line0 region '//' '$' fill comment
add-highlighter shared/lync/string0 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lync/code/ regex '\b(Admin|Auth|Endpoint|Init|Job|Layout|Middleware|NoLayout|NotFound|Params|Permission|RateLimit|Route|Rpc|Scheduled|Server|Service|_Alignas|_Alignof|_Atomic|_Generic|_Noreturn|_Static_assert|_Thread_local|admin|async|auth|auto|await|break|case|const|continue|default|define|do|elif|else|endif|endpoint|enum|error|for|goto|if|ifdef|ifndef|init|job|layout|let|line|middleware|nolayout|notfound|params|permission|pragma|rate_limit|ratelimit|register|restrict|return|route|rpc|scheduled|server|service|sizeof|struct|switch|typedef|undef|union|var|volatile|warning|while)\b' 0:keyword
add-highlighter shared/lync/code/ regex '\b(FILE|LynAmortResult|LynApp|LynDb|LynNode|LynPage|LynPayrollResult|LynPermissions|LynReqCtx|LynSession|LynVal|_Bool|bool|char|double|extern|float|inline|int|int16_t|int32_t|int64_t|int8_t|long|ptrdiff_t|short|signed|size_t|ssize_t|static|time_t|uint16_t|uint32_t|uint64_t|uint8_t|unsigned|void)\b' 0:type
add-highlighter shared/lync/code/ regex '\b(EOF|NULL|false|null|true|undefined)\b' 0:value
add-highlighter shared/lync/code/ regex '\b(Page_head|Page_meta|Page_notFound|Page_path|Page_raw|Page_redirect|Page_status|Page_stylesheet|Page_title|auth_can|auth_login|auth_logout|auth_user|call|context|db_exec|db_last_id|db_query|db_query_one|isAllowed|is_allowed|live|live_emit|lyn_arr|lyn_arr_get|lyn_arr_len|lyn_arr_push|lyn_bool|lyn_clone|lyn_double|lyn_fmt|lyn_int|lyn_null|lyn_obj|lyn_obj_get|lyn_obj_get_bool|lyn_obj_get_double|lyn_obj_get_int|lyn_obj_get_str|lyn_obj_set|lyn_p|lyn_str|lyn_throw|navigate|queue_get|queue_progress|queue_push|req_body|req_files|req_param|req_query|session_del|session_get|session_set|state)\b' 0:builtin
add-highlighter shared/lync/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lync/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lync/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lync/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lync/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lync/code/ regex '''([^''\\]|\\[^'']{1,9})''' 0:string
§

hook global BufCreate .*\.(?:lyncpp|lcpp) %{ set-option buffer filetype lyncpp }
hook global WinSetOption filetype=lyncpp %{
    require-module lyncpp
    add-highlighter window/lyncpp ref lyncpp
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lyncpp }
}
hook global BufSetOption filetype=lyncpp %{
    set-option buffer comment_line '//'
    set-option buffer comment_block_begin '/*'
    set-option buffer comment_block_end '*/'
}
provide-module lyncpp %§
add-highlighter shared/lyncpp regions
add-highlighter shared/lyncpp/code default-region group
add-highlighter shared/lyncpp/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lyncpp/block0 region '/\*' '\*/' fill comment
add-highlighter shared/lyncpp/line0 region '//' '$' fill comment
add-highlighter shared/lyncpp/string0 region 'R"\(' '\)"' fill string
add-highlighter shared/lyncpp/string1 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lyncpp/code/ regex '\b(Admin|Auth|Endpoint|Init|Job|Layout|NoLayout|NotFound|Permission|Public|RateLimit|Route|Rpc|Scheduled|Service|alignas|alignof|auto|break|case|catch|class|co_await|co_return|co_yield|concept|const|const_cast|consteval|constinit|continue|decltype|default|define|delete|do|dynamic_cast|elif|else|endif|enum|error|explicit|extern|final|for|friend|goto|if|ifdef|ifndef|line|mutable|namespace|new|noexcept|operator|override|pragma|private|protected|public|reinterpret_cast|requires|return|sizeof|static_cast|struct|switch|template|this|thread_local|throw|try|typedef|typename|undef|union|using|virtual|volatile|warning|while)\b' 0:keyword
add-highlighter shared/lyncpp/code/ regex '\b(constexpr|inline|static)\b' 0:type
add-highlighter shared/lyncpp/code/ regex '\b(NULL|false|nullptr|true)\b' 0:value
add-highlighter shared/lyncpp/code/ regex '\b(isAllowed|is_allowed)\b' 0:builtin
add-highlighter shared/lyncpp/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lyncpp/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lyncpp/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lyncpp/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lyncpp/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lyncpp/code/ regex '''([^''\\]|\\[^'']{1,9})''' 0:string
§

hook global BufCreate .*\.(?:lynpa|lpas) %{ set-option buffer filetype lynpa }
hook global WinSetOption filetype=lynpa %{
    require-module lynpa
    add-highlighter window/lynpa ref lynpa
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lynpa }
}
hook global BufSetOption filetype=lynpa %{
    set-option buffer comment_line '//'
    set-option buffer comment_block_begin '(*'
    set-option buffer comment_block_end '*)'
}
provide-module lynpa %§
add-highlighter shared/lynpa regions
add-highlighter shared/lynpa/code default-region group
add-highlighter shared/lynpa/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lynpa/block0 region '\(\*' '\*\)' fill comment
add-highlighter shared/lynpa/line0 region '//' '$' fill comment
add-highlighter shared/lynpa/code/ regex '\b(Admin|Auth|Component|Layout|Middleware|NotFound|Page|Permission|Public|RateLimit|Route|Rpc|Schedule|Service|Unit|abstract|and|array|as|begin|break|case|cdecl|class|const|continue|default|div|do|downto|else|end|except|exit|external|file|finalization|finally|for|function|goto|if|implementation|in|inherited|initialization|inline|interface|is|let|mod|not|object|of|on|or|out|overload|override|packed|private|procedure|program|property|protected|public|published|raise|read|record|repeat|result|self|set|shl|shr|stdcall|then|threadvar|to|try|type|unit|until|uses|var|virtual|while|with|write|xor)\b' 0:keyword
add-highlighter shared/lynpa/code/ regex '\b(AnsiChar|AnsiString|Boolean|Byte|Char|Currency|Double|Extended|Int64|Integer|LongInt|Pointer|QWord|RawByteString|Real|ShortInt|Single|SizeInt|SmallInt|String|TLynConfig|TLynNode|TLynQuery|TLynRequest|TLynResponse|TLynUploadedFile|TLynVal|TStringArray|TStringBuilder|TStringList|UnicodeString|Variant|WideChar|Word)\b' 0:type
add-highlighter shared/lynpa/code/ regex '\b(false|nil|null|true)\b' 0:value
add-highlighter shared/lynpa/code/ regex '\b(LynArr|LynAuthCheck|LynAuthId|LynAuthLogin|LynAuthLogout|LynAuthUser|LynBool|LynCacheGet|LynCacheSet|LynDbExec|LynDbLastInsertId|LynDbQuery|LynDbQueryOne|LynDbTransaction|LynFloat|LynFrag|LynH|LynInt|LynLivePublish|LynMailSend|LynNull|LynObj|LynPageHead|LynPageMeta|LynPageNotFound|LynPagePath|LynPageRedirect|LynPageStatus|LynPageTitle|LynPermAssignRole|LynPermRegister|LynQueueDispatch|LynQueueProgress|LynQueueRegister|LynRaw|LynResHtml|LynResJson|LynResRedirect|LynResText|LynSessionDelete|LynSessionGet|LynSessionSet|LynStorageGet|LynStoragePut|LynStr|LynThrow|LynVal|LynValidate|call|can|classes|coalesce|concat|containsStr|containsText|context|count|endsWith|every|filter|find|formatMoney|hasKey|includes|isAllowed|is_allowed|join|keys|live|lower|map|merge|navigate|num|push|range|reverse|slice|some|sort|startsWith|state|str|sum|trimStr|truthy|upper|values|z_index|z_index_current|z_index_next|z_index_release)\b' 0:builtin
add-highlighter shared/lynpa/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lynpa/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lynpa/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lynpa/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lynpa/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lynpa/code/ regex '(?<![A-Za-z])''([^''\\\n]|\\.)*''' 0:string
§

hook global BufCreate .*\.(?:lynroc|lroc) %{ set-option buffer filetype lynroc }
hook global WinSetOption filetype=lynroc %{
    require-module lynroc
    add-highlighter window/lynroc ref lynroc
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lynroc }
}
hook global BufSetOption filetype=lynroc %{
    set-option buffer comment_line '#'
}
provide-module lynroc %§
add-highlighter shared/lynroc regions
add-highlighter shared/lynroc/code default-region group
add-highlighter shared/lynroc/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lynroc/line0 region '#' '$' fill comment
add-highlighter shared/lynroc/string0 region '"""' '"""' fill string
add-highlighter shared/lynroc/string1 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lynroc/code/ regex '\b(Admin|Auth|Component|Layout|Middleware|Module|NotFound|Page|Permission|Public|RateLimit|Route|Rpc|Schedule|Service|and|app|as|break|continue|crash|dbg|else|expect|expects|exposing|for|if|import|in|is|match|module|or|package|packages|platform|provides|return|then|try|var|when|while)\b' 0:keyword
add-highlighter shared/lynroc/code/ regex '\b(Bool|Box|Dec|Dict|F32|F64|Frac|I128|I16|I32|I64|I8|Int|List|Num|Option|Result|Set|Str|Try|U128|U16|U32|U64|U8)\b' 0:type
add-highlighter shared/lynroc/code/ regex '\b(Err|False|None|Ok|Some|True|false|null|true)\b' 0:value
add-highlighter shared/lynroc/code/ regex '\b(Cache|Db|Env|Html|Http|Lyn|LynCrypto|Mail|Queue|State|Storage|append|as_bool|as_int|as_str|call|can|classes|coalesce|context|el|encodeURIComponent|entries|escape|filter|format_money|fragment|get_bool|get_int|get_str|has_key|isAllowed|is_allowed|is_null|items|join_with|keep_if|len|live|map|navigate|push|raw|safe_url|state|sublist|trim|truthy|val)\b' 0:builtin
add-highlighter shared/lynroc/code/ regex '[$]+[A-Za-z_]\w*' 0:variable
add-highlighter shared/lynroc/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lynroc/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lynroc/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lynroc/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lynroc/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lynroc/code/ regex '''([^''\\]|\\[^'']{1,9})''' 0:string
§

hook global BufCreate .*\.(?:lynmojo|lmojo) %{ set-option buffer filetype lynmojo }
hook global WinSetOption filetype=lynmojo %{
    require-module lynmojo
    add-highlighter window/lynmojo ref lynmojo
    hook -once -always window WinSetOption filetype=.* %{ remove-highlighter window/lynmojo }
}
hook global BufSetOption filetype=lynmojo %{
    set-option buffer comment_line '#'
}
provide-module lynmojo %§
add-highlighter shared/lynmojo regions
add-highlighter shared/lynmojo/code default-region group
add-highlighter shared/lynmojo/html_comment region '<!--' '-->' fill comment
add-highlighter shared/lynmojo/line0 region '#' '$' fill comment
add-highlighter shared/lynmojo/string0 region '"""' '"""' fill string
add-highlighter shared/lynmojo/string1 region '''''''' '''''''' fill string
add-highlighter shared/lynmojo/string2 region '"' '(?<!\\)(\\\\)*"' fill string
add-highlighter shared/lynmojo/code/ regex '\b(and|as|assert|async|await|break|case|class|comptime|continue|def|deinit|del|elif|else|enum|except|finally|for|from|global|if|imm|import|in|is|lambda|match|mut|nonlocal|not|or|out|pass|raise|raises|ref|return|struct|trait|try|var|where|while|with|yield)\b' 0:keyword
add-highlighter shared/lynmojo/code/ regex '\b(AnyType|Bool|Boolable|CollectionElement|Copyable|DType|Dict|Equatable|Float16|Float32|Float64|Hashable|HtmlAttr|ImplicitlyCopyable|Int|Int16|Int32|Int64|Int8|List|LynVal|Movable|OpaquePointer|Optional|Pointer|Representable|SIMD|Scalar|Self|Set|Sized|Slice|Span|StaticString|String|StringSlice|Stringable|Tuple|UInt|UInt16|UInt32|UInt64|UInt8|UnsafePointer|Variant|Writable)\b' 0:type
add-highlighter shared/lynmojo/code/ regex '\b(False|None|True)\b' 0:value
add-highlighter shared/lynmojo/code/ regex '\b(abs|append|call|contains_ci|context|ctx_get|ctx_provide|dispatch|enumerate|filter|format_money|initials|isAllowed|is_allowed|len|live|live_publish|live_use|lyn_arr|lyn_bool|lyn_float|lyn_int|lyn_json|lyn_null|lyn_obj|lyn_obj_raw|lyn_str|lyn_throw|lyn_throw_str|lyn_to_json|lyn_val|map|max|min|navigate|print|range|rpc_arg_bool|rpc_arg_float|rpc_arg_int|rpc_arg_str|rpc_arg_val|short_date|sorted|state|state_use|ucfirst|zip)\b' 0:builtin
add-highlighter shared/lynmojo/code/ regex '@+[A-Za-z_][\w.]*' 0:meta
add-highlighter shared/lynmojo/code/ regex '\b[0-9]\w*(\.[0-9]+)?\b' 0:value
add-highlighter shared/lynmojo/code/ regex '(?<=\s)[A-Za-z][\w:-]*(?==)' 0:attribute
add-highlighter shared/lynmojo/code/ regex '</?[a-z][\w-]*|/?>' 0:keyword
add-highlighter shared/lynmojo/code/ regex '</?([A-Z][\w.:-]*)' 1:type
add-highlighter shared/lynmojo/code/ regex '(?<![A-Za-z])''([^''\\\n]|\\.)*''' 0:string
§
