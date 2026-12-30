const { defineConfig } = require('@meteorjs/rspack');
const { meteor } = require('./package.json');

module.exports = defineConfig((Meteor) => {
  if (!Meteor.isClient) {
    return {};
  }

  // HCP serves chunks at their manifest URLs. Only raw native files need /app/.
  const hcp = meteor?.capacitor?.hcp;
  const rawNativeFiles = hcp === 'none' || hcp === false;
  return {
    module: {
      rules: [
        {
          test: /\.css$/,
          type: 'css/auto',
          use: ['postcss-loader'],
        },
      ],
    },
    ...(Meteor.isNative && rawNativeFiles ? {
      output: {
        publicPath: '/app/',
      },
    } : {}),
  };
});
