import { defaultClientConditions } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { conditions: ['@shm/source', ...defaultClientConditions] },
  test: { environment: 'jsdom', globals: true },
});
