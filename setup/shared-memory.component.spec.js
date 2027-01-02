import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

describe('shared memory setup entry point', function () {
  this.timeout(120000);
  for (const shared of [false, true]) {
    it(`writes once on a ${shared ? 'shared' : 'clean'} host`, () => {
      mkdirSync('.temp', { recursive: true });
      const home = mkdtempSync(resolve('.temp', 'recall-'));
      try {
        const file = join(home, 'openclaw.json');
        const log = join(home, 'patches');
        const peer = { memory: { search: { enabled: false } } };
        writeFileSync(
          file,
          JSON.stringify(
            shared
              ? {
                  agents: { entries: { peer } },
                  memory: { search: { enabled: false, provider: 'local' } },
                  plugins: { entries: { 'active-memory': { enabled: false } } },
                }
              : {},
          ),
        );
        writeFileSync(
          join(home, 'openclaw'),
          `#!/bin/sh
if [ "$1 $2" = "config patch" ]; then echo "$*" >> "$HOME/patches"; fi
exec "$NODE_BIN" node_modules/openclaw/openclaw.mjs "$@" 2>> "$HOME/cli-errors"
`,
          { mode: 0o755 },
        );
        function task(mode, expected = 0) {
          const result = spawnSync(
            process.execPath,
            ['scripts/setup-shared-memory-task.js', mode],
            {
              encoding: 'utf8',
              env: {
                NODE_BIN: process.execPath,
                HOME: home,
                OPENCLAW_STATE_DIR: home,
                OPENCLAW_CONFIG_PATH: file,
                PATH: home + ':' + process.env.PATH,
              },
            },
          );
          assert.equal(
            result.status,
            expected,
            result.stderr + readFileSync(join(home, 'cli-errors'), 'utf8'),
          );
        }
        task('check', 1);
        task('apply');
        const first = readFileSync(file, 'utf8');
        const state = JSON.parse(first);
        assert.equal(state.memory.search.enabled, true);
        assert.equal(state.memory.search.rememberAcrossConversations, true);
        assert.equal(state.plugins.entries['active-memory'].enabled, true);
        assert.equal(state.plugins.entries['active-memory'].config.enabled, true);
        if (shared) {
          assert.deepEqual(state.agents.entries.peer, peer);
          assert.equal(state.memory.search.provider, 'local');
        }
        const calls = readFileSync(log, 'utf8');
        assert.equal(
          calls
            .trim()
            .split('\n')
            .filter((line) => !line.includes('--dry-run')).length,
          1,
        );
        task('check');
        task('apply');
        assert.equal(readFileSync(log, 'utf8'), calls);
        assert.equal(readFileSync(file, 'utf8'), first);
      } finally {
        rmSync(home, { recursive: true, force: true });
      }
    });
  }
});
