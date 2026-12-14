const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { getAppConfig } = require('./scripts/app-config');
const { resolveRuntime, spawnStep } = require('./scripts/run-native');

function packaged(name, description, check) {
  const app = getAppConfig(name);
  test(`${app.appName}: ${description}`, async (t) => {
    const { meteorBin, localPackageDirs } = resolveRuntime({ platform: 'electron' });
    const cwd = app.sourceDir;
    const install = await spawnStep({
      action: 'install-local-packages', meteorBin, packageDirs: localPackageDirs, cwd,
    });
    assert.equal(install.code, 0, 'Checkout package installation failed');

    // No backend: each ZIP must render from its own assets.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'meteor-example-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    execFileSync(meteorBin, [
      'build', dir, '--directory', '--platforms=electron', '--server=http://127.0.0.1:1',
    ], {
      cwd, stdio: 'inherit',
      env: { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false', DO_NOT_TRACK: '1' },
    });
    const [zip] = fs.globSync('electron/*.zip', { cwd: dir });
    assert.ok(zip, 'Missing desktop ZIP');
    execFileSync('ditto', ['-x', '-k', path.join(dir, zip), dir]);

    const { _electron } = createRequire(path.join(cwd, 'package.json'))('playwright');
    const desktop = await _electron.launch({
      cwd: dir,
      executablePath: path.join(dir, `${app.appName}.app/Contents/MacOS`, app.appName),
      args: [`--user-data-dir=${path.join(dir, 'profile')}`],
      chromiumSandbox: true,
    });
    try {
      const page = await desktop.firstWindow({ timeout: 30_000 });
      page.setDefaultTimeout(30_000);
      page.on('pageerror', error => console.error(error));
      await page.waitForFunction(() => window.Meteor?.isCapacitor && Capacitor.getPlatform() === 'electron');
      assert.equal(new URL(page.url()).protocol, 'capacitor-electron:');
      assert.equal(await page.evaluate(async () => (await Capacitor.Plugins.App.getInfo()).id), app.appId);
      await check({ page, desktop, cwd });
    } finally {
      await desktop.close();
    }
  });
}

packaged('meteor-drop', 'resizing moves navigation from the bottom tabs to the sidebar', async ({ page, desktop }) => {
  const window = await desktop.browserWindow(page);
  await window.evaluate(win => win.setContentSize(390, 700));
  await page.locator('.app-shell__tabbar').waitFor();
  await window.evaluate(win => win.setContentSize(1200, 700));
  await page.locator('.app-shell__tabbar').waitFor({ state: 'hidden' });
  const sidebar = page.getByRole('complementary', { name: 'Primary' });
  await sidebar.getByRole('button', { name: 'System' }).press('Enter');
  await page.getByRole('heading', { name: 'System information' }).waitFor();
});

packaged('stock-scanner', 'accepts keyboard input without the phone scanner', async ({ page }) => {
  const input = page.getByRole('textbox', { name: 'Manual SKU' });
  await input.pressSequentially('SKU-42');
  assert.equal(await input.inputValue(), 'SKU-42');
  assert.equal(await page.getByRole('button', { name: 'Scan barcode' }).count(), 0);
});

packaged('civic-snap', 'uses the file chooser for photo evidence', async ({ page, cwd }) => {
  await page.getByRole('button', { name: 'New report' }).click();
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Attach photo' }).click(),
  ]);
  await chooser.setFiles(path.join(cwd, 'public/images/neighborhood-field.jpg'));
  await page.getByText('Photo attached').waitFor();
});
