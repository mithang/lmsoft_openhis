import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2059 (verify55): placeholder base-web dùng '…' như các cổng khác
// (dot-2044 MRQC). dot-3417: ví dụ nay có dấu đầy đủ (dot-3398/3409).
describe('dot-2059 partial fix20 base-web placeholder', () => {
  it('4 placeholder dùng … thay ...', () => {
    expect(read('src/app/page.tsx')).toContain('placeholder="Tìm theo tên / mã / mã vần…"');
    const browse = read('src/components/ChargeFeeBrowse.tsx');
    expect(browse).toContain('placeholder="Ví dụ: 04, Phí xét nghiệm…"');
    expect(browse).toContain("placeholder: 'Ví dụ: 20240613, Sổ khám ngoại trú…'");
    expect(read('src/app/danh-muc-thuoc/page.tsx')).toContain(
      "placeholder: 'Ví dụ: Aspirin, 00001904-1…'",
    );
    for (const src of [read('src/app/page.tsx'), browse, read('src/app/danh-muc-thuoc/page.tsx')]) {
      expect(src).not.toMatch(/placeholder[=:][^\n]*\.\.\./);
    }
  });
});
