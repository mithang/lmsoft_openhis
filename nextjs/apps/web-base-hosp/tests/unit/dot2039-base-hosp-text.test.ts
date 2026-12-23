import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2039: text hư hại mất đầu câu do quét bulk cũ (cùng mẫu dot-2038:
// "Danh mục"->"Mục", "Chi tiết"->"Tiết", "Thanh toán"->"Toán", "Vai trò"->"Trò").
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2039 web-base-hosp text fix', () => {
  it('mô tả phân loại phí + vai trò đủ đầu câu', () => {
    expect(read('src/app/thanh-toan/danh-muc-phan-loai-phi/page.tsx'))
      .toContain('description: "Danh mục phân loại phí:');
    // dot-2414: vai-tro RoleClient rieng, khong con description generic;
    // tieu de Vai tro du dau cau giu nguyen.
    expect(read('src/app/to-chuc/vai-tro/page.tsx')).toContain('>Vai trò</h1>');
  });
});
