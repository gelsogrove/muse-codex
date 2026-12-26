/**
 * All Jest tests, split in two projects:
 * - backend: unit tests on Node
 * - frontend: unit tests in a simulated browser (jsdom)
 */

const transform = {
  '^.+\\.tsx?$': ['ts-jest', { tsconfig: 'tsconfig.json' }],
};

/** @type {import('jest').Config} */
module.exports = {
  // Coverage (npm run test:coverage): the Definition of done asks for 80% on both sides.
  // Entry points and re-export files have no logic to test.
  collectCoverageFrom: [
    'backend/src/**/*.ts',
    'frontend/src/**/*.{ts,tsx}',
    '!**/*.test.{ts,tsx}',
    '!**/*TestReader.ts',
    '!backend/src/server.ts',
    '!backend/src/adapters/inbound/cli/{createAdmin,seedGuides}.ts',
    '!frontend/src/main.tsx',
    '!**/index.ts',
  ],
  coverageThreshold: {
    './backend/src/': { lines: 80 },
    './frontend/src/': { lines: 80 },
  },
  projects: [
    {
      displayName: 'backend',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/backend/**/*.test.ts'],
      transform,
    },
    {
      displayName: 'frontend',
      testEnvironment: 'jsdom',
      testMatch: ['<rootDir>/frontend/**/*.test.{ts,tsx}'],
      // Adds DOM matchers such as toBeInTheDocument().
      setupFilesAfterEnv: ['@testing-library/jest-dom'],
      moduleNameMapper: { '\\.(css|scss)$': 'identity-obj-proxy' },
      transform,
    },
  ],
};
