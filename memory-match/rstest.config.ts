import path from 'node:path';
import { defineConfig } from '@meteorjs/rstest';
import { defineInlineProject } from '@rstest/core';

export default defineConfig((context) => {
  return {
    globals: true,
    clearMocks: true,
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    testTimeout: context.fullApp ? 45_000 : 10_000,
    hookTimeout: 15_000,
    maxConcurrency: 2,
    setupFiles: [
      path.join(context.appRoot, 'tests/setup/common.ts'),
      path.join(context.appRoot, 'tests/setup/dom.ts'),
    ],
    env: {
      NODE_ENV: 'development',
      SHOWCASE_CONFIG_PHASE: context.phase,
      SHOWCASE_CONFIG_APP_ROOT: context.appRoot,
    },
    browser: {
      provider: 'playwright',
      instances: [{ browserName: 'chromium' }],
      headless: process.env.SHOWCASE_HEADED !== '1',
      viewport: { width: 1280, height: 800 },
    },
    coverage: {
      provider: 'istanbul',
      allowExternal: true,
      include: [
        path.join(context.appRoot, 'imports/game/**/*.{ts,tsx}'),
        path.join(context.appRoot, 'imports/ui/**/*.{ts,tsx}'),
        path.join(context.appRoot, 'packages/memory-match-engine/**/*.{ts,tsx}'),
      ],
      exclude: [
        path.join(context.appRoot, 'imports/game/rstest-env.d.ts'),
        '**/*.d.ts',
        '**/*.{test,spec}.{ts,tsx}',
        '**/__snapshots__/**',
      ],
      reportsDirectory: path.join(context.appRoot, 'coverage'),
      reporters: ['text', 'html', 'json-summary'],
    },
    performance: { buildCache: true },
    projects: context.phase === 'native'
      ? [defineInlineProject({
          name: 'showcase-in-source',
          root: path.join(context.appRoot, 'imports/game'),
          includeSource: ['shuffle.ts'],
          testEnvironment: 'node',
        })]
      : [],
  };
});
