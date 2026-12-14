import { fileURLToPath } from 'node:url'
import { mergeConfig, defineConfig, configDefaults } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default defineConfig(async () => {
  const resolvedViteConfig =
    typeof viteConfig === 'function'
      ? await (viteConfig as (env: { command: string; mode: string }) => Promise<unknown>)(
          { command: 'serve', mode: 'test' },
        )
      : viteConfig

  return mergeConfig(
    resolvedViteConfig as Record<string, unknown>,
    defineConfig({
      test: {
        environment: 'jsdom',
        exclude: [...configDefaults.exclude, 'e2e/**'],
        root: fileURLToPath(new URL('./', import.meta.url)),
        coverage: {
          provider: 'v8',
          reporter: ['text', 'html', 'lcov'],
          reportsDirectory: './coverage',
          include: ['src/**/*.{ts,vue}'],
          exclude: [
            '**/*.spec.ts',
            '**/*.d.ts',
            'src/main.ts',
            'src/**/*.config.ts',
          ],
          thresholds: {
            statements: 80,
            branches: 80,
            functions: 80,
            lines: 80,
          },
        },
      },
    }),
  )
})
