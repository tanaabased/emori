#!/usr/bin/env node

import { applyCanonCheckout, checkCanonCheckout } from '../setup/canon-checkout.js';
import runSetupTask from '../setup/task.js';

process.exitCode = runSetupTask(process.argv[2], {
  apply: applyCanonCheckout,
  check: checkCanonCheckout,
});
