'use strict';

// Is a newer version of this extension installed than the one this window runs? A window keeps the version it loaded
// when it started, and nothing on the screen says so. VS Code, Cursor, Windsurf and VSCodium list what is installed in
// extensions.json, next to the folders of the extensions. No `vscode` import: test/extension_test.mjs also runs this
// in plain Node.

const fs = require('fs');
const path = require('path');

/** The list is read at most once in this many milliseconds. */
const GAP = 30000;

const VERSION = /^(\d+)\.(\d+)\.(\d+)(-[\w.-]+)?(?:\+[\w.-]+)?$/;

/** 0.9.10 is newer than 0.9.9, and 1.0.0 than 1.0.0-beta. A text that isn't a version is never newer. */
function newer(a, b) {
  const x = VERSION.exec(a);
  const y = VERSION.exec(b);
  if (!x || !y) return false;
  for (let i = 1; i <= 3; i++) {
    if (Number(x[i]) !== Number(y[i])) return Number(x[i]) > Number(y[i]);
  }
  return !x[4] && !!y[4];
}

/**
 * The version of an extension in the text of extensions.json. Null when it isn't in there, or when the text isn't
 * such a list: the editor may be writing it at this moment.
 * @param {string} text
 * @param {string} id publisher.name, in any case
 * @returns {string | null}
 */
function installedVersion(text, id) {
  let list;
  try {
    list = JSON.parse(text);
  } catch {
    return null;
  }
  if (!Array.isArray(list)) return null;
  let found = null;
  for (const entry of list) {
    const name = entry && entry.identifier && entry.identifier.id;
    if (typeof name !== 'string' || name.toLowerCase() !== id.toLowerCase() || !VERSION.test(entry.version)) continue;
    if (!found || newer(entry.version, found)) found = entry.version;
  }
  return found;
}

/**
 * Says once for each version that a newer one is installed.
 * @param {object} options
 * @param {string} options.id publisher.name
 * @param {string} options.running the version of this window
 * @param {string} options.folder the folder this extension runs from
 * @param {number} [options.mode] vscode.ExtensionMode: 1 when installed, 2 and 3 when a developer runs it from source
 * @param {(version: string) => void} options.say
 * @param {{get(key: string): any, update(key: string, value: any): any}} [options.memory] what the window said before
 *   its extensions restarted
 * @param {() => number} [options.now] milliseconds that only go up
 * @returns {{look(): Promise<void>, dispose(): void}} call `look` whenever it could be worth it: it keeps to the GAP
 */
function watchInstalled({ id, running, folder, mode = 1, say, memory, now = () => performance.now() }) {
  const before = memory && memory.get('newerVersion');
  let said = before && before.running === running ? before.said : running;
  if (before && before.running !== running) memory.update('newerVersion', undefined);
  let list = null;
  let last = -Infinity;
  let later = null;

  async function look() {
    if (mode !== 1) return;
    const wait = last + GAP - now();
    if (wait > 0) { // too soon: look when the time is up, or an installation just before would go unseen
      if (!later) later = setTimeout(() => { later = null; look(); }, wait);
      return;
    }
    last = now();
    let text;
    try {
      // The real folder: a checkout that is linked into the extensions' folder has no list next to it. Found once,
      // because an update may remove the folder of the version that still runs.
      if (!list) list = path.join(path.dirname(await fs.promises.realpath(folder)), 'extensions.json');
      text = await fs.promises.readFile(list, 'utf8');
    } catch {
      return; // no list: this runs from source, or the editor keeps none
    }
    const version = installedVersion(text, id);
    if (!version || !newer(version, said)) return;
    said = version;
    if (memory) memory.update('newerVersion', { running, said });
    say(version);
  }

  return { look, dispose: () => clearTimeout(later) };
}

module.exports = { GAP, newer, installedVersion, watchInstalled };
