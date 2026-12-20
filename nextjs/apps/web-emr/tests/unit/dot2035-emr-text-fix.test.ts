import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2035: text hiển thị hư hại do quét bulk cũ ("Danh sách"->"Sách",
// "Danh mục"->"Mục", "Tra cứu"->"Cứu", mất đầu câu) + khẳng định tĩnh cũ
// trái với section thật ngay trên trang — sửa text, không đổi action/BFF.
const FILES = ['src/app/benh-an/phau-thuat/page.tsx', 'src/app/quan-ly-benh-an/chan-doan/page.tsx', 'src/components/EmrAdminViews145.tsx'];
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2035 web-emr text fix', () => {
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
    expect(all).toContain('Danh sách phẫu thuật');
    expect(all).toContain('Tra cứu chẩn đoán');
    expect(all).toContain('Danh sách yếu tố');
  });
});
