" What every Lyn file type sets
function! lyn#ftplugin(exts, line, block) abort
  let l:start = empty(a:line) ? a:block[0][0] : a:line[0]
  let &l:commentstring = empty(a:line) ? a:block[0][0] . ' %s ' . a:block[0][1] : l:start . ' %s'
  let l:parts = map(copy(a:line), '":" . v:val')
  for [l:a, l:b] in a:block
    let l:parts += ['s1:' . l:a, 'mb:*', 'ex:' . l:b]
  endfor
  let &l:comments = join(l:parts, ',')
  let &l:suffixesadd = '.' . join(a:exts, ',.')
  setlocal formatoptions-=t formatoptions+=croql autoindent
  setlocal matchpairs+=<:>
  " % goes from a tag to its end, with matchit
  let b:match_ignorecase = 0
  let b:match_words = '<\@<=\([A-Za-z][A-Za-z0-9_.:-]*\)[^>]*\%(/\@1<!>\|$\):<\@<=/\1>'
  let b:undo_ftplugin = 'setlocal commentstring< comments< suffixesadd< formatoptions< autoindent< matchpairs< | unlet! b:match_ignorecase b:match_words'
endfunction

" The command that starts a language's server, or [] when it isn't there.
" g:lyn_commands = {'lynpy': ['/path/to/lynpy', 'lsp']} names one. g:lyn_project_tools = 1 also takes the project's own.
function! lyn#command(id, root) abort
  let l:named = get(get(g:, 'lyn_commands', {}), a:id, [])
  if !empty(l:named) | return l:named | endif
  let l:server = g:lyn#servers#all[a:id]
  if get(g:, 'lyn_project_tools', 0)
    for l:own in l:server.project
      let l:file = a:root . '/' . l:own
      if filereadable(l:file) | return (a:id ==# 'lyn' ? ['php'] : []) + [l:file, 'lsp'] | endif
    endfor
  endif
  " The commands of PHP and Go have the same name, so for PHP the one on the PATH may be the wrong one
  return a:id !=# 'lyn' && executable(l:server.cli) ? [l:server.cli, 'lsp'] : []
endfunction

function! lyn#root(file) abort
  let l:found = findfile('lyn.json', fnamemodify(a:file, ':p:h') . ';')
  return l:found ==# '' ? fnamemodify(a:file, ':p:h') : fnamemodify(l:found, ':p:h')
endfunction
