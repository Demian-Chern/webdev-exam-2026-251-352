import js from '@eslint/js';
import globals from 'globals';

export default [
    js.configs.recommended,
    {
        files: ['js/**/*.js'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'module',
            globals: {
                ...globals.browser,
                bootstrap: 'readonly',
                ymaps: 'readonly',
            },
        },
        rules: {
            'eqeqeq': 'error',
            'no-var': 'error',
            'prefer-const': 'error',
            'curly': 'error',
            'no-unused-vars': 'warn',
            'no-console': ['warn', { allow: ['error'] }],
        },
    },
];
