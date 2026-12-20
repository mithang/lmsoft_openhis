import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2039: text hư hại mất đầu câu do quét bulk cũ (cùng mẫu dot-2038:
// "Danh mục"->"Mục", "Chi tiết"->"Tiết", "Thanh toán"->"Toán", "Vai trò"->"Trò").
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2039 web-base-web text fix', () => {
  it('mô tả chi tiết cơ sở đủ đầu câu', () => {
    expect(read('src/app/co-so/chi-tiet/page.tsx'))
      .toContain('description: "Chi tiết cơ sở:');
  });
});
