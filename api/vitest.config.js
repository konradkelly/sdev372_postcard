import {
  defineConfig, coverageConfigDefaults
} from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      exclude: [
        ...coverageConfigDefaults.exclude,
        'src/server.js'
      ],
      thresholds: { lines: 100 }
    }
  }
});