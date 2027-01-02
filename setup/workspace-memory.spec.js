import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

describe('setup/workspace-memory declaration', () => {
  it('should declare memory setup in the host phase', () => {
    const base = new URL('../.agent-system/', import.meta.url);
    const readYaml = (file) => globalThis.Bun.YAML.parse(readFileSync(new URL(file, base), 'utf8'));
    const manifest = readYaml('agent.yaml');
    const hostSetup = readYaml(manifest['setup-host'].file);
    assert.ok(hostSetup.steps.some(({ id }) => id === 'workspace-memory'));
  });
});
