#!/usr/bin/env node

import { applyOpenClawConfig, checkOpenClawConfig } from '../setup/openclaw-config.js';
import runSetupTask from '../setup/task.js';

process.exitCode = runSetupTask(process.argv[2], {
  apply: applyOpenClawConfig,
  check: checkOpenClawConfig,
});
