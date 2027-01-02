import { run } from './command.js';
import { readConfigValue } from './config.js';
import { configPatchSatisfied } from './openclaw-config.js';

export function sharedMemoryPatch({ plugins = {}, memory = {} }) {
  const id = 'active-memory';
  if (plugins.enabled === false || plugins.deny?.includes(id)) {
    throw new Error(
      'Host plugin policy blocks Active Memory. Check plugins.enabled and plugins.deny.',
    );
  }
  const patch = {
    memory: { search: { enabled: true, rememberAcrossConversations: true } },
    plugins: { entries: { [id]: { enabled: true, config: { enabled: true } } } },
  };
  if (plugins.allow?.length && !plugins.allow.includes(id))
    patch.plugins.allow = [...plugins.allow, id];
  return configPatchSatisfied({ memory, plugins }, patch) ? null : patch;
}

function inspect() {
  return sharedMemoryPatch({
    plugins: readConfigValue('plugins'),
    memory: readConfigValue('memory'),
  });
}

export function checkSharedMemory() {
  return inspect() === null;
}

export function applySharedMemory() {
  const patch = inspect();
  if (!patch) return;
  const input = JSON.stringify(patch);
  run('openclaw', ['config', 'patch', '--stdin', '--dry-run', '--json'], { input });
  run('openclaw', ['config', 'patch', '--stdin'], { input });
  if (!checkSharedMemory()) throw new Error('Shared memory settings did not converge.');
}
