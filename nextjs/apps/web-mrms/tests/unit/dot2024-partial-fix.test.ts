import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2024: trang chủ/connection-status không hiện lỗi thô String(reason)
// (tiền lệ OR dot-1961, MRQC connection-status generic dot-532);
// friendlyErrorMessage giữ lỗi nghiệp vụ tiếng Việt, dịch lỗi mạng/timeout.
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf-8');

describe('dot-2024 partial fix', () => {
  it('không còn String(reason) thô ở trang chủ/connection-status', () => {
    for (const f of ['src/app/page.tsx', 'src/app/api/connection-status/route.ts']) {
      const text = read(f);
      expect(text, f).not.toMatch(/String\((\w+Res|r)\.reason\)/);
      expect(text, f).toContain('friendlyErrorMessage(');
    }
  });
  it('trang chủ MRMS không còn text cũ chỉ-đọc/chưa có dữ liệu', () => {
    const home = read('src/app/page.tsx');
    expect(home).not.toContain('DỮ LIỆU THẬT (chỉ đọc)');
    expect(home).not.toContain('Chưa có số liệu thật trong phạm vi hạn chế');
    expect(home).toContain('DỮ LIỆU THẬT + GHI THẬT');
  });
});
