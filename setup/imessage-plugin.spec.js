import assert from 'node:assert/strict';

import { imessagePluginInspectionHealthy, imessagePluginSource } from './imessage-plugin.js';

describe('setup/imessage-plugin', () => {
  it('should require the official IMESSAGE channel plugin', () => {
    assert.equal(imessagePluginSource, '@openclaw/imessage');
    assert.equal(
      imessagePluginInspectionHealthy({
        plugin: {
          id: 'imessage',
          enabled: true,
          status: 'loaded',
          packageName: '@openclaw/imessage',
          channelIds: ['imessage'],
        },
        install: { resolvedName: null },
      }),
      true,
    );
    assert.equal(
      imessagePluginInspectionHealthy({
        plugin: {
          id: 'imessage',
          enabled: true,
          status: 'loaded',
          packageName: '@other/imessage',
          channelIds: ['imessage'],
        },
        install: { resolvedName: '@other/imessage' },
      }),
      false,
    );
  });
});
