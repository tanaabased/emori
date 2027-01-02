#!/usr/bin/env node

import { applyWorkspaceMemory, checkWorkspaceMemory } from '../setup/workspace-memory.js';
import runSetupTask from '../setup/task.js';

process.exitCode = runSetupTask(process.argv[2], {
  apply: applyWorkspaceMemory,
  check: checkWorkspaceMemory,
});
