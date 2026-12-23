" Colors for all Lyn languages: markup that nests, and the words, strings and comments of the language around it.
" Each syntax/<language>.vim calls lyn#syntax#load() with its own words.

let s:void = '\%(area\|base\|br\|col\|embed\|hr\|img\|input\|link\|meta\|param\|source\|track\|wbr\)'
" <T>, <int> and <class T> belong to the language around the markup
let s:nottag = '\%(\u\>\|\%(class\|typename\|int\|num\|bool\|double\|dynamic\|void\|String\|Object\)\>\)\@!'
let s:before = '\%([A-Za-z0-9_)\]:<]\)\@1<!'
" In the text of a page a tag may touch the word before it: Total<strong>5</strong>
let s:touching = '\%([A-Za-z0-9_)\]:]\)\@1<='
let s:name = '[A-Za-z][A-Za-z0-9_.:-]*'

function! s:quote(text) abort
  return escape(a:text, '\.*$^~[]')
endfunction

function! s:words(group, list) abort
  for l:from in range(0, len(a:list) - 1, 60)
    execute 'syntax keyword' a:group join(a:list[l:from : l:from + 59])
  endfor
endfunction

function! lyn#syntax#load(id, lang) abort
  let l:l = a:lang
  let b:lyn_language = a:id
  execute 'syntax case' l:l.icase ? 'ignore' : 'match'
  execute 'syntax iskeyword @,48-57,_' . (l:l.dash ==# '' ? '' : ',' . l:l.dash)
  syntax sync fromstart

  " The language: words, numbers, names with a sign in front
  syntax cluster lynCode contains=lynKeyword,lynDefine,lynType,lynConstant,lynBuiltin,lynNumber,lynVariable,lynDirective,lynString,lynChar,lynComment,lynPreProc,lynHeredoc,lynBlock,lynParens,lynElement,lynFragment,lynVoid
  call s:words('lynKeyword', l:l.keyword)
  call s:words('lynType', l:l.type)
  call s:words('lynConstant', l:l.constant)
  call s:words('lynBuiltin', l:l.builtin)
  if !empty(l:l.define)
    execute 'syntax keyword lynDefine' join(l:l.define) 'nextgroup=lynName skipwhite'
  endif
  syntax match lynName /\.\=\s*\zs\h[A-Za-z0-9_-]*[?!]\=/ contained
  syntax match lynNumber /\<\d[0-9A-Za-z_]*\%(\.\d\w*\)\=/
  syntax match lynDirective /@\+\h[A-Za-z0-9_.]*/
  if l:l.var !=# ''
    execute 'syntax match lynVariable /[' . escape(l:l.var, '$') . ']\+\h\w*/'
  endif

  " { } and ( ) count their own, so that the end of an expression in markup is found
  syntax region lynBlock matchgroup=lynBrace start=/{/ end=/}/ contains=@lynCode fold
  syntax region lynParens matchgroup=lynBrace start=/(/ end=/)/ contains=@lynCode

  " Strings and comments
  syntax match lynEscape /\\./ contained
  for l:q in l:l.strings
    let l:raw = l:l.raw || l:q ==# '`'
    execute 'syntax region lynString start=/' . l:q . '/ end=/' . l:q . '/' . (l:raw ? '' : ' skip=/\\\\\|\\' . l:q . '/ contains=lynEscape,lynInterpolation')
  endfor
  for l:q in reverse(filter(copy(l:l.strings), 'len(v:val) == 3'))
    execute 'syntax region lynString start=/' . l:q . '/ end=/' . l:q . '/ contains=lynEscape,lynInterpolation'
  endfor
  for [l:a, l:b] in l:l.long
    execute 'syntax region lynString start=/' . s:quote(l:a) . '/ end=/' . s:quote(l:b) . '/'
  endfor
  if l:l.char
    syntax match lynChar /'\%([^'\\]\|\\[^']\{1,9}\|\\'\)'/
  endif
  let l:open = {'lynr': '#{', 'lynx': '#{', 'lynd': '${', 'lyns': '\\('}
  if has_key(l:open, a:id)
    execute 'syntax region lynInterpolation matchgroup=lynBrace start=/' . (a:id ==# 'lyns' ? '\\(' : s:quote(l:open[a:id])) . '/ end=/' . (a:id ==# 'lyns' ? ')' : '}') . '/ contained contains=@lynCode'
  endif
  if a:id ==# 'lyn'
    syntax region lynHeredoc start=/<<<\s*["']\=\z(\h\w*\)["']\=$/ end=/^\s*\z1\>/
    syntax match lynDirective /#\[/
  elseif a:id ==# 'lynr' || a:id ==# 'lynp'
    syntax region lynHeredoc start=/<<[~-]\=["']\=\z(\u\w*\)["']\=/ end=/^\s*\z1\>/
  endif
  for l:c in l:l.line
    if l:c ==# '#' && a:id ==# 'lyn'
      syntax match lynComment /#\[\@!.*/ contains=lynNote,@Spell
    elseif a:id ==# 'lynt'
      syntax match lynComment /\%(^\|;\)\s*\zs#.*/ contains=lynNote,@Spell
    else
      execute 'syntax match lynComment /' . escape(s:quote(l:c), '/') . '.*/ contains=lynNote,@Spell'
    endif
  endfor
  for [l:a, l:b] in l:l.block
    execute 'syntax region lynComment start=/' . escape(s:quote(l:a), '/') . '/ end=/' . escape(s:quote(l:b), '/') . '/ contains=lynNote,@Spell'
  endfor
  syntax match lynNote /\%(@\|lyn:\)\a\w*/ contained
  if a:id ==# 'lync' || a:id ==# 'lyncpp'
    syntax match lynPreProc /^\s*#\s*\%(include\|define\|undef\|ifdef\|ifndef\|if\|else\|elif\|endif\|pragma\|error\)\>\%(\\\n\|.\)*/
  endif

  " Markup. Text between tags has no color, and an apostrophe in it starts no string.
  syntax cluster lynMarkup contains=lynElement,lynFragment,lynVoid,lynTextElement,lynTextVoid,lynBlock,lynHtmlComment
  " An opening tag begins behind its <, which only an element has taken
  execute 'syntax region lynOpenTag matchgroup=NONE start=/<\@1<=\a/rs=s matchgroup=lynTagMark end=/\/\@1<!>/ end=/\ze\/>/ contained contains=lynTagName,lynComponent,lynAttribute,lynEvent,lynAttrString,lynBlock'
  for [l:close, l:name] in [['lynCloseTag', '\l[A-Za-z0-9_-]*'], ['lynCloseComponent', '\%(\u[A-Za-z0-9_.:-]*\|\l[A-Za-z0-9_-]*[.:][A-Za-z0-9_.:-]\+\)']]
    for [l:group, l:before, l:only] in [['lynElement', s:before, ''], ['lynTextElement', s:touching, ' contained']]
      execute 'syntax region ' . l:group . ' matchgroup=lynTagMark start=/' . l:before . '<\ze' . s:nottag . '\z(' . l:name . '\)\%([ \t\/>]\|$\)/ matchgroup=' . l:close . ' end=/<\/\z1\s*>/ matchgroup=lynTagMark end=/\/>/ contains=lynOpenTag,@lynMarkup fold' . l:only
    endfor
  endfor
  syntax region lynFragment matchgroup=lynTagMark start=/\%([A-Za-z0-9_)\]:<]\)\@1<!<>\ze\%(\_s*\%(<[^<]\|{\)\|\S\)/ end=/<\/>/ contains=@lynMarkup fold
  execute 'syntax region lynVoid matchgroup=lynTagMark start=/' . s:before . '<\ze' . s:void . '\%([ \t\/>]\|$\)/ end=/\/\=>/ contains=lynTagName,lynAttribute,lynEvent,lynAttrString,lynBlock'
  execute 'syntax region lynTextVoid matchgroup=lynTagMark start=/' . s:touching . '<\ze' . s:void . '\%([ \t\/>]\|$\)/ end=/\/\=>/ contains=lynTagName,lynAttribute,lynEvent,lynAttrString,lynBlock contained'
  syntax match lynTagName /\%(<\|<\/\)\@2<=\l[A-Za-z0-9_-]*/ contained
  syntax match lynComponent /\%(<\|<\/\)\@2<=\%(\u[A-Za-z0-9_.:-]*\|\l[A-Za-z0-9_-]*[.:][A-Za-z0-9_.:-]\+\)/ contained
  syntax match lynAttribute /\%(<\|<\/\)\@2<![A-Za-z_@:][A-Za-z0-9_:.@-]*/ contained
  syntax match lynEvent /\<on\u\a*/ contained
  syntax region lynAttrString start=/"/ end=/"/ contained
  syntax region lynAttrString start=/'/ end=/'/ contained
  syntax region lynHtmlComment start=/<!--/ end=/-->/ contained contains=@Spell

  for [l:from, l:to] in items({'Keyword': 'Keyword', 'Define': 'Keyword', 'Name': 'Function', 'Type': 'Type', 'Constant': 'Constant', 'Builtin': 'Special', 'Number': 'Number', 'Variable': 'Identifier', 'Directive': 'PreProc', 'Note': 'PreProc', 'PreProc': 'PreProc', 'String': 'String', 'AttrString': 'String', 'Char': 'Character', 'Heredoc': 'String', 'Escape': 'SpecialChar', 'Comment': 'Comment', 'HtmlComment': 'Comment', 'TagMark': 'Delimiter', 'CloseTag': 'Statement', 'CloseComponent': 'Type', 'TagName': 'Statement', 'Component': 'Type', 'Attribute': 'Identifier', 'Event': 'Special', 'Brace': 'Delimiter'})
    execute 'highlight default link lyn' . l:from l:to
  endfor
endfunction
