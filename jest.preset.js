import path from 'node:path';

const workspaceRoot = import.meta.dirname;

export function createBackendJestConfig(rootDir, overrides = {}) {
  return {
    rootDir,
    testEnvironment: 'node',
    extensionsToTreatAsEsm: ['.ts'],
    testMatch: ['<rootDir>/src/**/*.spec.ts', '<rootDir>/test/**/*.spec.ts'],
    moduleNameMapper: {
      '^@shm/shared$': path.join(workspaceRoot, 'libs/shared/src/index.ts'),
      '^@shm/database$': path.join(workspaceRoot, 'libs/backend/database/src/index.ts'),
      '^@shm/monitoring$': path.join(workspaceRoot, 'libs/backend/monitoring/src/index.ts'),
      '^(\\.{1,2}/.*)\\.js$': '$1',
    },
    transform: {
      '^.+\\.ts$': [
        'ts-jest',
        { useESM: true, tsconfig: path.join(rootDir, 'tsconfig.spec.json') },
      ],
    },
    ...overrides,
  };
}
