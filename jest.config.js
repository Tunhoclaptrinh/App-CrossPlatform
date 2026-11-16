module.exports = {
  preset: '@react-native/jest-preset',
  transform: { '^.+\\.(js|jsx|ts|tsx|mjs)$': 'babel-jest' },
  testPathIgnorePatterns: ['/node_modules/', '/integration/'],
  transformIgnorePatterns: [
    'node_modules/(?!(\\.pnpm|(?:jest-)?react-native|firebase|@firebase|@react-native(?:-community)?|@react-navigation|react-native-paper|lucide-react-native|react-native-safe-area-context|react-native-screens)/)',
  ],
  moduleNameMapper: {
    '^lucide-react-native$': '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
  },
  setupFiles: ['./jest.setup.js'],
};
