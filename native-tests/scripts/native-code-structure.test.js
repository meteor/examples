const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { runInNewContext } = require('node:vm');

const ROOT = path.resolve(__dirname, '..', '..');

function read(relativePath) {
  return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

test('Stock Scanner installs one MUI theme at its client boundary', () => {
  const client = read('stock-scanner/client/main.jsx');
  const app = read('stock-scanner/imports/ui/App.jsx');
  const providers = `${client}\n${app}`.match(/<ThemeProvider/g) || [];

  assert.equal(providers.length, 1);
  assert.doesNotMatch(app, /createTheme|<CssBaseline/);
});

test('Civic Snap keeps form state and touch events inside React', () => {
  const app = read('city-issue-reporter/imports/ui/App.jsx');
  const form = read('city-issue-reporter/imports/ui/pages/NewReportPage.jsx');
  const touchButton = read('city-issue-reporter/imports/ui/components/TouchButton.jsx');

  assert.doesNotMatch(app, /document\.getElementById/);
  assert.doesNotMatch(form, /defaultValue|document\.getElementById/);
  assert.doesNotMatch(touchButton, /addEventListener|touchend|preventDefault/);
  assert.match(touchButton, /onClick=\{onPress\}/);
});

test('Meteor Drop delegates native diagnostics and removes stale entry modules', () => {
  const app = read('meteor-drop/imports/ui/App.jsx');

  assert.match(app, /useNativeDiagnostics/);
  assert.doesNotMatch(app, /getApplicationInfo|listenNetworkStatus|listenForHcpUpdates/);
  assert.equal(fs.existsSync(path.join(ROOT, 'meteor-drop/client/main.js')), false);
  assert.equal(fs.existsSync(path.join(ROOT, 'city-issue-reporter/imports/ui/routes.js')), false);
});

test('Meteor Drop delegates game access and duplicate-index interpretation', () => {
  const methods = read('meteor-drop/imports/api/games/methods.js');

  assert.match(methods, /from '.\/server\/gameAccess'/);
  assert.doesNotMatch(methods, /function findOwnedGameOrThrow|function isDuplicateKeyError/);
});

test('native examples install HCP consent gates before mounting React', () => {
  for (const app of ['stock-scanner', 'city-issue-reporter', 'meteor-drop']) {
    const client = read(`${app}/client/main.jsx`);
    const gate = read(`${app}/imports/ui/native/hcpReloadGate.client.js`);

    assert.match(client, /import '\.\.\/imports\/ui\/native\/hcpReloadGate\.client'/);
    assert.match(gate, /import \{ Reload \} from 'meteor\/reload'/);
    assert.match(gate, /if \(Meteor\.isCapacitor\)/);
    assert.match(gate, /hcpReloadConsent\.install\(Reload\)/);
    assert.match(gate, /listenForHcpUpdates\(\(\) => \{\}\)/);
  }
});

test('native Rspack chunks use manifest URLs unless HCP is disabled', () => {
  for (const app of ['stock-scanner', 'city-issue-reporter', 'meteor-drop']) {
    const config = read(`${app}/rspack.config.js`);
    for (const [hcp, nativePath] of [
      [undefined, undefined], ['webapp', undefined], [true, undefined],
      ['none', '/app/'], [false, '/app/'],
    ]) {
      // These launcher tests also run before the individual apps install Rspack.
      const dependencies = {
        '@meteorjs/rspack': { defineConfig: factory => factory },
        './package.json': { meteor: { capacitor: { hcp } } },
      };
      const module = { exports: {} };
      runInNewContext(config, { module, require: name => dependencies[name] });
      const configure = module.exports;
      const context = `${app} with hcp=${hcp}`;
      assert.equal(configure({ isClient: true, isNative: true }).output?.publicPath, nativePath, context);
      assert.equal(configure({ isClient: true, isNative: false }).output?.publicPath, undefined, context);
      assert.equal(configure({ isClient: false, isNative: true }).output?.publicPath, undefined, context);
    }
  }
});
