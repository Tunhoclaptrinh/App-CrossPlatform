const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { selectMetroPort } = require('./metro-port.cjs');

async function listen(t, handler) {
  const server = http.createServer(handler).listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  return server.address().port;
}

test('reuses a Metro server whose project path contains encoded spaces', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'evesense metro '));
  t.after(() => fs.rmdirSync(root));
  const preferred = await listen(t, (_req, res) => {
    res.setHeader('X-React-Native-Project-Root', encodeURI(root.split(path.sep).join('/')));
    res.end('packager-status:running');
  });
  assert.deepEqual(await selectMetroPort(preferred, root), { port: preferred, running: true });
});

test('leaves a foreign Metro in place and skips reserved ports', async t => {
  const preferred = await listen(t, (_req, res) => {
    res.setHeader('X-React-Native-Project-Root', encodeURI(os.tmpdir().split(path.sep).join('/')));
    res.end('packager-status:running');
  });
  const result = await selectMetroPort(preferred, __dirname, { reserved: [preferred + 1] });
  assert.notEqual(result.port, preferred);
  assert.notEqual(result.port, preferred + 1);
  assert.equal(result.running, false);
  await assert.rejects(selectMetroPort(preferred, __dirname, { allowFallback: false }), /unavailable/);
  const response = await fetch(`http://127.0.0.1:${preferred}/status`);
  assert.equal(await response.text(), 'packager-status:running');
});
