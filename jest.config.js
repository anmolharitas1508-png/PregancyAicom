module.exports = {
  preset: '@react-native/jest-preset',
  transform: {
    '^.+\\.(js|ts|tsx|mjs)$': 'babel-jest',
  },
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|@react-native-async-storage|@notifee/react-native|lucide-react-native|react-native-image-picker|react-native-safe-area-context|react-native-screens|react-native-reanimated|react-native-worklets)/)',
  ],
};
