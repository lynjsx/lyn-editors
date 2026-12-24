" Made by scripts/build.mjs
if exists('b:did_ftplugin') | finish | endif
let b:did_ftplugin = 1
call lyn#ftplugin(['lyn', 'lphp'], ['//', '#'], [['/*', '*/']])
