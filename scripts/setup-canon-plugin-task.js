#!/usr/bin/env node

import { applyCanonPlugin, checkCanonPlugin } from '../setup/canon-plugin.js';
import runSetupTask from '../setup/task.js';

process.exitCode = runSetupTask(process.argv[2], {
  apply: applyCanonPlugin,
  check: checkCanonPlugin,
});
