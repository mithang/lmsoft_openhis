module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  // Map import kiểu ESM (`./foo.js` → `./foo.ts(x)`) mà codebase dùng khắp
  // nơi (app/ + src/ + test đều import có hậu tố `.js`). Preset jest-expo
  // chỉ map tsconfig `paths`, không map hậu tố `.js`, nên thiếu dòng này
  // thì mọi suite fail "Cannot find module '../xxx.js'".
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  // transformIgnorePatterns: mở rộng pattern của preset jest-expo.
  // Pattern gốc chỉ cho `.pnpm` ở đoạn `node_modules/` NGOÀI CÙNG, nhưng
  // regex tìm ở MỌI vị trí — với layout pnpm, đoạn `node_modules/` BÊN TRONG
  // (`.pnpm/.../node_modules/@gluestack-ui/themed/...`) vẫn khớp pattern và
  // bị loại khỏi transform → themed (ESM) fail "Must use import to load ES
  // Module". Thêm các scope ESM mà test chạm tới (@gluestack-ui,
  // @gluestack-style, nativewind, react-native-css-interop, react-native-svg,
  // react-native-reanimated, react-native-worklets) để mọi đoạn đều được
  // phép transform. Giữ nguyên 2 pattern sau của preset.
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base|standard-navigation|@gluestack-ui|@gluestack-style|@legendapp|nativewind|react-native-css-interop|react-native-svg|react-native-reanimated|react-native-worklets))',
    '/node_modules/react-native-reanimated/plugin/',
    '/node_modules/@react-native/babel-preset/',
  ],
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', 'app/**/*.{ts,tsx}'],
};
