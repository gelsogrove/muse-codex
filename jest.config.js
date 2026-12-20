/**
 * All Jest tests, split in three projects:
 * - backend: unit tests on Node
 * - frontend: unit tests in a simulated browser (jsdom)
 * - integration: needs a running test database
 */

const transform = {
  '^.+\\.tsx?$': ['ts-jest', { tsconfig: 'tsconfig.json' }],
};

/** @type {import('jest').Config} */
module.exports = {
  projects: [
    {
      displayName: 'backend',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/backend/**/*.test.ts'],
      testPathIgnorePatterns: ['/node_modules/', '\\.integration\\.test\\.ts$'],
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
    {
      displayName: 'integration',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/backend/**/*.integration.test.ts'],
      transform,
    },
  ],
};
