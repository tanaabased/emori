import assert from 'node:assert/strict';

import { pluginInspectionHealthy } from './plugin.js';

describe('setup/plugin', () => {
  it('should accept only the enabled healthy requested plugin', () => {
    assert.equal(
      pluginInspectionHealthy(
        { plugin: { id: 'tanaab', enabled: true, status: 'loaded' } },
        'tanaab',
      ),
      true,
    );
    assert.equal(
      pluginInspectionHealthy(
        { plugin: { id: 'tanaab', enabled: false, status: 'disabled' } },
        'tanaab',
      ),
      false,
    );
    assert.equal(
      pluginInspectionHealthy(
        { plugin: { id: 'other', enabled: true, status: 'loaded' } },
        'tanaab',
      ),
      false,
    );
  });
});
