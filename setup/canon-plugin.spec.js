import assert from 'node:assert/strict';

import {
  canonPluginInspectionHealthy,
  checkCanonPlugin,
  reconcileCanonPlugin,
} from './canon-plugin.js';

const canon = '/home/example/tanaab/canon';
const dist = `${canon}/dist`;

function fixture(paths) {
  const state = { paths, effects: [], inspection: null };
  const ops = {
    inspect: () => state.inspection,
    read: () => state.paths,
    run(command, args, options) {
      if (command === 'bun') {
        assert.equal(options.cwd, canon);
        state.effects.push(args.join(' '));
        return;
      }
      assert.equal(command, 'openclaw');
      assert.deepEqual(args.slice(0, 3), ['config', 'set', 'plugins.load.paths']);
      assert.deepEqual(JSON.parse(args[args.indexOf('--expect-current-json') + 1]), state.paths);
      state.paths = JSON.parse(args[3]);
      state.effects.push('cleanup');
    },
    install(path, options) {
      assert.equal(path, dist);
      assert.deepEqual(options, { force: true, link: true });
      state.paths = [...state.paths, dist];
      state.inspection = {
        plugin: { id: 'tanaab', rootDir: path, status: 'loaded', enabled: true },
        install: { source: 'path', sourcePath: path, acceptedSurface: { skills: ['new-skill'] } },
      };
      state.effects.push('link');
    },
    enable(id) {
      assert.equal(id, 'tanaab');
      state.effects.push('enable');
    },
  };
  return { state, ops };
}

describe('setup/canon-plugin', () => {
  it('should accept the loaded distribution without installation metadata', () => {
    const plugin = { id: 'tanaab', rootDir: dist, status: 'loaded', enabled: true };
    assert.equal(checkCanonPlugin({ plugin }, canon), true);
    assert.equal(checkCanonPlugin({ plugin, install: { sourcePath: canon } }, canon), true);
  });

  it('should reject missing, inactive, or incorrectly located plugins', () => {
    const plugin = { id: 'tanaab', rootDir: dist, status: 'loaded', enabled: true };
    assert.equal(checkCanonPlugin(null, canon), false);
    for (const change of [
      { id: 'other' },
      { enabled: false },
      { status: 'starting' },
      { rootDir: canon },
      { rootDir: '/other/dist' },
    ]) {
      assert.equal(checkCanonPlugin({ plugin: { ...plugin, ...change } }, canon), false);
    }
  });

  it('should build before linking, preserve unrelated paths and leave a second apply idle', () => {
    const { state, ops } = fixture(['/other', dist, canon, '~/tanaab/canon/', '/another']);
    state.inspection = { plugin: { id: 'tanaab', enabled: true, status: 'loaded', rootDir: dist } };
    reconcileCanonPlugin(canon, ops);
    assert.deepEqual(state.paths, ['/other', dist, '/another']);
    assert.deepEqual(state.effects, [
      'install --frozen-lockfile',
      'run build:plugin',
      'link',
      'cleanup',
      'enable',
    ]);
    state.effects = [];
    reconcileCanonPlugin(canon, ops);
    assert.deepEqual(state.effects, []);
  });

  it('should support a fresh link without rewriting a clean path list', () => {
    const { state, ops } = fixture([]);
    reconcileCanonPlugin(canon, ops);
    assert.deepEqual(state.paths, [dist]);
    assert.ok(!state.effects.includes('cleanup'));
  });

  it('should keep the old link if the build fails', () => {
    const { state, ops } = fixture([canon]);
    ops.run = (command, args) => {
      assert.equal(command, 'bun');
      if (args.includes('build:plugin')) throw new Error('build failed');
    };
    assert.throws(() => reconcileCanonPlugin(canon, ops), /build failed/u);
    assert.deepEqual(state.paths, [canon]);
    assert.deepEqual(state.effects, []);
  });

  it('should not remove the old path when OPENCLAW did not register the new link', () => {
    const { state, ops } = fixture([canon]);
    ops.install = () => {};
    assert.throws(() => reconcileCanonPlugin(canon, ops), /not linked/u);
    assert.deepEqual(state.paths, [canon]);
  });

  it('should require the loaded CANON plugin to expose at least one skill', () => {
    const healthy = {
      plugin: { id: 'tanaab', enabled: true, status: 'loaded', rootDir: dist },
      install: { source: 'path', sourcePath: dist, acceptedSurface: { skills: ['any-name'] } },
    };
    assert.equal(canonPluginInspectionHealthy(healthy, canon), true);
    assert.equal(
      canonPluginInspectionHealthy(
        { ...healthy, plugin: { ...healthy.plugin, rootDir: canon } },
        canon,
      ),
      false,
    );
    assert.equal(
      canonPluginInspectionHealthy(
        { ...healthy, install: { ...healthy.install, sourcePath: canon } },
        canon,
      ),
      false,
    );
    assert.equal(
      canonPluginInspectionHealthy(
        { ...healthy, install: { ...healthy.install, acceptedSurface: { skills: [] } } },
        canon,
      ),
      false,
    );
    assert.equal(
      canonPluginInspectionHealthy(
        { ...healthy, plugin: { ...healthy.plugin, status: 'error' } },
        canon,
      ),
      false,
    );
    assert.equal(
      canonPluginInspectionHealthy(
        { ...healthy, plugin: { ...healthy.plugin, status: 'disabled', enabled: false } },
        canon,
      ),
      false,
    );
    assert.equal(
      canonPluginInspectionHealthy(
        { ...healthy, plugin: { ...healthy.plugin, status: 'starting' } },
        canon,
      ),
      false,
    );
    assert.equal(
      canonPluginInspectionHealthy(
        { ...healthy, install: { ...healthy.install, acceptedSurface: {} } },
        canon,
      ),
      false,
    );
  });
});
