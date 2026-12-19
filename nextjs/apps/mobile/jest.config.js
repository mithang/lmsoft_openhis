// Ghim múi giờ test = Asia/Ho_Chi_Minh (dot-1503): kỳ vọng ngày/giờ trong
// suite mobile (dot-1414/dot-1469: ISO-Z quy về +07) chỉ đúng ở múi giờ VN;
// máy/CI chạy UTC thì 2 test dot-1469 fail dù test tự gán process.env.TZ ở
// đầu file — gán trong test file/setupFilesAfterEnv là quá muộn vì worker +
// test environment (jest-expo) đã khởi động theo TZ của máy chủ. File config
// này được Jest nạp ở main process TRƯỚC khi fork worker, và jest-worker
// fork với env {...process.env} nên worker thừa hưởng TZ này ngay từ lúc
// khởi động. Cách này áp cả khi chạy jest trực tiếp (không qua pnpm script)
// và không phụ thuộc cú pháp `TZ=... jest` của POSIX shell (vỡ trên Windows
// cmd; repo không có cross-env). Chỉ ghim TZ cho test, không đổi logic ngày.
process.env.TZ = 'Asia/Ho_Chi_Minh';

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
