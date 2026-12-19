import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1736 (stacked dot-1730 f0ac3f53f) — residual cùng họ dot-1711/1724:
 * header px quay-thuoc đã 'Sắp xếp' đúng gốc từ dot-1711 nhưng label
 * form px ở quay-thuoc + kho-duoc còn 'Thứ tự', trong khi gốc cả form
 * (formTitle 'Sắp xếp:') lẫn lưới ({ label: 'Sắp xếp', name: 'px' })
 * của PharmacyWindow và PharmacyDepartment đều là 'Sắp xếp', không
 * view nào có 'Thứ tự' (tu-dien form px đã 'Sắp xếp' từ trước).
 * zt form 'Trạng thái' GIỮ NGUYÊN: formTitle gốc cả 2 form là
 * 'Trạng thái:' kèm checkbox label 'Hiệu lực', nên label form FE khớp
 * formTitle gốc (khác tu-dien dot-1724). Endpoint/key giữ nguyên.
 * Không đụng Shell/HO71/token #106/gys/backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1736 PDS form px Sắp xếp đúng gốc quay-thuoc/kho-duoc', () => {
  it('gốc: form+lưới px Sắp xếp cả 2 view, không Thứ tự; zt formTitle Trạng thái', () => {
    const web = 'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/';
    for (const dir of ['PharmacyWindow', 'PharmacyDepartment']) {
      const form = readRepo(`${web}${dir}/Form.cshtml`);
      const index = readRepo(`${web}${dir}/Index.cshtml`);
      expect(form).toContain('Sắp xếp:</th>');
      expect(index).toContain("{ label: 'Sắp xếp', name: 'px'");
      expect(form).not.toContain('Thứ tự');
      expect(index).not.toContain('Thứ tự');
      expect(form).toContain('Trạng thái:</th>');
      expect(form).toContain('<label for="zt">Hiệu lực</label>');
    }
  });

  it('quay-thuoc/kho-duoc: form px Sắp xếp, không còn label Thứ tự', () => {
    for (const rel of ['src/app/quay-thuoc/page.tsx', 'src/app/kho-duoc/page.tsx']) {
      const page = readApp(rel);
      expect(page).toContain("{ name: 'px', label: 'Sắp xếp', type: 'number' }");
      expect(page).not.toContain("label: 'Thứ tự'");
    }
  });

  it('giữ nguyên: header px/zt, form zt Trạng thái, endpoint/key', () => {
    const qt = readApp('src/app/quay-thuoc/page.tsx');
    expect(qt).toContain("{ key: 'px', header: 'Sắp xếp', align: 'right' }");
    expect(qt).toContain("{ key: 'zt', header: 'Hiệu lực'");
    expect(qt).toContain("{ name: 'zt', label: 'Trạng thái', type: 'select'");
    expect(qt).toContain("listEndpoint: '/api/PharmacyWindow/GetWindowsInformation', paged: true,");
    expect(qt).toContain("submitEndpoint: '/api/PharmacyWindow/submitForm'");
    expect(qt).toContain("rowKey: 'yfckId'");
    const kd = readApp('src/app/kho-duoc/page.tsx');
    expect(kd).toContain("{ key: 'zt', header: 'Hiệu lực'");
    expect(kd).toContain("{ name: 'zt', label: 'Trạng thái', type: 'select'");
    expect(kd).toContain("listEndpoint: '/api/PharmacyDepartment/GetGridJson', paged: true,");
    expect(kd).toContain("submitEndpoint: '/api/PharmacyDepartment/submitForm'");
    expect(kd).toContain("rowKey: 'yfbmId'");
    const tu = readApp('src/app/tu-dien/page.tsx');
    expect(tu).toContain("{ name: 'px', label: 'Sắp xếp', type: 'number' }");
  });
});
