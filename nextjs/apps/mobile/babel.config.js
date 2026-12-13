/**
 * Babel — Expo SDK 58 + NativeWind v4.
 *
 * NativeWind v4 KHÔNG dùng plugin babel `nativewind/babel`: file đó re-export
 * `react-native-css-interop/babel`, một preset factory trả về `{ plugins }`,
 * nên Babel báo ".plugins is not a valid Plugin property" và jest fail toàn
 * bộ suite (đã verify bằng transform trực tiếp). Tích hợp NativeWind v4 nằm
 * ở `metro.config.js` (`withNativeWind`) + `jsxImportSource: 'nativewind'`
 * trong `babel-preset-expo` để JSX runtime dùng css-interop.
 */
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }]],
    plugins: ['react-native-reanimated/plugin'],
  };
};
