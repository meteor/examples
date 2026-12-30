const { defineConfig } = require('@meteorjs/rspack');
const { meteor } = require('./package.json');

/**
 * Rspack configuration for Meteor projects.
 *
 * Provides typed flags on the `Meteor` object, such as:
 * - `Meteor.isClient` / `Meteor.isServer`
 * - `Meteor.isDevelopment` / `Meteor.isProduction`
 * - …and other flags available
 *
 * Use these flags to adjust your build settings based on environment.
 */
module.exports = defineConfig((Meteor) => {
  // HCP serves chunks at their manifest URLs. Only raw native files need /app/.
  const hcp = meteor?.capacitor?.hcp;
  const rawNativeFiles = hcp === 'none' || hcp === false;
  if (!Meteor.isClient || !Meteor.isNative || !rawNativeFiles) {
    return {};
  }

  return {
    output: {
      publicPath: '/app/',
    },
  };
});
