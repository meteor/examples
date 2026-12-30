const { defineConfig } = require('@meteorjs/tauri');

module.exports = defineConfig(({ defaults, platform }) => ({
  productName: 'Meteor Sweep',
  identifier: 'com.meteor.examples.sweep',
  ...(['tauri-ios', 'tauri-android'].includes(platform) && {
    // Tauri generates the Xcode/Gradle project after the launcher makes icons.
    // Install our artwork once the native asset directories exist.
    build: {
      beforeDevCommand: { script: `node scripts/icons.mjs ${platform}`, wait: true },
      beforeBuildCommand: `node scripts/icons.mjs ${platform}`,
    },
  }),
  bundle: {
    icon: ['32x32.png', '128x128.png', 'icon.icns', 'icon.ico']
      .map(file => `../.meteor/local/sweep-icons/${file}`),
  },
  app: {
    windows: defaults.app.windows.map(window => ({
      ...window,
      title: 'Meteor Sweep',
      width: 1180,
      height: 860,
      minWidth: 480,
      minHeight: 590,
    })),
    security: {
      // Keep Meteor's app-specific loopback origin and update permissions.
      capabilities: defaults.app.security.capabilities.map(capability => ({
        ...capability,
        permissions: [
          ...capability.permissions,
          'core:app:allow-version',
          ...(['tauri-ios', 'tauri-android'].includes(platform) ? [] : [
            'core:window:allow-is-fullscreen',
            'core:window:allow-set-fullscreen',
            'core:window:allow-set-title',
          ]),
        ],
      })),
    },
  },
}));
