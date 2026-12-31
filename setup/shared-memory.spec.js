import assert from 'node:assert/strict';
import { sharedMemoryPatch } from './shared-memory.js';

describe('shared recall', () => {
  for (const enabled of [undefined, false, true]) {
    it(`enables missing or disabled settings once (initial: ${enabled})`, () => {
      const current =
        enabled === undefined
          ? {}
          : {
              memory: { search: { enabled, rememberAcrossConversations: enabled } },
              plugins: { entries: { 'active-memory': { enabled, config: { enabled } } } },
            };
      const patch = sharedMemoryPatch(current);
      if (enabled) assert.equal(patch, null);
      else {
        assert.deepEqual(patch.memory.search, { enabled: true, rememberAcrossConversations: true });
        assert.equal(patch.plugins.entries['active-memory'].enabled, true);
        assert.equal(patch.plugins.entries['active-memory'].config.enabled, true);
        assert.equal(sharedMemoryPatch(patch), null);
      }
    });
  }
  it('preserves existing plugin access and leaves private settings out of the patch', () => {
    const host = {
      plugins: { allow: ['other'], entries: { other: { enabled: true } } },
      agents: { entries: { other: { memory: { search: { enabled: false } } } } },
      memory: { search: { provider: 'local' } },
    };
    const original = structuredClone(host);
    const patch = sharedMemoryPatch(host);
    assert.deepEqual(patch.plugins.allow, ['other', 'active-memory']);
    assert.deepEqual(Object.keys(patch.plugins.entries), ['active-memory']);
    assert.equal(patch.agents, undefined);
    assert.equal(patch.memory.search.provider, undefined);
    assert.deepEqual(host, original);
  });
  it('does not lift a host-wide plugin ban', () => {
    assert.throws(() => sharedMemoryPatch({ plugins: { enabled: false } }), /policy/);
    assert.throws(() => sharedMemoryPatch({ plugins: { deny: ['active-memory'] } }), /policy/);
  });
});
