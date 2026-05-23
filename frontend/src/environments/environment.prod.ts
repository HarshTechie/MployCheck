/**
 * Production environment.
 *
 * REPLACE `apiBaseUrl` with the public URL of your deployed backend before
 * building for production (e.g. on Render: https://verifyflow-api.onrender.com/api/v1).
 *
 * This file overrides environment.ts at build time via the
 * `fileReplacements` block in angular.json under the `production` config.
 */
export const environment = {
  production: true,
  apiBaseUrl: 'https://YOUR-BACKEND-HOST.onrender.com/api/v1',
  tokenStorageKey: 'vf.access_token',
  rememberFlagKey: 'vf.remember',
} as const;
