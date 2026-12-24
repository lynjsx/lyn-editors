# Changelog

## 0.10.0
- **A second file extension for every language**: `l` and the language's own. `.lphp`, `.lgo`, `.lrb`, `.lpy`, `.lrs` and the others (the list is in the README) are the same as `.lyn`, `.lyng`, `.lynr`, `.lynpy`, `.lynrs`: colors, icons, snippets, suggestions, errors and debugging work in both, also from one to the other. The Lyn of your project has to know them too: this comes with the releases of 24 December 2026: Lyn PHP 0.14.0, Lyn Go 0.11.0, Lyn Ruby 0.12.0, Lyn Python 0.8.0, Lyn Rust 0.5.0 and the others of that day. Lyn Pascal, Lyn Roc and Lyn Mojo know them from their first release on.

## 0.9.10
- **Lyn Mojo** (`.lynmojo`) is the 23rd language.
  - Colors, icons, closing tags and 15 snippets: type `mojo` to see them.
  - Suggestions, hover and go to definition for your variables, functions, structs and imports, for components with their attributes (`<StatusBadge label="4 open" />` for `def status_badge`), and for Lyn's helpers such as `db.query`.
  - Mistakes in the markup are underlined as you type. Mistakes in the Mojo code show with "Lyn: Check Project".
  - Start the server, build, and open Studio or the admin from the command menu. After a change, start the server again to see it.
  - It needs the `lynmojo` command: in the project, in a `lyn-mojo` folder next to it, on the PATH, or named in `lyn.mojo.binPath`. Lyn Mojo itself isn't published yet; colors, snippets and suggestions for your own code work without it.
- **Lyn works in Restricted Mode.** In a folder you haven't trusted, VS Code switched Lyn off completely, colors included. Now colors, icons, snippets, closing tags, the outline, suggestions, hover, go to definition and errors about tags that don't match all work there.
  - No program is started until you trust the folder: no language server, no PHP, no check, no terminal and no hot-reload tool. No request goes to a dev server either. A command that needs one of these says so, with a button to the page where you trust the folder.
  - Once you trust the folder, the language servers and checks start for the files that are open, without a reload.
  - Settings that name a program or change what runs (`lyn.phpPath`, `lyn.<lang>.binPath`, `lyn.serve.host` and others) are not taken from a folder you haven't trusted.
- **A notice when a newer version is installed.** An open window keeps the version it started with. Lyn now says once which version is installed and which one the window runs, with a button that reloads the window.
- **Colors no longer break in the middle of a page.** An operator, a list of types or a text block was taken for a tag, and everything after it lost its colors: `<>` in Pascal, OCaml, Elixir, Gleam, PHP, COBOL and Tcl, `<<>>` in Erlang, `new ArrayList<>()` in Java, `<int>{}` in Dart, `HTML);` after a PHP text block. A tag right after a word (`Date<input />`) has its color too, in every language.
- **Fewer false errors about tags**, in Dart (`<String, List<int>>{}`), Erlang, Elixir, Gleam and PHP.
- **Suggestions, hover and go to definition work after a module's name**, such as `KanbanActions.` in Roc, `store:` in Erlang, `Money.` in OCaml or `catalog::` in C++.
- **A language server that takes the computer's memory is stopped.** It can happen when a compiler gets stuck on a half-written line. Lyn says so, and starts the server again with your next change.
- When a command is missing, the message says so and names the setting for it.
- A Lyn PHP page without Lyn PHP near it gets errors about tags that don't match, as in the other languages.
- `lyn.php.binPath` is listed in the settings, like the path of every other language's command.

0.9.9 was never released: it was a local build of the Mojo support above.

## 0.9.8
- Added full **Lyn Pascal (`.lynpa`)** language support (expanding the unified extension to **21 Lyn languages** + host `.tcl`):
  - Native Free Pascal + JSX TextMate grammar (`syntaxes/lynpa.tmLanguage.json`) with `// @Page` / `@Route` / `@Layout` / `@NotFound` / `@Component` / `@Rpc` / `@Public` / `@Auth` / `@Permission` / `@Admin` / `@RateLimit` / `@Middleware` / `@Service` / `@Schedule` / `@Unit` directives, Pascal types & builtins, void HTML tags (`#jsx-void`), `on*` event attributes, and `permission="..."` RBAC attributes.
  - Light & dark SVG file icons (`icons/lynpa-light.svg`, `icons/lynpa-dark.svg`), Pascal language configuration (`language-configurations/pascal-style.json`), and 12 idiomatic `.lynpa` snippets (`snippets/lynpa.json`).
  - Project-wide code intelligence (`intel.js` with Pascal `function`/`procedure` parameter & `var` local variable support), CLI auto-discovery (`lyn.pascal.binPath` / `bin/lynpa`), and live LSP 3.17 stdio integration (`lynpa lsp`).
- Added full **Lyn Roc (`.lynroc`)** language support (expanding the unified extension to **all 22 Lyn languages** + host `.tcl`):
  - Native Roc 0.1.0 + JSX TextMate grammar (`syntaxes/lynroc.tmLanguage.json`) with `# @Page` / `@Layout` / `@NotFound` / `@Rpc` / `@Public` / `@Auth` / `@Permission` / `@RateLimit` / `@Admin` / `@Route` / `@Schedule` / `@Service` / `@Module` directives, Roc keywords/types/constants, `$mutable_vars`, effectful `!` calls, `|x|` lambdas, `"${interp}"` string interpolation, platform module hooks (`Lyn`, `Html`, `State`, `Db`, `Auth`, `Http`, `Cache`, `Queue`, `Mail`, `Storage`, `LynCrypto`, `Env`, `Service`), void HTML tags (`#jsx-void`), `on*` event attributes, and `permission="..."` RBAC attributes.
  - Roc purple/indigo light & dark SVG file icons (`icons/lynroc-light.svg`, `icons/lynroc-dark.svg`), Roc language configuration (`language-configurations/lynroc.json`), and 13 idiomatic `.lynroc` snippets (`snippets/lynroc.json`).
  - Project-wide code intelligence (`intel.js` with Roc `fn! : ...` / `fn = |...|` declarations, `var $x` / `State.use!` locals, `for` bindings, `"${...}"` interpolation, implicit-return JSX, and `platform/*.roc` framework indexing), CLI auto-discovery (`lyn.roc.binPath` / `bin/lynroc`), and live LSP 3.17 stdio integration (`lynroc lsp`).
- Zed and Helix get tree-sitter parsers for Lyn Pascal and Lyn Roc. Pascal strings have no backslash escapes (`'\'` is a whole string), as Free Pascal reads them.
- **Suggestions, hover and go-to-definition find more local variables**, in every language:
  - Each language has its own list of reserved words. One list for all of them hid ordinary names: `actor` (Python, Dart, Elixir, Swift), `done` (Lua, Rust), `type`, `record`, `default`, `set` and others, and with them the functions and parameters that use them.
  - Names a pattern binds: `let (a, b) =`, `Ok((id, at)) =>` and other match arms, `if let` / `while let` (Rust); `{:ok, value} ->`, `fn {u, i} ->`, `%{name: nm} =`, `x <- ...` (Elixir); `{H, M, S} =`, case clauses, `fun({K, V}) ->` (Erlang); `| Some found ->`, `with Failure why ->`, `fun (e : t) ->`, local functions (OCaml); `let #(a, b) =`, case arms, `use x <-` (Gleam); `let (a, b) =`, `case .some(let x)`, a catch block's `error` (Swift); records `var (a, b) =` (Dart, C#).
  - More declarations: `int a = 1, b = 2;` (Java, C#, C, C++); `for (const auto& x : xs)`, `auto [a, b]`, `catch (const std::exception& e)` (C++); `x is T name` (C#); `foreach ($rows as $key => $row)`, `[$a, $b] =`, `list(...) =`, `global`, `preg_match(..., $m)` (PHP); `x := ...` (Python); `catch |err|` (Zig); `foreach`, `lassign`, `dict for` (Tcl); a `var ( ... )` block (Go); `late final int x;` (Dart); `catch (err)` in browser code (C, Gleam).
  - Tests or expressions before `->` (an Elixir `cond`, a comparison, markup with `fun() ->`) are not taken for declarations.

- **Undefined names and syntax errors from the host compiler.** Each language server now also asks the language's own compiler about the open page (javac, the Go type checker, rustc, swiftc, `dart analyze`, Elixir's compiler, Python's, Ruby's, C#'s, `cc`/`c++ -fsyntax-only`, `zig ast-check`, LuaJIT) and shows its errors at the page's line: an undefined variable, a trailing `+`, an undeclared function, a type error. This comes with each framework's language server (merged on main of every port, in each port's next release); the extension needs no setting for it.

0.9.6 and 0.9.7 were never released: they were local builds of the Pascal and Roc support above.


## 0.9.5
- The extension moved into [lynjsx/lyn-editors](https://github.com/lynjsx/lyn-editors) (folder `vscode/`), with its history; its repository and issue links point there. Releases are tagged `vscode-v…` there.
- Working from source, it finds framework checkouts next to `lyn-editors/` (and Lyn PHP as `phpeir` or `lyn-php`).

## 0.9.4
- **Lyn Go (`.lyng`) follows lyn-go v0.8.0:**
  - A plain tag such as `<StatBadge />` leads to the component of any package of the project: the file's own, then its package's, then the others. Tag suggestions after `<` list the components of every package, the open file's package first, and a tag's props come from the component it means.
  - In a file with `import . "github.com/lynjsx/lyn-go/lyn"`, `func Page() Node` is a component, and bare lyn names (`State`, `PageRequest`, `Node`, ...) lead to their declaration in the lyn package with its docs on hover, and are suggested as you type. A name the project declares itself still comes first.
  - `PageRequest` is highlighted with lyn's other calls.

## 0.9.3
- Added full **Lyn C++ (`.lyncpp`)** language support (expanding the unified extension to **all 20 Lyn languages** + host `.tcl`):
  - Native C++20 + JSX TextMate grammar (`syntaxes/lyncpp.tmLanguage.json`) with `#include <...>`, `// @Route` / `@Endpoint` / `@Admin` / `@Permission` / `@Public` / `@Auth` / `@Job` / `@Scheduled` / `@Service` / `@RateLimit` / `@Init` directives, `lyn::*` / `std::*` types & hooks, raw string literals, void HTML tags (`#jsx-void`), `on*` event attributes, and `permission="..."` RBAC attributes.
  - Light & dark SVG file icons (`icons/lyncpp-light.svg`, `icons/lyncpp-dark.svg`) and 14 idiomatic `.lyncpp` snippets (`snippets/lyncpp.json`).
  - Project-wide code intelligence (`intel.js` with C++ reference parameter `&` and `[&](const T& x)` lambda capture support), CLI auto-discovery (`lyn.cpp.binPath` / `bin/lyncpp`), and live LSP 3.17 stdio integration (`lyncpp lsp`).
- Pointed extension repository and issue links to `https://github.com/lynjsx/lyn-vscode`.

## 0.9.2
- Added full **Lyn C (`.lync`)** language support (expanding the unified extension to **19 Lyn languages** + host `.tcl`):
  - Native C11 + JSX TextMate grammar (`syntaxes/lync.tmLanguage.json`) with `#include <...>`, `// @Route` / `@Endpoint` / `@Admin` / `@Auth` / `@Permission` / `@Server` / `@Job` / `@Scheduled` / `@Service` / `@RateLimit` directives, void HTML tags (`#jsx-void`), template literals, `on*` event attributes, and `permission="..."` RBAC attributes.
  - Light & dark SVG file icons (`icons/lync-light.svg`, `icons/lync-dark.svg`) and 12 idiomatic `.lync` snippets (`snippets/lync.json`).
  - Project-wide code intelligence (`intel.js` with C pointer parameter support), CLI auto-discovery (`lyn.c.binPath` / `bin/lync`), and live LSP 3.17 stdio integration (`lync lsp`).

## 0.9.1
- Added native **Tcl (`.tcl`, `.tm`, `.tk`, `#!/usr/bin/env tclsh`)** syntax highlighting (`syntaxes/tcl.tmLanguage.json`) and light/dark SVG icons, since VS Code does not ship a built-in Tcl grammar.
- Fixed void HTML tag highlighting (`<meta>`, `<link>`, `<input>`, `<br>`, `<hr>`, `<img>`, etc.) via `#jsx-void` across all 9 new grammars (`lynrs`, `lynd`, `lynx`, `lyne`, `lyno`, `lyncb`, `lyns`, `lynt`, `lyngl`), resolving unhighlighted lines after `Page::head {<meta ...>}` in `.lynt` layouts.
- Improved `.lynt` Tcl builtin commands, namespace calls, and safe single-line single-quoted strings so apostrophes inside Tcl `{...}` blocks never swallow subsequent lines.

## 0.9.0
- Expanded into a unified **18-language LynJSx VS Code extension** by adding 9 new languages alongside the original 9:
  - **Lyn Rust (`.lynrs`)**, **Lyn Dart (`.lynd`)**, **Lyn Elixir (`.lynx`)**, **Lyn Erlang (`.lyne`)**, **Lyn OCaml (`.lyno`)**, **Lyn COBOL (`.lyncb`)**, **Lyn Swift (`.lyns`)**, **Lyn Tcl (`.lynt`)**, and **Lyn Gleam (`.lyngl`)**.
- Added 9 full host+JSX TextMate grammars, 9 snippet libraries, 18 light/dark SVG file icons (36 total), and 3 new language configurations (`erlang-comment.json`, `ocaml-comment.json`, `cobol-comment.json`).
- Extended `intel.js` project-wide code intelligence (hover, go-to-definition, completions, unclosed JSX tag diagnostics) and `multilang.js` CLI auto-discovery + LSP 3.17 stdio bridge (now supporting both `\r\n\r\n` and `\n\n` framing) to cover all 18 languages.
- Added per-language `lyn.<lang>.binPath` settings, updated editor toolbar/command-palette menu filters for all 18 languages, and wired directive completions for `#[`, `-`, `[@@`, and `@`.

## 0.8.3
- Hover and go-to-definition work for local variables, parameters, functions, components, classes and their members in all 9 languages, across the project's files. Before, most languages only knew Lyn's own helpers.
- Suggestions list local variables first, then the project's functions and classes; the members of a class, module or package after `.`, `::` or `->`; components and HTML tags after `<`; and a component's props inside its tag. Nothing is suggested in the text between tags.
- A tag that is never closed is marked at its opening tag instead of with one character at a closing tag further down.
- Errors reported as a single character mark the whole word or line.
- A language server that doesn't support a request is no longer asked, which made hovering slow in Lyn Zig.

## 0.8.2
- The extension's repository and issue links point to `github.com/lynjsx/lyn-php`.
- The `.vsix` is attached to lyn-php's GitHub releases, so it can be installed without building it.

## 0.8.1
- Added full **Lyn Lua (`.lynl`)** support: Lua+JSX TextMate grammar (`-- @route`, `-- @admin`, `-- @permission`, `-- @param`), Lua comment/bracket configuration, light & dark SVG file icons, snippets (`luacomp`, `luascomp`, `lualive`, `luacall`, `luaroute`, `luaadmin`, `luaperm`), auto-closing JSX tags, and automatic `lynlua lsp` stdio attachment (total **9 languages** supported).

## 0.8.0
- Expanded into a unified **multi-language LynJSx extension** supporting all **8 Lyn languages**: Lyn PHP (`.lyn`), Lyn Go (`.lyng`), Lyn Rails (`.lynr`), Lyn Perl (`.lynp`), Lyn Python (`.lynpy`), Lyn Java (`.lynj`), Lyn C# (`.lyncs`), and Lyn Zig (`.lynz`).
- Added 7 new TextMate grammars (`lyng`, `lynr`, `lynp`, `lynpy`, `lynj`, `lyncs`, `lynz`) and upgraded `lyn` for `#[Admin]`, `#[Permission]`, `isAllowed()`/`is_allowed()`, `permission="..."`, `live()`, `call()`, and `z_index*()`.
- Added built-in zero-dependency **LSP 3.17 stdio client** connecting automatically to each language's CLI (`lyn`, `lynr`, `lynp`, `lynpy`, `lynj`, `lyncs`, `lynz` `lsp`) with workspace/sibling binary auto-detection and per-language `lyn.<lang>.binPath` settings.
- Added 16 light/dark SVG file icons, per-language comment/bracket configs (`c-style` and `hash-comment`), auto-closing JSX tags, multi-language snippets, and `Lyn: Check Project`, `Lyn: List Pages, Endpoints & RPCs`, `Lyn: Open Lyn Studio`, `Lyn: Open Admin Console`, and `Lyn: Restart Language Servers` commands.

## 0.6.0
- Added `DocumentSymbolProvider` outline & breadcrumb navigation (`Cmd+Shift+O` / `Ctrl+Shift+O`) for components, server functions, and endpoints.
- Added autocomplete suggestions for `Page::title()`, `Page::meta()`, `Page::path()`, `onMount`, and `call()`.
- Added snippets for `pcall` (reactive `call()`), `pupload` (multipart upload with live `$progress`), `plive`, `ptitle`, `pshallow`, and `pzindex`, and removed legacy `async`/`await` snippets.
- Compatible with the new built-in stdio Language Server (`lyn lsp`) for cross-editor support.

## 0.5.2
- Added highlighting for named local handler functions (`async function name(): void {}`) and bare event handler references (`onClick={increment}`).
- Added `pfhandler` and `pafhandler` snippets for named local handler functions inside components.

## 0.5.1
- Added syntax highlighting for local event handler variables inside components (`$handleClick = () => { ... };`, `async ($e) => ...`, `fn() => ...`, `function () { ... }`).
- Added `phandler` and `pahandler` snippets for local event handlers.

## 0.5.0
- Added full PHP 8 attribute highlighting (`#[Route]`, `#[Auth]`, `#[Middleware]`, `#[RateLimit]`, `#[Service]`) including named parameters.
- Added Heredoc & Nowdoc string highlighting (`<<<'PHP' ... PHP;`, `<<<HTML ... HTML;`).
- Added highlighting for new Lyn helpers (`context`, `validate`, `env`, `config`, `csrf_token`, `csrf_field`, `route`, `url`, `redirect`) and static class calls (`Db::`, `Auth::`, `User::`).
- Added snippets for `pctx`, `proute`, `pauth`, and `pservice`.

## 0.4.0
- Project-wide diagnostics, go to definition, hover, Chrome debugging breakpoints, and pushed HMR support.
