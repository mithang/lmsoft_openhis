import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-225: zt checkbox Hiệu lực + level/supplierType/crkbz/auditState/shzt select-enum gốc Herp. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
// dot-1582/1605 rà gốc: zt form là checkbox Hiệu lực checked,
// không phải select Trạng thái (select chỉ ở ô lọc vat-tu/chi-phi).
const ZT = "name: 'zt', label: 'Hiệu lực', type: 'checkbox', defaultValue: '1'";

describe('dot-225 select cố định Herp', () => {
  it('zt form là checkbox Hiệu lực mặc định 1 ở 8 trang', () => {
    for (const p of [
      'src/app/kho-hang/page.tsx', 'src/app/nha-cung-cap/page.tsx', 'src/app/nha-cung-cap/giay-phep/page.tsx',
      'src/app/vat-tu/page.tsx', 'src/app/vat-tu/don-vi/page.tsx', 'src/app/vat-tu/loai/page.tsx',
      'src/app/vat-tu/phuong-thuc/page.tsx',
    ]) expect(read(p)).toContain(ZT);
    expect(read('src/app/vat-tu/chi-phi/page.tsx')).toContain(ZT);
  });
  it('level/supplierType/crkbz/auditState/shzt là select enum gốc', () => {
    expect(read('src/app/kho-hang/page.tsx')).toContain("name: 'level', label: 'Cấp', type: 'select', required: true");
    expect(read('src/app/kho-hang/page.tsx')).toContain("{ value: '6', label: 'Cấp 6' }");
    expect(read('src/app/nha-cung-cap/page.tsx')).toContain("name: 'supplierType', label: 'Loại công ty', type: 'select', defaultValue: '2'");
    expect(read('src/app/vat-tu/phuong-thuc/page.tsx')).toContain("name: 'crkbz', label: 'Cờ', type: 'select', required: true, defaultValue: '0'");
    expect(read('src/app/mua-hang/ke-hoach/page.tsx')).toContain("name: 'auditState', label: 'Trạng thái duyệt', type: 'select'");
    expect(read('src/app/dieu-chinh-gia/page.tsx')).toContain("{ value: '3', label: 'Đã thu hồi' }");
    expect(read('src/components/HerpViews.tsx')).toContain('fld.defaultValue');
  });
});
