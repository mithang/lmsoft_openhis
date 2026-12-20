import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2035: text hiển thị hư hại do quét bulk cũ ("Danh sách"->"Sách",
// "Danh mục"->"Mục", "Tra cứu"->"Cứu", mất đầu câu) + khẳng định tĩnh cũ
// trái với section thật ngay trên trang — sửa text, không đổi action/BFF.
const FILES = ['src/app/bao-mat/page.tsx', 'src/app/dang-ky-ngoai-tru/page.tsx', 'src/app/don-hang/page.tsx', 'src/app/huy-dang-ky/page.tsx', 'src/app/thu-ngan-ngoai-tru/page.tsx', 'src/app/quyet-toan-ra-vien/page.tsx', 'src/app/ho-so-benh-nhan/page.tsx', 'src/app/page.tsx'];
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2035 web-sett text fix', () => {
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
    expect(all).toContain('Sao lưu cơ sở dữ liệu');
    expect(all).toContain('Tra cứu đơn hàng thật');
    expect(all).toContain('thu tiền đơn chưa quyết toán và hủy thu thật');
    expect(all).toContain('Hồ sơ bệnh án lưu trữ thật');
    expect(all).not.toContain('chưa có đơn hàng nào — không có đơn khớp');
    expect(all).not.toContain('tiền quyết toán đầy đủ thuộc vòng sau');
    expect(all).not.toContain('chưa làm, không giả lập');
  });
});
