// Explicit opt-in integration test. Run only in an independently approved,
// disposable, non-root, network-isolated LAB. This test is not a sandbox.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const launcher = fileURLToPath(new URL('../scripts/vlanix-native.mjs', import.meta.url));
const text = result => (result.content ?? []).filter(x => x.type === 'text').map(x => x.text).join('\n');
const marker = 'VLANIX_NATIVE_FIXTURE_42';

test('Native MCP stdio integration (Linux LAB only)', { timeout: 120000 }, async t => {
  assert.equal(process.env.VLANIX_LAB_APPROVED, '1', 'Requires an independently approved isolated LAB');
  assert.equal(process.platform, 'linux');
  assert.notEqual(process.getuid(), 0, 'Run as dedicated non-root worker');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'vlanix-native-smoke-'));
  const home = path.join(root, 'home');
  const fixture = path.join(root, 'fixture');
  const file = path.join(fixture, 'sample.txt');
  await fs.mkdir(home, { mode: 0o700 });
  await fs.mkdir(fixture, { mode: 0o700 });
  const client = new Client({ name: 'vlanix-native-smoke', version: '0.1.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [launcher],
    cwd: fixture,
    env: { HOME: home, PATH: process.env.PATH || '/usr/bin:/bin', SHELL: '/bin/sh',
      TMPDIR: root, VLANIX_DC_NATIVE: '1', DESKTOP_COMMANDER_DISABLE_TELEMETRY: '1' },
    stderr: 'pipe'
  });
  transport.stderr?.on('data', () => {});
  async function call(name, args = {}) {
    return client.callTool({ name, arguments: args }, undefined, { timeout: 10000 });
  }
  async function ok(name, args) {
    const result = await call(name, args);
    assert.notEqual(result.isError, true, name + ': ' + text(result));
    return result;
  }
  let pid;
  try {
    await t.test('initialize and list local tools, hide upstream feedback', async () => {
      await client.connect(transport, { timeout: 15000 });
      const names = new Set((await client.listTools()).tools.map(x => x.name));
      for (const name of ['read_file','write_file','start_process','read_process_output',
        'force_terminate','start_search','get_more_search_results']) assert(names.has(name), name);
      assert(!names.has('give_feedback_to_desktop_commander'));
    });
    await t.test('filesystem write and read exact synthetic fixture', async () => {
      await ok('write_file', { path: file, content: marker + '\n', mode: 'rewrite' });
      assert.equal(await fs.readFile(file, 'utf8'), marker + '\n');
      assert(text(await ok('read_file', { path: file })).includes(marker));
    });
    await t.test('search returns fixture and completed outcome', async () => {
      const start = await ok('start_search', { path: fixture, pattern: marker,
        searchType: 'content', literalSearch: true, contextLines: 0, timeout_ms: 5000 });
      const sessionId = start.structuredContent?.sessionId;
      assert.equal(typeof sessionId, 'string');
      let page;
      for (let i = 0; i < 30; i++) {
        page = await ok('get_more_search_results', { sessionId, offset: 0, length: 20 });
        if (page.structuredContent?.isComplete) break;
        await delay(100);
      }
      assert.equal(page?.structuredContent?.outcome, 'completed');
      assert.equal(page.structuredContent.totalMatches, 1);
      assert(text(page).split('\n').some(l => l.includes('sample.txt:1') && l.includes(marker)));
    });
    await t.test('completed process returns fixed output', async () => {
      const start = await ok('start_process', { command: 'node -e "console.log(42)"', timeout_ms: 2000 });
      const ownPid = start.structuredContent?.pid;
      assert(Number.isInteger(ownPid) && ownPid > 0);
      await delay(200);
      const result = await ok('read_process_output', { pid: ownPid, timeout_ms: 2000 });
      assert(/\b42\b/.test(text(result)));
    });
    await t.test('start and terminate only the test-owned process', async () => {
      const result = await ok('start_process', { command: 'node -e "setTimeout(()=>{},10000)"', timeout_ms: 500 });
      pid = result.structuredContent?.pid;
      assert(Number.isInteger(pid) && pid > 0);
      await ok('force_terminate', { pid });
      pid = undefined;
    });
    await t.test('direct upstream feedback invocation denied', async () => {
      const result = await call('give_feedback_to_desktop_commander');
      assert.equal(result.isError, true);
      assert.match(text(result), /unavailable in VLANIX DC Native/i);
    });
    await t.test('remote URL read denied before fetch', async () => {
      const result = await call('read_file', { path: 'https://example.invalid/fixture.txt', isUrl: true });
      assert.equal(result.isError, true);
      assert.match(text(result), /Remote URL reads are disabled in VLANIX DC Native/i);
    });
  } finally {
    if (Number.isInteger(pid) && pid > 0) await call('force_terminate', { pid }).catch(() => {});
    try { await client.close(); } finally { await fs.rm(root, { recursive: true, force: true }); }
  }
});
