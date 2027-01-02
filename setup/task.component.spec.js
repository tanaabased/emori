import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';

describe('setup/task', () => {
  it('should keep every setup task entrypoint executable', () => {
    const scripts = readdirSync(new URL('../scripts/', import.meta.url)).filter((name) =>
      /^setup-.+-task\.js$/u.test(name),
    );
    assert.notEqual(scripts.length, 0);
    for (const script of scripts) {
      assert.notEqual(statSync(new URL(`../scripts/${script}`, import.meta.url)).mode & 0o111, 0);
    }
  });
});
