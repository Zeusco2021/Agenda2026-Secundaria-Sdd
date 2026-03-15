module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests', '<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts'
  ],
  coverageThreshold: {
    global: {
      branches: 75,
      functions: 90,
      lines: 80,
      statements: 80
    }
  },
  coverageDirectory: 'coverage',
  verbose: true,
  // Extended timeout for property-based tests
  // Property tests run 100+ iterations and may interact with database
  testTimeout: 60000, // 60 seconds
  // Setup file for test environment configuration
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  // Global configuration for fast-check
  // This ensures all property tests run with minimum 100 iterations
  globals: {
    'ts-jest': {
      tsconfig: {
        esModuleInterop: true,
        allowSyntheticDefaultImports: true
      }
    }
  }
};
