# Lyn for every editor

[Lyn](https://lynjsx.com) is JSX in 23 backend languages. This repository holds its plugins for every editor.
The VS Code extension is in [`vscode/`](vscode). In VS Code, Cursor, Windsurf and VSCodium, download the `.vsix` file of its
[latest release](https://github.com/lynjsx/lyn-editors/releases?q=vscode-v&expanded=true) (tagged `vscode-v…`) and run
"Extensions: Install from VSIX".

| Editor | Colors | Comments | Snippets | Outline | Language server | Folder |
|---|---|---|---|---|---|---|
| VS Code, Cursor, Windsurf, VSCodium | ✓ | ✓ | ✓ | ✓ | ✓ | `vscode` |
| JetBrains IDEs, 2025.3 and later | ✓ | ✓ | – | from the server | ✓ with LSP4IJ | `jetbrains` |
| Zed | ✓ | ✓ | ✓ | ✓ | ✓ | `zed` |
| Neovim 0.11+ | ✓ | ✓ | – | from the server | ✓ | `vim` |
| Vim 9 | ✓ | ✓ | – | – | ✓ with vim-lsp | `vim` |
| Helix | ✓ | ✓ | – | from the server | ✓ | `helix` |
| Emacs 29+ | ✓ | ✓ | – | from the server | ✓ with Eglot | `emacs` |
| Sublime Text 4 | ✓ | ✓ | ✓ | – | ✓ with LSP | `sublime` |
| Visual Studio 2022 | ✓ | – | – | – | – | `visual-studio` |
| TextMate | ✓ | ✓ | ✓ | – | – | `textmate` |
| Kate, KWrite | ✓ | ✓ | – | – | – | `kate` |
| Notepad++ | ✓ | ✓ | – | – | – | `notepad++` |
| Kakoune | ✓ | ✓ | – | – | – | `kakoune` |
| micro | ✓ | – | – | – | – | `micro` |
| nano | ✓ | ✓ | – | – | – | `nano` |

Each language has two file extensions, and every plugin knows both: Lyn's own (`.lyn`, `.lynpy`, `.lynrs`) and `l` with the
language's (`.lphp`, `.lpy`, `.lrs`). The [whole list](vscode/README.md). Vim has other languages for `.lex` (Lex; here Elixir) and
`.lc` (Elsa; here C), so there these two are Lyn's only below a folder with a `lyn.json`.

## The language server

Every Lyn language has its own server: `lynpy lsp`, `lynr lsp` and so on. The plugins find it on the `PATH`.

Most projects also have the command in their own folder, such as `bin/lynpy`. **The plugins don't run that by default**,
because opening a file would then run a program from the folder it is in. Turn it on if you trust the projects you open.

**Lyn PHP needs this step**: its command is always `vendor/bin/lyn` in the project, and `lyn` on the `PATH` is Lyn Go's.

| Editor | Run the project's own command | Name a command |
|---|---|---|
| JetBrains | Trust the project | Settings › Tools › Lyn |
| Zed | `"lsp": { "lyn-lsp": { "settings": { "project_tools": true } } }` | `"lsp": { "lynpy-lsp": { "binary": { "path": "…" } } }` |
| Vim, Neovim | `let g:lyn_project_tools = 1` | `let g:lyn_commands = {'lynpy': ['/path/to/lynpy', 'lsp']}` |
| Emacs | `(setq lyn-project-tools t)` | `(setq lyn-commands …)`, see `C-h v lyn-commands` |
| Helix | Remove the `#` before Lyn PHP's `language-servers` | `command` in `languages.toml` |
| Sublime Text | Set `enabled` to `true` for `lyn-lyn` | `command` in `LSP.sublime-settings` |

## Install

Clone this repository first. `lyn-editors` below is the folder of that clone.

### JetBrains IDEs

Download `lyn-jetbrains-….zip` from the [latest release](https://github.com/lynjsx/lyn-editors/releases/latest), then choose
Settings › Plugins › ⚙ › Install Plugin from Disk and pick the zip. To build it yourself, run `cd jetbrains && ./gradlew buildPlugin`. It needs the free
[LSP4IJ](https://plugins.jetbrains.com/plugin/23257-lsp4ij) plugin, which the IDE offers to install.

### Zed

Install [Rust](https://rustup.rs), run `zed: install dev extension` from the command palette, and pick the `zed` folder.

### Neovim and Vim

```sh
# Neovim
mkdir -p ~/.local/share/nvim/site/pack/lyn/start && ln -s "$PWD/lyn-editors/vim" ~/.local/share/nvim/site/pack/lyn/start/lyn
# Vim
mkdir -p ~/.vim/pack/lyn/start && ln -s "$PWD/lyn-editors/vim" ~/.vim/pack/lyn/start/lyn
```

`:help lyn` has the settings, and `:checkhealth lyn` shows which servers Neovim found.

### Helix

```sh
mkdir -p ~/.config/helix/runtime/queries ~/.config/helix/runtime/grammars
cp -R lyn-editors/helix/runtime/queries/. ~/.config/helix/runtime/queries/
cat lyn-editors/helix/languages.toml >> ~/.config/helix/languages.toml
hx --grammar fetch
hx --grammar build
```

Helix does this for all its languages at once, so it takes a few minutes. An error about another language does no harm.

### Emacs

```elisp
(add-to-list 'load-path "/path/to/lyn-editors/emacs")
(require 'lyn-mode)
```

Each language has its own mode, such as `lynpy-mode`. PHP's is `lynphp-mode`. `M-x eglot` starts the server.

### Sublime Text

Copy `sublime/Lyn` into the folder that Preferences › Browse Packages opens. For the servers, install the
[LSP](https://packagecontrol.io/packages/LSP) package and merge `sublime/LSP.sublime-settings` into its settings.

### The others

| Editor | What to do |
|---|---|
| TextMate | Double-click `textmate/Lyn.tmbundle` |
| Visual Studio 2022 | Copy `visual-studio/Lyn` into `%USERPROFILE%\.vs\Extensions` and start it again |
| Kate, KWrite | Copy `kate/*.xml` into `~/.local/share/org.kde.syntax-highlighting/syntax` |
| Notepad++ | Copy `notepad++/*.xml` into `%APPDATA%\Notepad++\userDefineLangs` and start it again |
| Kakoune | Copy `kakoune/lyn.kak` into `~/.config/kak/autoload` |
| micro | Copy `micro/*.yaml` into `~/.config/micro/syntax` |
| nano | Add `include "/path/to/lyn-editors/nano/*.nanorc"` to `~/.nanorc` |

## What was tested

| Tested how | Editors |
|---|---|
| In the editor, the first 20 languages (Pascal, Roc and Mojo came later) | Vim, Neovim, Helix, Kakoune, micro, nano, Emacs |
| With the real language servers | Neovim (the first 20), Emacs (5 languages) |
| With JetBrains' own tests and plugin verifier, 2025.3 to 2026.3 | JetBrains |
| Extension builds and every query runs, **not opened in the editor** | Zed |
| Files checked, **not opened in the editor** | Sublime Text, TextMate, Visual Studio, Kate, Notepad++ |

The editors that color line by line (micro, nano, Kakoune, Notepad++) don't know where markup ends, so a keyword in the
text of a page is colored too.

## Working on it

Most files here are made by scripts, and say so in their first line. Change the source instead:

| Change | Then run |
|---|---|
| Words, snippets, icons: in the VS Code extension, [`vscode/`](vscode) | `node scripts/sync.mjs && node scripts/build.mjs` |
| Comments and strings of a language: `data/hosts.json` | the same, and `node scripts/tree-sitter.mjs` |
| The parser: `tree-sitter/common` | `node scripts/tree-sitter.mjs` |
| How an editor's files look: `scripts/build.mjs` | `node scripts/build.mjs` |

`node scripts/check.mjs` parses every Lyn file of the repositories next to this one, runs the queries and checks the files.

Zed and Helix download the parsers from the commit in `data/grammar-rev`. Set it to a pushed commit after changing a parser.

MIT licensed.
