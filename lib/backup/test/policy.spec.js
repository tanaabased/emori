import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const manifest = globalThis.Bun.YAML.parse(
  readFileSync(new URL('../../../.agent-system/agent.yaml', import.meta.url), 'utf8'),
);
const { backup } = manifest;

describe('EMORI backup policy (manifest)', () => {
  it('should require OpenClaw state and respect Git ignore rules', () => {
    assert.equal(backup['openclaw-state'], 'required');
    assert.equal(backup['git-ignore'], true);
  });

  it('should include private continuity without opting ignored scratch back in', () => {
    const includes = backup.include.map((pattern) => new globalThis.Bun.Glob(pattern));
    const isIncluded = (path) => includes.some((glob) => glob.match(path));

    for (const path of [
      'MEMORY.md',
      'DREAMS.md',
      'BOOTSTRAP.md',
      'memory/daily/entry.md',
      '.private/notes/entry.md',
    ]) {
      assert.ok(isIncluded(path), `Missing backup inclusion for ${path}`);
    }

    for (const path of [
      '.scratch/probe',
      '.temp/probe',
      'node_modules/package/index.js',
      '.agent-system/backups/old.tar.gz',
    ]) {
      assert.ok(!isIncluded(path), `Unexpected backup inclusion for ${path}`);
    }
  });
});
