import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2039: text hư hại mất đầu câu do quét bulk cũ (cùng mẫu dot-2038:
// "Danh mục"->"Mục", "Chi tiết"->"Tiết", "Thanh toán"->"Toán", "Vai trò"->"Trò").
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2039 web-sett text fix', () => {
  it('title thanh toán ví đủ đầu (chỉ text, không đụng cổng ví)', () => {
    const s = read('src/app/thanh-toan-vi/page.tsx');
    expect(s).toContain("title: 'Thanh toán ví (gốc chưa triển khai cổng)'");
    expect(s).not.toContain("title: 'Toán ví");
  });
});
