import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve(root, './src'),
      // dot-1993: dist package build cũ/thiếu (i18n thiếu
      // formatDateISO dot-1242; worktree sạch chưa build api-client)
      // làm test đỏ dù source đúng; alias tới source trong scope
      // web-mrqc (deploy vẫn phải rebuild packages cho Next build).
      '@his-next/i18n': resolve(root, '../../packages/i18n/src/index.ts'),
      '@his-next/api-client': resolve(root, '../../packages/api-client/src/index.ts'),
      '@his-next/shared-types': resolve(root, '../../packages/shared-types/src/index.ts'),
      '@his-next/ui-web': resolve(root, '../../packages/ui-web/src/index.ts'),
      '@his-next/design-tokens': resolve(root, '../../packages/design-tokens/src/index.ts'),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
