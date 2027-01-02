#!/usr/bin/env node

import { applySharedMemory, checkSharedMemory } from '../setup/shared-memory.js';
import runSetupTask from '../setup/task.js';

process.exitCode = runSetupTask(process.argv[2], {
  apply: applySharedMemory,
  check: checkSharedMemory,
});
