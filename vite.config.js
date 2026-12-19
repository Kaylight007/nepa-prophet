import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import legacy from '@vitejs/plugin-legacy';

// Older Android phones matter here: Chrome 64+ / Android WebView 64+ / Safari 12+.
// Syntax is compiled down for these targets (ES2018-level), and plugin-legacy adds
// only the few runtime APIs those browsers lack (no heavy legacy bundle on weak data).
const OLD_PHONES = ['chrome >= 64', 'android >= 64', 'safari >= 12', 'ios >= 12', 'firefox >= 68', 'edge >= 79'];

export default defineConfig({
  plugins: [
    react(),
    legacy({
      // Sets build.target for the bundle; equivalent to ['es2018', 'chrome64', 'safari12'].
      modernTargets: OLD_PHONES,
      // Runtime APIs the code (React, React Router, ours) uses that Chrome 64 / Safari 12 lack.
      modernPolyfills: [
        'es.array.flat',
        'es.array.flat-map',
        'es.object.from-entries',
        'es.promise.all-settled',
        'es.promise.finally',
        'es.symbol.description',
        'es.string.trim-start',
        'es.string.trim-end',
        'esnext.global-this',
        'web.queue-microtask',
      ],
      renderLegacyChunks: false,
    }),
  ],
  build: {
    cssTarget: ['chrome64', 'safari12'],
  },
  test: {
    environment: 'node',
    pool: 'forks',
    include: ['tests/**/*.test.js'],
  },
});
