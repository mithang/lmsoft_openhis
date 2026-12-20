import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2035: text hiển thị hư hại do quét bulk cũ ("Danh sách"->"Sách",
// "Danh mục"->"Mục", "Tra cứu"->"Cứu", mất đầu câu) + khẳng định tĩnh cũ
// trái với section thật ngay trên trang — sửa text, không đổi action/BFF.
const FILES = ['src/app/danh-sach-benh-nhan/page.tsx', 'src/app/hang-doi/page.tsx', 'src/app/page.tsx', 'src/lib/cis-write.ts', 'src/lib/base-catalog.ts', 'src/app/thuc-hien-y-lenh/page.tsx'];
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2035 web-cis text fix', () => {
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
    expect(all).toContain('Danh sách bệnh nhân ngoại trú');
    expect(all).toContain('Danh sách y lệnh');
    expect(all).toContain('Máy chủ lọc theo tổ chức');
    expect(all).not.toContain('helper là []');
  });
});
