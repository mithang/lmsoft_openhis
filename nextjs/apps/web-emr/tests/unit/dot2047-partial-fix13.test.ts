import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
describe('dot-2047 partial-fix13 EMR', () => {
  it('keyword cau-hinh >200 tra 400, khong slice cat im lang', () => {
    const s = read('src/app/api/cau-hinh/route.ts');
    expect(s).not.toContain('.slice(0, 200)');
    expect(s).toContain('keyword.length > 200');
    expect(s).toContain('Từ khóa tìm kiếm quá dài');
  });
  it('placeholder trang chu dung …', () => {
    const s = read('src/app/page.tsx');
    expect(s).toContain('placeholder="Tìm theo tên / mã / mã tra nhanh…"');
    expect(s).not.toContain('mã tra nhanh..."');
  });
});
