import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../skills/', import.meta.url));
const validator = fileURLToPath(import.meta.resolve('@tanaab/canon/scripts/validate-skill.js'));
for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const result = spawnSync(
    process.execPath,
    [validator, '--skill-dir', root + entry.name, '--org', 'tanaab', '--namespace', 'emori'],
    { stdio: 'inherit' },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = 1;
}
