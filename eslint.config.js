import js from '@eslint/js';
import { defineConfig } from 'eslint/config';

const browserGlobals = {
  window: 'readonly',
  document: 'readonly',
  navigator: 'readonly',
  localStorage: 'readonly',
  sessionStorage: 'readonly',
  crypto: 'readonly',
  fetch: 'readonly',
  console: 'readonly',
  setTimeout: 'readonly',
  clearTimeout: 'readonly',
  setInterval: 'readonly',
  clearInterval: 'readonly',
  requestAnimationFrame: 'readonly',
  cancelAnimationFrame: 'readonly',
  matchMedia: 'readonly',
  location: 'readonly',
  history: 'readonly',
  URL: 'readonly',
  URLSearchParams: 'readonly',
  Notification: 'readonly',
  L: 'readonly',
  google: 'readonly',
  Event: 'readonly',
  innerWidth: 'readonly',
  innerHeight: 'readonly',
  addEventListener: 'readonly',
  IntersectionObserver: 'readonly',
  atob: 'readonly',
  NodeFilter: 'readonly',
  devicePixelRatio: 'readonly',
  Image: 'readonly',
  Blob: 'readonly'
};

export default defineConfig([
  { ignores: ['node_modules/**', 'media/**', 'test-results/**'] },
  js.configs.recommended,
  {
    files: ['js/**/*.js', 'sw.js', 'scripts/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: browserGlobals
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-console': 'off'
    }
  },
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { process: 'readonly' }
    }
  },
  {
    files: ['api/**/*.js', 'lib/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        process: 'readonly',
        URL: 'readonly',
        URLSearchParams: 'readonly',
        fetch: 'readonly',
        Response: 'readonly',
        Buffer: 'readonly'
      }
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
      'no-empty': ['error', { allowEmptyCatch: true }]
    }
  },
  {
    files: ['sw.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { self: 'readonly', caches: 'readonly' }
    }
  },
  {
    files: ['tests/**/*.js', 'playwright.config.js', 'eslint.config.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      // document/innerWidth appear inside page.evaluate() callbacks (browser context)
      globals: {
        process: 'readonly',
        __dirname: 'readonly',
        URL: 'readonly',
        document: 'readonly',
        innerWidth: 'readonly',
        localStorage: 'readonly',
        Buffer: 'readonly'
      }
    },
    rules: { 'no-unused-vars': 'warn' }
  }
]);
