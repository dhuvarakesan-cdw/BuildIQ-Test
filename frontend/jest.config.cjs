module.exports = {
  collectCoverageFrom: ['src/domain/**/*.{js,ts}'],
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/src/**/*.test.{js,ts}'],
  transform: {
    '^.+\\.[jt]sx?$': [
      'babel-jest',
      {
        presets: [
          [
            '@babel/preset-env',
            {
              targets: {
                node: 'current',
              },
            },
          ],
          '@babel/preset-typescript',
        ],
      },
    ],
  },
};
