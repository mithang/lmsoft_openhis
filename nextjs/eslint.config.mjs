// ESLint flat config — root. App/package riêng có thể mở rộng.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/node_modules/**', '**/dist/**', '**/.next/**', '**/coverage/**', '**/next-env.d.ts'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
  {
    // Setup e2e log chẩn đoán đăng nhập/tái dùng phiên — bằng chứng chạy test, giữ nguyên.
    files: ['**/tests/e2e/**/*.setup.ts', '**/tests/e2e/**/*.global-setup.ts'],
    rules: { 'no-console': 'off' },
  },
);
