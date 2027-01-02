import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';

import { homebrewEnvironment, sqliteVectorPackage } from './brew-dependencies.js';
import { canonPluginInspectionHealthy, configPathUnset } from './canon-plugin.js';
import { imessagePluginInspectionHealthy, imessagePluginSource } from './imessage-plugin.js';
import { pluginInspectionHealthy } from './plugin.js';

describe('setup helper', () => {
  it('should keep every setup task entrypoint executable', () => {
    const scripts = readdirSync(new URL('../scripts/', import.meta.url)).filter((name) =>
      /^setup-.+-task\.js$/u.test(name),
    );
    assert.notEqual(scripts.length, 0);
    for (const script of scripts) {
      assert.notEqual(statSync(new URL(`../scripts/${script}`, import.meta.url)).mode & 0o111, 0);
    }
  });

  it('should preserve Agent System routing for Homebrew child commands', () => {
    const result = homebrewEnvironment({
      AGENT_SYSTEM_EXEC_AUTHORITY: 'authority',
      AGENT_SYSTEM_EXEC_CAPABILITY: 'capability',
      PATH: '/managed/launchers:/host/bin',
      PRESERVE: 'yes',
    });
    assert.equal(result.PATH, '/managed/launchers:/host/bin');
    assert.equal(result.AGENT_SYSTEM_EXEC_AUTHORITY, 'authority');
    assert.equal(result.AGENT_SYSTEM_EXEC_CAPABILITY, 'capability');
    assert.equal(result.HOMEBREW_NO_AUTO_UPDATE, '1');
    assert.equal(result.PRESERVE, 'yes');
  });

  it('should select platform-specific SQLite vector packages', () => {
    assert.equal(sqliteVectorPackage('darwin', 'arm64'), 'sqlite-vec-darwin-arm64');
    assert.equal(sqliteVectorPackage('darwin', 'x64'), 'sqlite-vec-darwin-x64');
    assert.throws(() => sqliteVectorPackage('linux', 'x64'), /unavailable for linux-x64/u);
  });

  it('should accept only the enabled healthy requested plugin', () => {
    assert.equal(
      pluginInspectionHealthy(
        { plugin: { id: 'tanaab', enabled: true, status: 'loaded' } },
        'tanaab',
      ),
      true,
    );
    assert.equal(
      pluginInspectionHealthy(
        { plugin: { id: 'tanaab', enabled: false, status: 'disabled' } },
        'tanaab',
      ),
      false,
    );
    assert.equal(
      pluginInspectionHealthy(
        { plugin: { id: 'other', enabled: true, status: 'loaded' } },
        'tanaab',
      ),
      false,
    );
  });

  it('should require the loaded Canon plugin to expose at least one skill', () => {
    const canon = '/Users/emori/tanaab/canon';
    const dist = `${canon}/dist`;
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

  it('should recognize only an explicitly unset config path', () => {
    assert.equal(
      configPathUnset(
        {
          status: 1,
          stdout: JSON.stringify({
            ok: false,
            error: {
              message:
                'Config path is valid but unset: skills.load.extraDirs. The runtime default applies.',
            },
          }),
        },
        'skills.load.extraDirs',
      ),
      true,
    );
    assert.equal(
      configPathUnset({ status: 1, stdout: '{"ok":false}' }, 'skills.load.extraDirs'),
      false,
    );
  });

  it('should require the official iMessage channel plugin', () => {
    assert.equal(imessagePluginSource, '@openclaw/imessage');
    assert.equal(
      imessagePluginInspectionHealthy({
        plugin: {
          id: 'imessage',
          enabled: true,
          status: 'loaded',
          packageName: '@openclaw/imessage',
          channelIds: ['imessage'],
        },
        install: { resolvedName: null },
      }),
      true,
    );
    assert.equal(
      imessagePluginInspectionHealthy({
        plugin: {
          id: 'imessage',
          enabled: true,
          status: 'loaded',
          packageName: '@other/imessage',
          channelIds: ['imessage'],
        },
        install: { resolvedName: '@other/imessage' },
      }),
      false,
    );
  });
});

describe('workspace memory setup declaration', () => {
  it('should declare memory setup in the host phase', () => {
    const base = new URL('../.agent-system/', import.meta.url);
    const readYaml = (file) => globalThis.Bun.YAML.parse(readFileSync(new URL(file, base), 'utf8'));
    const manifest = readYaml('agent.yaml');
    const hostSetup = readYaml(manifest['setup-host'].file);
    assert.ok(hostSetup.steps.some(({ id }) => id === 'workspace-memory'));
  });
});
