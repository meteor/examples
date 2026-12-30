/** @type {import('electron-builder').Configuration} */
module.exports = {
  appId: 'com.meteor.examples.meteordrop',
  productName: 'Meteor Drop',
  icon: 'assets/icon.png',
  directories: {
    output: 'dist',
    buildResources: 'assets',
  },
  files: [
    'build/**/*',
    'app/**/*',
    'generated/**/*',
    'package.json',
    // Platform runtime + plugins, prepared by `capacitor-electron vendor`.
    { from: 'vendor/node_modules', to: 'node_modules' },
  ],
};
