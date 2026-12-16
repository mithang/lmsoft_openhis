import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-225: zt checkbox Hiệu lực + level/supplierType/crkbz/auditState/shzt select-enum gốc Herp. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const ZT = "name: 'zt', label: 'Trạng thái', type: 'select', defaultValue: '1'";

describe('dot-225 select cố định Herp', () => {
  it('zt form là select Hiệu lực/Không hiệu lực mặc định 1 ở 8 trang', () => {
    for (const p of [
      'src/app/kho-hang/page.tsx', 'src/app/nha-cung-cap/page.tsx', 'src/app/nha-cung-cap/giay-phep/page.tsx',
      'src/app/vat-tu/page.tsx', 'src/app/vat-tu/don-vi/page.tsx', 'src/app/vat-tu/loai/page.tsx',
      'src/app/vat-tu/phuong-thuc/page.tsx',
    ]) expect(read(p)).toContain(ZT);
    expect(read('src/app/vat-tu/chi-phi/page.tsx')).toContain("name: 'zt', label: 'Trạng thái', type: 'select', required: true, defaultValue: '1'");
  });
  it('level/supplierType/crkbz/auditState/shzt là select enum gốc', () => {
    expect(read('src/app/kho-hang/page.tsx')).toContain("name: 'level', label: 'Cấp kho', type: 'select', required: true");
    expect(read('src/app/kho-hang/page.tsx')).toContain("{ value: '6', label: 'Cấp 6' }");
    expect(read('src/app/nha-cung-cap/page.tsx')).toContain("name: 'supplierType', label: 'Loại nhà cung cấp', type: 'select', defaultValue: '2'");
    expect(read('src/app/vat-tu/phuong-thuc/page.tsx')).toContain("name: 'crkbz', label: 'Cờ nhập/xuất kho', type: 'select', required: true, defaultValue: '0'");
    expect(read('src/app/mua-hang/ke-hoach/page.tsx')).toContain("name: 'auditState', label: 'Trạng thái duyệt', type: 'select'");
    expect(read('src/app/dieu-chinh-gia/page.tsx')).toContain("{ value: '3', label: 'Đã thu hồi' }");
    expect(read('src/components/HerpViews.tsx')).toContain('fld.defaultValue');
  });
});
