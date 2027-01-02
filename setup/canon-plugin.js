import { statSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';

import { run } from './command.js';
import { readConfigValue } from './config.js';
import { enablePlugin, inspectPlugin, installPlugin, pluginInspectionHealthy } from './plugin.js';

export { configPathUnset } from './config.js';

function canonPath() {
  const home = process.env.HOME;
  if (!home) throw new Error('HOME is unavailable.');
  return resolve(home, 'tanaab', 'canon');
}

function isDirectory(path) {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

function requireCanon() {
  const canon = canonPath();
  if (!isDirectory(join(canon, '.git'))) throw new Error('Canon is not ready.');
  return canon;
}

export function canonPluginInspectionHealthy(inspection, canon) {
  const dist = join(canon, 'dist');
  return (
    pluginInspectionHealthy(inspection, 'tanaab') &&
    inspection.plugin.status === 'loaded' &&
    inspection.plugin.rootDir === dist &&
    inspection.install?.source === 'path' &&
    inspection.install.sourcePath === dist &&
    Array.isArray(inspection.install.acceptedSurface?.skills) &&
    inspection.install.acceptedSurface.skills.length > 0
  );
}

const loadPaths = 'plugins.load.paths';

function canonPaths(canon, paths) {
  if (!Array.isArray(paths) || paths.some((path) => typeof path !== 'string')) {
    throw new Error('Invalid OpenClaw plugin paths.');
  }
  const dist = join(canon, 'dist');
  const home = resolve(canon, '../..');
  const retained = [];
  for (const path of paths) {
    const absolute = path.startsWith('~/') ? join(home, path.slice(2)) : path;
    const normalized = isAbsolute(absolute) ? resolve(absolute) : null;
    if (normalized === canon) continue;
    if (normalized === dist) {
      if (!retained.includes(dist)) retained.push(dist);
    } else {
      retained.push(path);
    }
  }
  return retained;
}

function registration(canon, read) {
  const paths = read(loadPaths) ?? [];
  const next = canonPaths(canon, paths);
  const linked = next.includes(join(canon, 'dist'));
  return { paths, next, linked, clean: linked && paths.every((path, i) => path === next[i]) };
}

export function checkCanonPlugin(inspection = inspectPlugin('tanaab'), canon = canonPath()) {
  return (
    pluginInspectionHealthy(inspection, 'tanaab') &&
    inspection.plugin.status === 'loaded' &&
    inspection.plugin.rootDir === join(canon, 'dist')
  );
}

export function applyCanonPlugin() {
  reconcileCanonPlugin(requireCanon(), {
    inspect: inspectPlugin,
    read: readConfigValue,
    install: installPlugin,
    enable: enablePlugin,
    run,
  });
}

export function reconcileCanonPlugin(canon, ops) {
  const dist = join(canon, 'dist');
  const inspection = ops.inspect('tanaab');
  const current = registration(canon, ops.read);
  if (!current.linked || !canonPluginInspectionHealthy(inspection, canon)) {
    ops.run('bun', ['install', '--frozen-lockfile'], { cwd: canon });
    ops.run('bun', ['run', 'build:plugin'], { cwd: canon });
    ops.install(dist, { force: true, link: true });
  } else if (current.clean) {
    return;
  }

  const { paths, next, linked, clean } = registration(canon, ops.read);
  if (!linked) throw new Error('Canon build was not linked.');
  if (!clean) {
    ops.run('openclaw', [
      'config',
      'set',
      loadPaths,
      JSON.stringify(next),
      '--strict-json',
      '--expect-current-json',
      JSON.stringify(paths),
    ]);
  }
  ops.enable('tanaab');
  if (
    !registration(canon, ops.read).clean ||
    !canonPluginInspectionHealthy(ops.inspect('tanaab'), canon)
  ) {
    throw new Error('Canon plugin registration did not converge.');
  }
}
