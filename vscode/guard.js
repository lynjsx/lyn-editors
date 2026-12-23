// Ends a language server that takes the computer's memory. A compiler that gets stuck on a half-written line can ask for
// a gigabyte a second and never answer again; the editor would wait, and the computer would stand still.
const cp = require('child_process');

/** What a server may take, in MB, while it leaves a message without an answer. */
const LIMIT = 1500;
/** When to look, in ms after a message that nothing has followed. After a minute a server is left to its work. */
const LOOKS = [500, 500, 500, 1000, 1500, 2000, 4000, 10000, 20000, 20000];

/** Per system: the program that tells a process's memory, where the number is, and how many of its units make a MB. */
const TOOLS = {
  // `ps` leaves out what macOS has compressed, and that is most of a process that has gone wild.
  darwin: (pid) => ['/usr/bin/footprint', ['-f', 'bytes', '-p', pid], /Footprint:\s*(\d+)/, 1024 * 1024],
  win32: (pid) => ['tasklist', ['/FI', `PID eq ${pid}`, '/FO', 'CSV', '/NH'], /"([\d.,\s]+?)\s?K[^"]*"\s*$/m, 1024],
  linux: (pid) => ['ps', ['-o', 'rss=', '-p', pid], /(\d+)/, 1024],
};

/** The memory of a process in MB, or 0 when it can't be told. */
function memoryOf(pid) {
  const [program, args, number, units] = (TOOLS[process.platform] || TOOLS.linux)(String(pid));
  return new Promise((resolve) => {
    cp.execFile(program, args, { timeout: 5000, windowsHide: true }, (err, out) => {
      const m = number.exec(String(out || ''));
      resolve(m ? Number(m[1].replace(/\D/g, '')) / units : 0);
    });
  });
}

/**
 * Watches one server. `sent` and `answered` are called for every message; `end(mb)` once, when it has taken too much.
 * @param {number} pid
 * @param {(mb: number) => void} end
 */
function guard(pid, end, { memory = memoryOf, limit = LIMIT, looks = LOOKS } = {}) {
  let turn = 0; // goes up with every answer: a look that an answer has overtaken means nothing
  let waiting = false;
  const later = (n, at) => {
    const timer = setTimeout(async () => {
      const mb = at === turn ? await memory(pid) : 0;
      if (at !== turn) return;
      if (mb > limit) { turn++; end(mb); } else if (n + 1 < looks.length) later(n + 1, at); else waiting = false;
    }, looks[n]);
    if (timer.unref) timer.unref();
  };
  return {
    sent() { if (!waiting) { waiting = true; later(0, turn); } },
    answered() { turn++; waiting = false; },
  };
}

module.exports = { guard, memoryOf, LIMIT };
