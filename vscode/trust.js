'use strict';

// Restricted Mode: a folder the user doesn't trust yet. Lyn reads its files there and starts nothing: no language
// server, no PHP, no terminal, no request to a dev server. No `vscode` import: test/extension_test.mjs also runs
// this in plain Node.

/** The button under a refusal. VS Code gives its own page this name. */
const MANAGE_TRUST = 'Manage Workspace Trust';

/** What each command does. Every one of them starts a program or opens the dev server. */
const COMMANDS = {
  'lyn.compilePreview': 'compile this file',
  'lyn.build': 'build the project',
  'lyn.serve': 'start the dev server',
  'lyn.check': 'check the project',
  'lyn.list': 'list the pages and endpoints',
  'lyn.openStudio': 'open Lyn Studio',
  'lyn.openAdmin': 'open the admin console',
  'lyn.restartLsp': 'start the language servers',
  'lyn.debug': 'start debugging',
  'lyn.hmrInstall': 'install lyn-hmr',
  'lyn.hmrStatus': 'show the hot reloading status',
};

/** Why a command does nothing in a folder that isn't trusted, and what to do about it. */
function refusal(command) {
  return `Lyn can't ${COMMANDS[command] || 'run this command'} in Restricted Mode: trust this folder first.`;
}

/**
 * The ways out of the editor: a program, a terminal, a request. In a folder that isn't trusted, each of them throws.
 * Commands and checks ask first and say why they don't run; this stops the one that forgets to ask.
 * @template {Record<string, (...args: any[]) => any>} T
 * @param {() => boolean} trusted
 * @param {T} ways
 * @returns {T}
 */
function onlyTrusted(trusted, ways) {
  return Object.fromEntries(Object.entries(ways).map(([name, go]) => [name, (...args) => {
    if (!trusted()) throw new Error(`Lyn starts nothing in Restricted Mode (${name}).`);
    return go(...args);
  }]));
}

/** How many milliseconds to wait for the settings of a folder that was just trusted. */
const SETTINGS_WAIT = 200;

/**
 * Runs something as soon as the user trusts the folder and the folder's own settings count. VS Code says that a folder
 * is trusted a moment before that, and then reports the change of the settings; without this wait, a program named in
 * the folder's settings would not be the one that starts. A folder without such settings reports no change.
 * @param {{onDidGrantWorkspaceTrust: Function, onDidChangeConfiguration: Function}} workspace vscode.workspace
 * @param {() => void} run
 * @returns {{dispose(): void}}
 */
function whenTrusted(workspace, run) {
  let changed = null;
  let timer = null;
  const stop = () => {
    clearTimeout(timer);
    if (changed) changed.dispose();
    changed = null;
  };
  const go = () => {
    stop();
    run();
  };
  const granted = workspace.onDidGrantWorkspaceTrust(() => {
    stop();
    changed = workspace.onDidChangeConfiguration((e) => { if (e.affectsConfiguration('lyn')) go(); });
    timer = setTimeout(go, SETTINGS_WAIT);
  });
  return { dispose: () => { stop(); granted.dispose(); } };
}

module.exports = { MANAGE_TRUST, COMMANDS, SETTINGS_WAIT, refusal, onlyTrusted, whenTrusted };
