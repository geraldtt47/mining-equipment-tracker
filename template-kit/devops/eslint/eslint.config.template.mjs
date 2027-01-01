import { sharedEslintConfig } from './eslint.shared.mjs';

const eslintConfig = [
  {
    ignores: [
      'node_modules/**',
      '**/.next/**',
      '**/out/**',
      '**/build/**',
      '**/dist/**',
      '**/*.d.ts',
    ],
  },
  ...sharedEslintConfig,
];

export default eslintConfig;
