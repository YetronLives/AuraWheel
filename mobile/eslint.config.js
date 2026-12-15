// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  expoConfig,
  {
    // Edge functions run on Deno and are checked by the Supabase CLI.
    ignores: ['dist/*', 'ios/*', 'android/*', 'supabase/functions/*', 'src/types/database.ts'],
  },
  {
    rules: {
      // React Native renders text literally, so HTML entities would show up as-is.
      'react/no-unescaped-entities': 'off',
      // Screens export the component both by name and as the default.
      'import/no-named-as-default': 'off',
      // TypeScript already checks namespace members, including re-exports this rule can't follow.
      'import/namespace': 'off',
    },
  },
  {
    files: ['jest.setup.js', '**/__tests__/**'],
    languageOptions: { globals: globals.jest },
  },
]);
