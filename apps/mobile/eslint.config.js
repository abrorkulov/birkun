const expoConfig = require('eslint-config-expo/flat');
const { defineConfig } = require('eslint/config');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/**', '.expo/**'] },
  // React Compiler's immutability rule treats Reanimated shared values as React state.
  // These files only mutate Reanimated values in animation/event callbacks.
  {
    files: ['src/app/(app)/letter/**', 'src/app/(app)/reply/**', 'src/app/sms.tsx', 'src/components/kit.tsx', 'src/components/ui.tsx'],
    rules: { 'react-hooks/immutability': 'off' },
  },
]);
