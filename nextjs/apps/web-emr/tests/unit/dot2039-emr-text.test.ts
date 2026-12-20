import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// dot-2039: text hư hại mất đầu câu do quét bulk cũ (cùng mẫu dot-2038:
// "Danh mục"->"Mục", "Chi tiết"->"Tiết", "Thanh toán"->"Toán", "Vai trò"->"Trò").
const read = (f: string) => readFileSync(join(process.cwd(), f), 'utf-8');

describe('dot-2039 web-emr text fix', () => {
  it('option chi tiết yếu tố đủ đầu', () => {
    const s = read('src/components/EmrAdminViews145.tsx');
    expect(s).toContain('<option value="blysmx">Chi tiết yếu tố</option>');
    expect(s).not.toContain('>Tiết yếu tố<');
  });
});
