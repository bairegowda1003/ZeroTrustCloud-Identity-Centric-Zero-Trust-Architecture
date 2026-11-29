const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

require.extensions['.ts'] = (mod, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  mod._compile(outputText, filename);
};
const { mountRequests } = require('../src/hooks/useCommandSources.ts');
const { shareObservation } = require('../src/utils/shareObservation.ts');

for (const [name, mount] of Object.entries(mountRequests)) {
  test(name + ' mount handoff shares transport, validates payload and recovers after settlement', async t => {
    const calls = [];
    t.mock.method(globalThis, 'fetch', (_, { signal }) => new Promise(resolve => calls.push({ signal, resolve })));
    const outgoing = new AbortController();
    const first = mount(outgoing.signal);
    outgoing.abort();
    const second = mount(new AbortController().signal);
    const third = mount(new AbortController().signal);
    await assert.rejects(first, { name: 'AbortError' });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].signal.aborted, false);
    calls[0].resolve(Response.json({}));
    const outcomes = await Promise.allSettled([second, third]);
    assert.equal(outcomes[0].status, 'rejected');
    assert.equal(outcomes[1].status, 'rejected');
    assert.ok(outcomes[0].reason instanceof Error);
    assert.equal(outcomes[0].reason, outcomes[1].reason);
    const next = mount(new AbortController().signal);
    assert.equal(calls.length, 2);
    calls[1].resolve(Response.json({}));
    await assert.rejects(next);
  });
}

test('abandoned flight cannot receive new consumers or clear a replacement', async () => {
  const calls = [];
  const load = shareObservation(signal => new Promise(resolve => calls.push({ signal, resolve })));
  const outgoing = new AbortController();
  const first = load(outgoing.signal);
  outgoing.abort();
  await assert.rejects(first, { name: 'AbortError' });
  await assert.rejects(load(outgoing.signal));
  assert.equal(calls[0].signal.aborted, true);
  const next = load(new AbortController().signal);
  calls[0].resolve('old');
  await Promise.resolve();
  const peer = load(new AbortController().signal);
  calls[1].resolve('new');
  assert.deepEqual(await Promise.all([next, peer]), ['new', 'new']);
  const fresh = load(new AbortController().signal);
  assert.equal(calls.length, 3);
  calls[2].resolve('fresh');
  assert.equal(await fresh, 'fresh');
});
