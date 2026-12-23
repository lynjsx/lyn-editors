// A language server that takes the computer's memory is ended; one that only needs time is not.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { guard, memoryOf, LIMIT } = require('../guard.js');
const { LspBridge } = require('../multilang.js');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (yes, ms = 15000) => { const end = Date.now() + ms; while (!yes()) { if (Date.now() > end) return false; await wait(10); } return true; };

test('the memory of a process is told in MB', async () => {
  const mb = await memoryOf(process.pid);
  assert.ok(mb > 15 && mb < 4000, `${mb} MB for this test`);
  assert.equal(await memoryOf(2 ** 22 - 3), 0); // no such process
});

/** A guard with a memory that the test decides, looking every 10 ms. */
function watched(memory) {
  const ended = [];
  let looks = 0;
  const g = guard(1, (mb) => ended.push(mb), { memory: async () => { looks++; return memory(looks); }, limit: 100, looks: Array(6).fill(10) });
  return { g, ended, looks: () => looks };
}

test('a server that answers is never looked at', async () => {
  const w = watched(() => 1e6);
  w.g.sent();
  w.g.answered();
  await wait(60);
  assert.deepEqual([w.ended.length, w.looks()], [0, 0]);
});

test('a server that takes its time, or much memory but answers, is left alone', async () => {
  const slow = watched(() => 99);
  slow.g.sent();
  await wait(150);
  assert.deepEqual([slow.ended.length, slow.looks()], [0, 6]); // not watched for ever either
  slow.g.sent();
  await until(() => slow.looks() > 6);
  assert.ok(slow.looks() > 6, 'the next message is watched again');

  let answer;
  const big = watched(() => new Promise((resolve) => { answer = () => resolve(1e6); }));
  big.g.sent();
  await until(() => answer);
  big.g.answered(); // while its memory is being looked up
  answer();
  await wait(40);
  assert.equal(big.ended.length, 0);
});

test('a server that grows without an answer is ended once, whatever is sent to it meanwhile', async () => {
  const w = watched((look) => look * 40);
  const typing = setInterval(() => w.g.sent(), 3);
  assert.ok(await until(() => w.ended.length));
  await wait(60);
  clearInterval(typing);
  assert.equal(w.ended[0], 120);
});

// A real process: it answers, until a text holds "stuck"; then it only takes memory. Limited to 1 GB, should the test fail.
const SERVER = `
let buf = '';
const say = (m) => { const s = JSON.stringify(m); process.stdout.write('Content-Length: ' + s.length + '\\r\\n\\r\\n' + s); };
process.stdin.on('data', (d) => {
  buf += d;
  for (let m; (m = /^Content-Length: (\\d+)\\r\\n\\r\\n/.exec(buf)) && buf.length >= m[0].length + +m[1];) {
    const msg = JSON.parse(buf.slice(m[0].length, m[0].length + +m[1]));
    buf = buf.slice(m[0].length + +m[1]);
    if (msg.id) say({ jsonrpc: '2.0', id: msg.id, result: { capabilities: {} } });
    if (/stuck/.test(JSON.stringify(msg.params || ''))) { const all = []; while (all.length < 100) all.push(Buffer.alloc(1e7, all.length + 1)); for (;;); }
    if (msg.method === 'textDocument/didChange') say({ jsonrpc: '2.0', method: 'textDocument/publishDiagnostics', params: { uri: 'x', diagnostics: [] } });
  }
});`;

test('a stuck server is ended, starts again with the next change, and stays off after the third time', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lyn-guard-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'server.js'), SERVER);
  const ended = [], answers = [];
  const bridge = new LspBridge({ cmd: process.execPath, prefixArgs: [path.join(dir, 'server.js')], cwd: dir }, null, {
    guard: { limit: 200, looks: Array(100).fill(50) }, onEnded: (...args) => ended.push(args), onDiagnostics: () => answers.push(1),
  });
  t.after(() => bridge.stop());
  const change = (text) => bridge.notify('textDocument/didChange', { contentChanges: [{ text }] });
  for (const time of [1, 2, 3]) {
    assert.equal(await bridge.start(), true, `start ${time}`);
    const { pid } = bridge.proc;
    change('fine');
    assert.ok(await until(() => answers.length === time), 'it answers');
    change('stuck');
    assert.ok(await until(() => ended.length === time), 'it is ended');
    const [mb, off, times] = ended[time - 1];
    assert.ok(mb > 200, `${mb} MB`);
    assert.deepEqual([off, times], [time === 3, time]);
    assert.ok(await until(() => { try { process.kill(pid, 0); return false; } catch { return true; } }), 'its process is gone');
  }
  assert.equal(await bridge.start(), false);
  assert.ok(LIMIT >= 1000, 'the limit in use is above what a healthy server takes');
});
