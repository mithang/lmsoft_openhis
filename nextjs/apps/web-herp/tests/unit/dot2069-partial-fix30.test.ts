import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** dot-2069 partial-fix30: HERP còn String(reason) thô (PDS dot-2009/OR dot-1961 đã sửa) — object hiện '[object Object]', Error hiện 'Error: ...' thô. */
describe('dot-2069 HERP lỗi thô String(reason)', () => {
  it('trang chủ + connection-status dùng friendlyErrorMessage, không String(reason)', () => {
    const home = readFileSync('src/app/page.tsx', 'utf8');
    const conn = readFileSync('src/app/api/connection-status/route.ts', 'utf8');
    for (const src of [home, conn]) {
      expect(src).not.toMatch(/String\(\w+Res\.reason\)|String\(r\.reason\)/);
      expect(src).toContain('friendlyErrorMessage');
    }
  });
});
