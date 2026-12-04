import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    dir: import.meta.dirname,
    environment: 'node',
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
})
