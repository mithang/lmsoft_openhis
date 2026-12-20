import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2039: text hư hại mất đầu câu do quét bulk cũ (cùng mẫu dot-2038:
// "Danh mục"->"Mục", "Chi tiết"->"Tiết", "Thanh toán"->"Toán", "Vai trò"->"Trò").
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2039 web-pds text fix', () => {
  it('note chi tiết phiếu + các danh mục đủ đầu câu', () => {
    expect(read('src/app/don-hang/page.tsx')).toContain("note: 'Chi tiết phiếu ");
    expect(read('src/app/khang-sinh/page.tsx')).toContain('>Danh mục nhóm kháng sinh');
    expect(read('src/app/phuong-thuc-xuat-nhap/page.tsx')).toContain('>Danh mục phương thức ');
    expect(read('src/app/quay-thuoc/page.tsx')).toContain('>Danh mục cửa sổ ');
    expect(read('src/app/tu-dien/page.tsx')).toContain('>Danh mục nguyên nhân ');
  });
});
