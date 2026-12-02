import { describe, expect, it } from 'vitest';

import { levelFromText } from './text-level';

// Real build and runtime lines: words in file names and paths must not
// raise a line, while the errors these tools print still must.
describe('levelFromText', () => {
  it.each([
    // Vite
    ['dist/assets/Error-CdK3x9.js 1.2 kB', 'info'],
    [
      'public/build/assets/Error-CNqFv-Dn.js               0.51 kB │ gzip:   0.30 kB',
      'info',
    ],
    ['dist/assets/error.js                 0.30 kB', 'info'],
    ['dist/assets/ErrorBoundary-B1x2.js    2.10 kB', 'info'],
    ['dist/assets/failed-state-Ab12.js     0.40 kB', 'info'],
    ['dist/assets/warning-icon-Ab12.svg    1.01 kB', 'info'],
    ['✓ built in 790ms', 'info'],
    ['error during build:', 'error'],
    ['[vite:css] [postcss] Error: Unknown word', 'error'],
    [
      '[vite]: Rollup failed to resolve import "x" from "src/main.ts".',
      'error',
    ],
    // npm
    ['npm ERR! code ELIFECYCLE', 'error'],
    ['npm error code 1', 'error'],
    [
      'npm warn deprecated inflight@1.0.6: This module is not supported',
      'warn',
    ],
    ['added 188 packages in 10s', 'info'],
    // Node at run time
    ["TypeError: Cannot read properties of undefined (reading 'map')", 'error'],
    ["Error: Cannot find module 'express'", 'error'],
    // cargo
    ['error[E0308]: mismatched types', 'error'],
    [
      'error: could not compile `app` (bin "app") due to 2 previous errors',
      'error',
    ],
    ['   Compiling error-chain v0.12.4', 'info'],
    ['   Compiling thiserror v1.0.69', 'info'],
    ['warning: unused variable: `x`', 'warn'],
    // go
    ['go: downloading github.com/pkg/errors v0.9.1', 'info'],
    ['go: downloading github.com/go-errors/errors v1.4.2', 'info'],
    ['go build: error obtaining VCS status: exit status 128', 'error'],
    ['--- FAIL: TestHandler (0.00s) failed', 'error'],
    [
      'panic: runtime error: invalid memory address or nil pointer dereference',
      'fatal',
    ],
    // composer and Laravel
    [
      '  - Installing symfony/error-handler (v7.1.6): Extracting archive',
      'info',
    ],
    ['  [ErrorException]', 'error'],
    [
      'Script @php artisan package:discover --ansi handling the post-autoload-dump event returned with error code 1',
      'error',
    ],
    [
      'PHP Fatal error:  Allowed memory size of 1610612736 bytes exhausted',
      'fatal',
    ],
    [
      '[2026-12-02 10:00:00] production.ERROR: SQLSTATE[HY000] [2002] Connection refused',
      'error',
    ],
    // plain sentences
    ['Build failed with an error.', 'error'],
    ['Service started', 'notice'],
  ])('%s reads as %s', (line, want) => {
    expect(levelFromText(line)).toBe(want);
  });
});
