//! Starts each Lyn language's own server: the one in the settings, the project's, or the one on the PATH.
mod languages;

use zed_extension_api::{self as zed, settings::LspSettings, Command, LanguageServerId, Result, Worktree};

struct Lyn;

impl zed::Extension for Lyn {
    fn new() -> Self {
        Lyn
    }

    fn language_server_command(&mut self, id: &LanguageServerId, worktree: &Worktree) -> Result<Command> {
        let (server, cli, project) = languages::SERVERS.iter().find(|s| s.0 == id.as_ref()).ok_or_else(|| format!("Lyn has no server named {id}"))?;
        let env = worktree.shell_env();
        let php = *server == "lyn-lsp";
        let run = |file: String| if php { ("php".to_string(), vec![file, "lsp".to_string()]) } else { (file, vec!["lsp".to_string()]) };

        let set = LspSettings::for_worktree(id.as_ref(), worktree).ok();
        let project_tools = set.as_ref().and_then(|s| s.settings.as_ref()).and_then(|s| s.get("project_tools")).and_then(|v| v.as_bool()).unwrap_or(false);
        if let Some(named) = set.and_then(|s| s.binary) {
            if let Some(path) = named.path {
                let (command, args) = run(path);
                return Ok(Command { command, args: named.arguments.unwrap_or(args), env });
            }
        }
        // Opening a file shouldn't run a program from its folder, so this is off until the user turns it on.
        // Zed reads only text for an extension: a compiled program isn't found here and belongs on the PATH.
        if project_tools {
            for own in *project {
                if worktree.read_text_file(own).is_ok() {
                    let (command, args) = run(format!("{}/{own}", worktree.root_path()));
                    return Ok(Command { command, args, env });
                }
            }
        }
        // PHP's command has the same name as Go's, so the one on the PATH may be the wrong one
        if !php {
            if let Some(command) = worktree.which(cli) {
                return Ok(Command { command, args: vec!["lsp".to_string()], env });
            }
        }
        Err(format!("{cli} wasn't found. In Zed's settings, name it in lsp.{server}.binary.path, or set lsp.{server}.settings.project_tools to true to run the project's own. Commands on the PATH are found too, except PHP's."))
    }
}

zed::register_extension!(Lyn);
