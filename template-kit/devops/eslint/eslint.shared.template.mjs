import importPlugin from 'eslint-plugin-import';
import security from 'eslint-plugin-security';
import noUnsanitized from 'eslint-plugin-no-unsanitized';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';

const basePortabilityRules = {
  camelcase: ['warn', { properties: 'never', ignoreDestructuring: false }],
  'id-length': [
    'warn',
    {
      min: 2,
      exceptions: ['i', 'j', 'x', 'y', 'n', '_'],
      properties: 'never',
    },
  ],
  'id-denylist': ['warn', 'msg', 'resData'],
  complexity: ['warn', 10],
  'max-depth': ['warn', 3],
  'no-nested-ternary': 'warn',
  'no-unneeded-ternary': ['warn', { defaultAssignment: false }],
  eqeqeq: ['warn', 'always'],
  'prefer-destructuring': [
    'error',
    {
      VariableDeclarator: { object: true, array: false },
      AssignmentExpression: { object: true, array: false },
    },
    {
      enforceForRenamedProperties: false,
    },
  ],
};

/** Portable security rules (HUSKY_MIGRATION.md §4.2B) + Prisma unsafe raw (§4.2C). */
export const globalSecurityRules = {
  'no-eval': 'error',
  'no-new-func': 'error',
  'no-unsanitized/method': 'error',
  'no-unsanitized/property': 'error',
  'no-restricted-imports': [
    'error',
    {
      paths: [
        {
          name: 'child_process',
          message:
            'Avoid child_process APIs in application code; prefer safer alternatives.',
        },
      ],
    },
  ],
  'no-restricted-syntax': [
    'error',
    {
      selector: "MemberExpression[property.name='queryRawUnsafe']",
      message:
        'Avoid $queryRawUnsafe — use parameterized queries or Prisma query tag.',
    },
    {
      selector: "MemberExpression[property.name='executeRawUnsafe']",
      message:
        'Avoid $executeRawUnsafe — use parameterized queries or Prisma query tag.',
    },
    {
      selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
      message:
        'Avoid dangerouslySetInnerHTML; sanitize or use safe rendering patterns.',
    },
  ],
};

/** App-layer import restrictions — platform packages may use Prisma/Convex adapters. */
export const appsOnlyImportRules = {
  'no-restricted-imports': [
    'error',
    {
      paths: [
        {
          name: '@repo/database',
          message:
            'Architectural boundary: apps must not import @repo/database directly — use headless hooks or API routes.',
        },
        {
          name: '@repo/database/script',
          message:
            'Architectural boundary: apps must not import @repo/database directly — use headless hooks or API routes.',
        },
        {
          name: '@prisma/client',
          message:
            'Apps must not import @prisma/client directly — use @repo/database or product repositories.',
        },
        {
          name: 'convex/react',
          message:
            'Apps must not import convex/react — use @repo/database/headless or product headless hooks.',
        },
      ],
      patterns: [
        {
          group: ['convex/_generated/*'],
          message:
            'Apps must not import convex/_generated — use @repo/database/headless or product headless hooks.',
        },
      ],
    },
  ],
  'import/no-restricted-paths': [
    'error',
    {
      zones: [
        {
          target: './apps',
          from: './packages/database',
          message:
            'Architectural boundary: apps must not import @repo/database directly — use headless hooks or API routes.',
        },
      ],
    },
  ],
};

/** Shared ESLint flat-config blocks for DDA template forks. */
export const sharedEslintConfig = [
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    plugins: {
      security,
      'no-unsanitized': noUnsanitized,
    },
    rules: {
      ...basePortabilityRules,
      ...globalSecurityRules,
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['apps/**/*.{ts,tsx,js,jsx}'],
    plugins: {
      import: importPlugin,
    },
    rules: appsOnlyImportRules,
  },
];
