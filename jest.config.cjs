/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: '<rootDir>/test/browser-environment.cjs',
  setupFilesAfterEnv: ['<rootDir>/jest-setup.ts'],
  testMatch: ['<rootDir>/src/**/__tests__/**/*.test.{ts,tsx,js,jsx}'],
  transform: {
    '^.+\\.[jt]sx?$': '<rootDir>/test/transform.cjs',
  },
  transformIgnorePatterns: ['node_modules/(?!(uuid)/)'],
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': '<rootDir>/test/style-mock.cjs',
    '\\.(svg|png|jpe?g|gif|webp|avif|woff2?|ttf|mp3|wav)(\\?[^/]+)?$':
      '<rootDir>/test/file-mock.cjs',
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@parent/(.*)$': '<rootDir>/../$1',
  },
  clearMocks: true,
  coverageDirectory: '<rootDir>/coverage',
  coveragePathIgnorePatterns: ['/node_modules/', '/src/locales/'],
  coverageThreshold: { global: { lines: 1 } },
};
