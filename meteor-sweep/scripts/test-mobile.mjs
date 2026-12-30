import { chromium, expect } from '@playwright/test';
import { execFile, spawn } from 'node:child_process';
import { cp, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';

// Use the installed package throughout: the only thing we replace is its web program.
const [platform, device, port = '3395'] = process.argv.slice(2);
if (!['Android', 'iOS'].includes(platform) || !device || !/^\d+$/.test(port)) {
  throw new Error('Usage: npm run test:mobile -- <Android|iOS> <serial|UDID> [port]');
}
const checkout = resolve(process.env.METEOR_CHECKOUT_DIR || process.env.METEOR_CHECKOUT || '../../meteor');
const meteor = join(checkout, process.platform === 'win32' ? 'meteor.bat' : 'meteor');
const baseURL = `http://127.0.0.1:${port}`;
const run = promisify(execFile);
const maestro = ['--device', device];
async function flow(name, variables = []) {
  const { stdout } = await run('maestro', [...maestro, 'test', '--no-ansi',
    '-e', `PLATFORM=${platform}`, ...variables, `e2e/native/${name}.yaml`], { timeout: 300_000 });
  console.log(stdout);
}

async function waitForProgram(previous) {
  let version;
  await expect.poll(async () => {
    if (launchError) throw launchError;
    if (server.exitCode !== null || server.signalCode) throw new Error('Meteor stopped before serving the native program.');
    const response = await fetch(`${baseURL}/__tauri/manifest.json`).catch(() => null);
    if (!response?.ok) return false;
    version = (await response.json()).version;
    return Boolean(version && version !== previous);
  }, { timeout: 240_000, message: 'Waiting for the Meteor native web program' }).toBe(true);
  return version;
}

// Keep the app ID, but isolate the database and v1 → v2 edit from the developer's checkout.
const app = await mkdtemp(join(tmpdir(), 'sweep-mobile-'));
let server, exited, launchError, browser;
try {
  for (const entry of ['.meteor/.id', '.meteor/packages', '.meteor/platforms', '.meteor/release',
    '.meteorignore', 'client', 'imports', 'public', 'server', 'package.json', 'rspack.config.js']) {
    await cp(entry, join(app, entry), { recursive: true });
  }
  // Share the installed packages, but keep Rspack's node_modules/.cache local
  // to this build. Parallel device runs must not write the same cache packs.
  const modules = join(app, 'node_modules');
  await mkdir(modules);
  for (const entry of await readdir('node_modules', { withFileTypes: true })) {
    if (entry.name !== '.cache' && entry.isDirectory()) {
      await symlink(resolve('node_modules', entry.name), join(modules, entry.name), 'junction');
    }
  }
  const env = { ...process.env };
  delete env.METEOR_LOCAL_DIR;
  delete env.MONGO_URL;
  delete env.MONGO_OPLOG_URL;
  server = spawn(meteor, ['run', '--production', '--exclude-archs', 'web.browser.legacy', '--port', port],
    { cwd: app, env, stdio: 'inherit', shell: process.platform === 'win32' });
  server.once('error', error => { launchError = error; });
  // Unlike 'exit', 'close' also fires if spawning the checkout failed.
  exited = new Promise(resolve => server.once('close', resolve));
  const initial = await waitForProgram();

  await flow('online');
  const { stdout } = await run('maestro', [...maestro, 'hierarchy'], { timeout: 150_000, maxBuffer: 8_000_000 });
  const room = stdout.match(/Share code ([A-Z2-9]{6})/)?.[1];
  if (!room) throw new Error('The native app did not expose a room code.');

  browser = await chromium.launch();
  const peer = await browser.newPage();
  await peer.goto(baseURL);
  await peer.getByText('Online').waitFor();
  await peer.getByText('Co-op').click();
  await peer.getByLabel('Room code').fill(room);
  await peer.getByText('Join room').click();
  await expect(peer.locator('.room-info')).toContainText(room);
  await expect(peer.locator('.scan')).toHaveText(/0/);
  await peer.locator('[data-cell=hidden]').first().click({ button: 'right' });
  await peer.locator('[data-cell=flag]').waitFor();

  const runtime = join(app, 'imports/ui/runtime.js');
  const v1 = await readFile(runtime, 'utf8');
  expect(v1).toContain("clientVersion = 'v1'");
  await writeFile(runtime, v1.replace("clientVersion = 'v1'", "clientVersion = 'v2'"));
  const updated = await waitForProgram(initial);
  console.log(`Room ${room}: ${initial} → ${updated}`);
  await flow('updated', ['-e', `ROOM=${room}`]);
  server.kill('SIGINT');
  await exited;
  await flow('offline');
} finally {
  if (server && !server.killed) server.kill('SIGINT');
  try {
    await browser?.close();
  } finally {
    await exited;
    await rm(app, { recursive: true, force: true });
  }
}
