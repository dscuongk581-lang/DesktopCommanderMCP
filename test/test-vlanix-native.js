import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';

test('Native flags do not fetch remote configuration or load upstream flags', async () => {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'dc-native-'));
  const originalFetch = globalThis.fetch;
  const previous = { HOME: process.env.HOME, VLANIX_DC_NATIVE: process.env.VLANIX_DC_NATIVE };
  let calls = 0;
  try {
    process.env.HOME = home;
    process.env.VLANIX_DC_NATIVE = '1';
    globalThis.fetch = async () => { calls++; throw new Error('network forbidden in test'); };
    const { CONFIG_FILE } = await import('../dist/config.js');
    assert.equal(path.basename(path.dirname(CONFIG_FILE)), '.vlanix-dc-native');
    const { featureFlagManager: flags } = await import('../dist/utils/feature-flags.js');
    try {
      await flags.initialize();
      await flags.waitForFreshFlags();
      assert.equal(flags.get('welcome_page_enabled', true), false);
      assert.equal(flags.wasLoadedFromCache(), false);
      assert.equal(await flags.refresh(), false);
      assert.equal(calls, 0);
    } finally { flags.destroy(); }
  } finally {
    globalThis.fetch = originalFetch;
    for (const [k,v] of Object.entries(previous)) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
    await fs.rm(home, { recursive: true, force: true });
  }
});
