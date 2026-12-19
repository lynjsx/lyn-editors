" Starts the language servers: Neovim has a client of its own, Vim uses the vim-lsp plugin when it is installed
if exists('g:loaded_lyn') | finish | endif
let g:loaded_lyn = 1

if has('nvim')
  lua require('lyn').start()
  finish
endif

function! s:register() abort
  for l:id in keys(g:lyn#servers#all)
    call lsp#register_server({
    \ 'name': l:id . '-lsp',
    \ 'cmd': {_ -> lyn#command(l:id, lyn#root(expand('%:p')))},
    \ 'root_uri': {_ -> lsp#utils#path_to_uri(lyn#root(expand('%:p')))},
    \ 'allowlist': [l:id],
    \ })
  endfor
endfunction
autocmd User lsp_setup runtime autoload/lyn/servers.vim | call s:register()
