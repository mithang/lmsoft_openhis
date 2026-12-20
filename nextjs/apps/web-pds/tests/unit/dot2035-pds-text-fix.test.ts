import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2035: text hiển thị hư hại do quét bulk cũ ("Danh sách"->"Sách",
// "Danh mục"->"Mục", "Tra cứu"->"Cứu", mất đầu câu) + khẳng định tĩnh cũ
// trái với section thật ngay trên trang — sửa text, không đổi action/BFF.
const FILES = ['src/app/danh-muc-he-thong/page.tsx', 'src/app/kho-duoc/page.tsx', 'src/app/mua-thuoc/page.tsx', 'src/app/phat-thuoc-noi-tru/page.tsx', 'src/app/duyet-gia/page.tsx', 'src/app/nhap-kho/page.tsx', 'src/app/thuoc-qua-han/page.tsx', 'src/app/thuoc-sap-het-han/page.tsx'];
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2035 web-pds text fix', () => {
  it('không còn fragment hư hại ở các file đã sửa', () => {
    for (const f of FILES) {
      const text = read(f);
      expect(text, f).not.toMatch(/["'>]Sách /);
      expect(text, f).not.toMatch(/["'>]Cứu /);
      expect(text, f).not.toMatch(/["'>]Mục thuốc/);
    }
  });

  it('text đúng đã hiện diện, khẳng định cũ đã gỡ', () => {
    const all = FILES.map(read).join('\n');
    expect(all).toContain('Danh mục thuốc hệ thống');
    expect(all).toContain('Tra cứu theo thuốc');
    expect(all).toContain('Thao tác phát/trả thuốc');
    expect(all).not.toContain('trang mục thuốc');
    expect(all).not.toContain('. tác phát/trả');
  });
});
