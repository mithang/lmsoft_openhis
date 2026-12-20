import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2040: placeholder BllxTree "Nhap vien" không dấu — tìm kiếm client
// đã không phân biệt dấu từ dot-1629 (normalizeSearchText) nên ví dụ có
// dấu "Nhập viện" vẫn khớp dữ liệu gốc không dấu; placeholder hiện đúng
// tiếng Việt.
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2040 web-mrqc placeholder diacritics', () => {
  it('placeholder mẫu bệnh án có dấu', () => {
    const s = read('src/components/BllxTree.tsx');
    expect(s).toContain('placeholder="vd. 00338 hoặc Nhập viện…"');
    expect(s).not.toContain('Nhap vien…');
  });
});
