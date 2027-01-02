#!/usr/bin/env node

import { applyImessagePlugin, checkImessagePlugin } from '../setup/imessage-plugin.js';
import runSetupTask from '../setup/task.js';

process.exitCode = runSetupTask(process.argv[2], {
  apply: applyImessagePlugin,
  check: checkImessagePlugin,
});
