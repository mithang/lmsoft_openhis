import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2038: text hư hại mất đầu câu do quét bulk cũ
// ("Vai trò"->"Trò", "Danh bạ"->"Bạ", "Thanh toán"->"Toán").
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2038 web-herp text fix', () => {
  it('mô tả hệ thống + thanh toán đủ đầu câu', () => {
    const heThong = read('src/app/he-thong/page.tsx');
    expect(heThong).toContain('Vai trò hệ thống thật');
    expect(heThong).toContain('Danh bạ người dùng thật');
    expect(heThong).not.toMatch(/desc: '(Trò|Bạ) /);
    const thanhToan = read('src/app/mua-hang/thanh-toan/page.tsx');
    expect(thanhToan).toContain('Thanh toán hóa đơn mua');
    expect(thanhToan).not.toContain("description: 'Toán ");
  });
});
