# Lyn for VS Code (Multi-Language JSX)

Unified language support for the entire **LynJSx ecosystem** across all **23 languages**:

| Language | Extension | CLI / LSP | Directives / Attributes |
| --- | --- | --- | --- |
| **Lyn PHP** | `.lyn`, `.lphp` | `lyn` (`lyn lsp` / `tool.php`) | `#[Route]`, `#[Admin]`, `#[Permission]`, `#[Auth]`, `#[Service]`, `#[RateLimit]` |
| **Lyn Go** | `.lyng`, `.lgo` | `lyn lsp` | `//lyn:route`, `//lyn:admin`, `//lyn:permission`, `//lyn:service`, `//lyn:auth` |
| **Lyn Rails** | `.lynr`, `.lrb` | `lynr lsp` | `route`, `admin`, `permission`, `auth`, `service`, `rate_limit` |
| **Lyn Perl** | `.lynp`, `.lpl` | `lynp lsp` | `route(...)`, `admin(...)`, `permission(...)`, `auth(...)`, `service(...)` |
| **Lyn Python** | `.lynpy`, `.lpy` | `lynpy lsp` | `@route`, `@admin`, `@permission`, `@auth`, `@service`, `@rate_limit` |
| **Lyn Java** | `.lynj`, `.ljava` | `lynj lsp` | `@Route`, `@Admin`, `@Permission`, `@Auth`, `@Service`, `@RateLimit` |
| **Lyn C#** | `.lyncs`, `.lcs` | `lyncs lsp` | `[Route]`, `[Admin]`, `[Permission]`, `[Auth]`, `[Service]`, `[RateLimit]` |
| **Lyn Lua** | `.lynl`, `.llua` | `lynlua lsp` | `-- @route`, `-- @admin`, `-- @permission`, `-- @auth`, `-- @service`, `-- @param` |
| **Lyn Zig** | `.lynz`, `.lzig` | `lynz lsp` | `//lyn:route`, `//lyn:admin`, `//lyn:permission`, `//lyn:service`, `//lyn:auth` |
| **Lyn Rust** | `.lynrs`, `.lrs` | `lynrs lsp` | `#[route]`, `#[admin]`, `#[permission]`, `#[auth]`, `#[service]`, `//lyn:` |
| **Lyn Dart** | `.lynd`, `.ldart` | `lynd lsp` | `@Route`, `@Admin`, `@Permission`, `@Auth`, `@Service`, `@RateLimit` |
| **Lyn Elixir** | `.lynx`, `.lex` | `lynx lsp` | `@route`, `@admin`, `@permission`, `@auth`, `@service`, `@rate_limit` |
| **Lyn Erlang** | `.lyne`, `.lerl` | `lyne lsp` | `-page`, `-component`, `-route`, `-admin`, `-permission`, `-auth`, `-service` |
| **Lyn OCaml** | `.lyno`, `.lml` | `lyno lsp` | `[@@route]`, `[@@admin]`, `[@@permission]`, `[@@auth]`, `[@@service]`, `(* lyn: *)` |
| **Lyn COBOL** | `.lyncb`, `.lcob` | `lyncb lsp` | `*> @Route`, `*> @Endpoint`, `*> @Admin`, `*> @Permission`, `IS STATE/CONTEXT/LIVE` |
| **Lyn Swift** | `.lyns`, `.lswift` | `lyns lsp` | `@Route`, `@Admin`, `@Permission`, `@Auth`, `@Service`, `@RateLimit` |
| **Lyn Tcl** | `.lynt`, `.ltcl` | `lynt lsp` | `# @Route`, `# @Admin`, `# @Permission`, `# @Auth`, `# @Server`, `# @RateLimit` |
| **Lyn Gleam** | `.lyngl`, `.lgleam` | `lyngl lsp` | `// @Route`, `// @Admin`, `// @Permission`, `// @Auth`, `// @Server`, `// @RateLimit` |
| **Lyn C** | `.lync`, `.lc` | `lync lsp` | `// @Route`, `// @Endpoint`, `// @Admin`, `// @Permission`, `// @Auth`, `// @Server`, `// @Job` |
| **Lyn C++** | `.lyncpp`, `.lcpp` | `lyncpp lsp` | `// @Route`, `// @Endpoint`, `// @Admin`, `// @Permission`, `// @Public`, `// @Auth`, `// @Job`, `// @Init` |
| **Lyn Pascal** | `.lynpa`, `.lpas` | `lynpa lsp` | `// @Page`, `// @Route`, `// @Layout`, `// @Component`, `// @Rpc`, `// @Admin`, `// @Permission`, `// @Auth`, `// @Schedule` |
| **Lyn Roc** | `.lynroc`, `.lroc` | `lynroc lsp` | `# @Page`, `# @Layout`, `# @NotFound`, `# @Rpc`, `# @Route`, `# @Admin`, `# @Permission`, `# @Auth`, `# @Schedule`, `# @Module` |
| **Lyn Mojo** | `.lynmojo`, `.lmojo` | `lynmojo lsp` | `@page`, `@layout`, `@not_found`, `@component`, `@rpc`, `@public`, `@auth`, `@permission`, `@rate_limit`, `@admin`, `@route`, `@schedule`, `@service` |

Lyn Mojo itself isn't published yet. Its language server checks the markup; mistakes in the Mojo code show with `Lyn: Check Project`.

## Features

- **Native Host + JSX Syntax Highlighting** for all 23 languages, including capitalized component declarations, `<Component />` tags, reactive primitives (`state`, `context`, `live`, `call`, `isAllowed`/`is_allowed`), directives/attributes, `on*` event attributes, and `permission="..."` RBAC attributes.
- **48 Custom Light/Dark SVG File Icons** (one pair per extension, plus native `.tcl`).
- **Zero-Dependency Built-in LSP 3.17 Client** automatically connecting to each language CLI (`<cli> lsp`) for live diagnostics, hover cards, completions, go-to-definition, and document outline symbols.
- **Project-Wide Code Intelligence** across all 23 languages: hover, go-to-definition, and completions for local variables, parameters, functions, components, props, and classes—even while a file doesn't compile.
- **Missing Tags Marked Where They Open**: unclosed JSX elements are underlined at their opening tag.
- **Auto-Closing JSX Tags** across all 23 languages (`lyn.autoCloseTags`).
- **Idiomatic Snippets** for all 23 languages (components, stateful islands, `state`, `context`, `live`, `call`, `route`, `admin`, `permission`).
- **Multi-Language Commands**:
  - `Lyn: Compile & Preview Host Code + JS`
  - `Lyn: Build / Precompile Project`
  - `Lyn: Start Dev Server` (auto-detects active language CLI & `lyn.json`)
  - `Lyn: Check Project` / `Lyn: List Pages, Endpoints & RPCs`
  - `Lyn: Open Lyn Studio (/_lyn/studio)` / `Lyn: Open Admin Console (/_lyn/admin)`
  - `Lyn: Restart Language Servers (LSP)`

## Installation

```bash
code --install-extension lyn-vscode-0.10.0.vsix --force
```

Override any CLI binary path in settings (`lyn.<lang>.binPath` or `lyn.phpPath`) if it is not in your project directory, sibling repo, or on `PATH`.

### A window still runs the old version

An open window keeps the version it started with. After an update, run **Developer: Reload Window** in each open window.

From 0.9.10 on, Lyn tells you when a newer version is installed, with a button that reloads the window. **Developer: Show Running Extensions** lists the version a window runs.

## Restricted Mode

VS Code opens a folder you haven't trusted in Restricted Mode. Lyn then only reads your files. Colors, icons, snippets, closing tags, the outline, suggestions, hover, go to definition and errors about tags that don't match all work.

Lyn starts no program there: no language server, no PHP, no check, no terminal and no dev server. A command that needs one tells you so. Settings that name a program, such as `lyn.phpPath`, are not taken from the folder.

To turn everything on, run **Workspaces: Manage Workspace Trust** and trust the folder. The language servers then start on their own.
