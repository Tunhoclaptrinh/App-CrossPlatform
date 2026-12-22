module.exports = {
  root: true,
  extends: '@react-native',
  parserOptions: {
    requireConfigFile: false,
  },
  env: {
    jest: true,
  },
  overrides: [
    {
      // Node scripts run outside the app bundle (e.g. the router prompt check).
      files: ['scripts/*.mjs'],
      parserOptions: { ecmaVersion: 'latest' },
      env: { node: true },
    },
  ],
};