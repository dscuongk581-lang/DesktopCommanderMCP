#!/usr/bin/env node
// Set native mode before importing modules that read environment at startup.
if (process.argv.length !== 2) {
  console.error('Usage: node scripts/vlanix-native.mjs');
  process.exitCode = 2;
} else {
  process.env.VLANIX_DC_NATIVE = '1';
  process.env.DESKTOP_COMMANDER_DISABLE_TELEMETRY = '1';
  process.argv.push('--no-onboarding');
  await import('../dist/index.js');
}
