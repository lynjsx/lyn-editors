// Made by scripts/build.mjs
/// The id of the server, the command, and where a project has its own copy of it
pub const SERVERS: &[(&str, &str, &[&str])] = &[
    ("lyn-lsp", "lyn", &["vendor/bin/lyn", "bin/lyn"]),
    ("lyng-lsp", "lyn", &["bin/lyn"]),
    ("lynr-lsp", "lynr", &["exe/lynr", "bin/lynr"]),
    ("lynp-lsp", "lynp", &["bin/lynp"]),
    ("lynpy-lsp", "lynpy", &["bin/lynpy", ".venv/bin/lynpy", "venv/bin/lynpy"]),
    ("lynj-lsp", "lynj", &["bin/lynj"]),
    ("lyncs-lsp", "lyncs", &["bin/lyncs"]),
    ("lynl-lsp", "lynlua", &["bin/lynlua"]),
    ("lynz-lsp", "lynz", &["bin/lynz", "zig-out/bin/lynz"]),
    ("lynrs-lsp", "lynrs", &["target/release/lynrs", "target/debug/lynrs", "bin/lynrs"]),
    ("lynd-lsp", "lynd", &["bin/lynd"]),
    ("lynx-lsp", "lynx", &["bin/lynx"]),
    ("lyne-lsp", "lyne", &["bin/lyne"]),
    ("lyno-lsp", "lyno", &["_build/default/bin/main.exe", "bin/lyno"]),
    ("lyncb-lsp", "lyncb", &["bin/lyncb"]),
    ("lyns-lsp", "lyns", &["bin/lyns"]),
    ("lynt-lsp", "lynt", &["bin/lynt"]),
    ("lyngl-lsp", "lyngl", &["bin/lyngl"]),
    ("lync-lsp", "lync", &["bin/lync"]),
    ("lyncpp-lsp", "lyncpp", &["bin/lyncpp"]),
];
