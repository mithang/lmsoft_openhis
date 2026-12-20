/** @type {import('tailwindcss').Config} */
module.exports = {
  // darkMode 'class' (không phải 'media' mặc định): NativeWind v4 ghi flag
  // này vào CSS; css-interop web đọc flag muộn qua MutationObserver và gọi
  // colorScheme.set(...) — với 'media' thì set() THROW "Cannot manually set
  // color scheme..." làm Expo web hiện error overlay và chặn mọi tương tác.
  // App chưa dùng class `dark:` nào nên đổi sang 'class' không đổi giao diện.
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}', '../../packages/ui-mobile/src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        // Đồng bộ token Web (packages/design-tokens/src/tokens.ts): brand teal.
        brand: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
          950: '#042f2e',
        },
      },
    },
  },
  plugins: [],
};
