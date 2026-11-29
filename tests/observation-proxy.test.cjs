const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');

test('Vite releases a pending upstream GET when its downstream disconnects', { timeout: 10000 }, async t => {
  const { preview } = await import('vite');
  const upstream = http.createServer();
  upstream.listen(0, '127.0.0.1');
  await once(upstream, 'listening');
  t.after(() => { upstream.closeAllConnections(); upstream.close(); });
  const { port } = upstream.address();
  const prior = process.env.TRUSTMESH_API_TARGET;
  process.env.TRUSTMESH_API_TARGET = 'http://127.0.0.1:' + port;
  t.after(() => {
    if (prior === undefined) delete process.env.TRUSTMESH_API_TARGET;
    else process.env.TRUSTMESH_API_TARGET = prior;
  });
  const server = await preview({ logLevel: 'silent', preview: { host: '127.0.0.1', port: 0 } });
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.httpServer.address().port + '/api/cluster/status';
  const arrival = once(upstream, 'request');
  const client = http.get(url);
  client.on('error', () => {}); // This client deliberately abandons its response.
  const [, response] = await arrival;
  const closed = once(response, 'close');
  client.destroy();
  await closed;
  assert.equal(response.writableFinished, false);
  upstream.once('request', (_req, res) => res.end('fresh observation'));
  assert.equal(await (await fetch(url)).text(), 'fresh observation');
});
