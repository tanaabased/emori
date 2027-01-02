#!/usr/bin/env node

import { applyBrewDependencies, checkBrewDependencies } from '../setup/brew-dependencies.js';
import runSetupTask from '../setup/task.js';

process.exitCode = runSetupTask(process.argv[2], {
  apply: applyBrewDependencies,
  check: checkBrewDependencies,
});
