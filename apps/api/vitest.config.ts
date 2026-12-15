import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: {
    tsconfigPaths: true,
    alias: [
      // `#prisma` in package.json points to the built output (dist/…).
      // Under Vitest/tsx we must resolve to the generated *source* instead,
      // otherwise specs fail with "Cannot find module '#prisma'".
      {
        find: /^#prisma$/,
        replacement: fileURLToPath(new URL('./src/generated/prisma/client.ts', import.meta.url)),
      },
      {
        find: /^#prisma\/(.*)$/,
        replacement: fileURLToPath(new URL('./src/generated/prisma/$1', import.meta.url)),
      },
    ],
  },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    setupFiles: ['./test-setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'text-summary'],
      all: true,
      include: ['src/**/*.ts'],
      exclude: [
        'src/generated/**',
        'src/main.ts',
        '**/*.spec.ts',
        '**/*.e2e-spec.ts',
        'test/**',
        'test-setup.ts',
      ],
    },
  },
});
