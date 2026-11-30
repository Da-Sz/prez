// @ts-check
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const prettier = require('eslint-config-prettier');

module.exports = tseslint.config(
  {
    ignores: ['dist/**', '.angular/**', 'coverage/**', 'node_modules/**'],
  },
  {
    files: ['**/*.ts'],
    extends: [...tseslint.configs.recommended, ...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@angular-eslint/component-max-inline-declarations': ['error', { template: 0 }],
      // Also reject identifier-valued `template` properties, which the line-count rule misses.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.name="Component"] Property[key.name="template"]',
          message: 'Use templateUrl with a dedicated .html file; inline templates are not allowed.',
        },
      ],
    },
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
  },
  prettier,
);
