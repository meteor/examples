// Only loaded by `npm run test:desktop` via --extra-packages.
Package.describe({ name: 'sweep-smoke', version: '0.0.1', debugOnly: true });

Package.onUse(api => {
  api.use(['ecmascript', 'meteor', 'ddp', 'tauri']);
  api.use('check', 'server');
  api.mainModule('client.js', 'web.cordova');
  api.mainModule('server.js', 'server');
});
