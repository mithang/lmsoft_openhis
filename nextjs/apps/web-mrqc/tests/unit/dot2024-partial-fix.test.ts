import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2024: trang chủ/connection-status không hiện lỗi thô String(reason)
// (tiền lệ OR dot-1961, MRQC connection-status generic dot-532);
// friendlyErrorMessage giữ lỗi nghiệp vụ tiếng Việt, dịch lỗi mạng/timeout.
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf-8');

describe('dot-2024 partial fix', () => {
  it('không còn String(reason) thô ở trang chủ/connection-status', () => {
    const home = read('src/app/page.tsx');
    expect(home).not.toMatch(/String\((\w+Res|r)\.reason\)/);
    expect(home).toContain('friendlyErrorMessage(');
    // connection-status MRQC giữ detail generic dot-532 (chặt hơn friendly)
    const conn = read('src/app/api/connection-status/route.ts');
    expect(conn).not.toMatch(/String\((\w+Res|r)\.reason\)/);
    expect(conn).toContain('UPSTREAM_ERROR_DETAIL');
  });
});
