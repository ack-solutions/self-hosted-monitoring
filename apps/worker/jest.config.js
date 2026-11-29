import { createBackendJestConfig } from '../../jest.preset.js';

export default createBackendJestConfig(import.meta.dirname, {
  setupFiles: ['<rootDir>/test/jest.setup.js'],
  testTimeout: 30_000,
});
