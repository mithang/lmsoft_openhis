import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1864 (stacked dot-1858 a2114dc84, base V2.2 544f734ca) —
 * (1) nhãn zt danh-muc-he-thong: header gốc SysMedicine/Index
 * label "Hiệu lực" (toggle icon) nhưng FE 'Trạng thái'; form gốc
 * SysMedicineAdd formTitle 'Tùy chọn:' + checkbox 'Hiệu lực' nên
 * label form zt cũng 'Hiệu lực'. Labels Đang dùng/Đã tắt giữ theo
 * precedent toggle kho-duoc/tu-dien/quay-thuoc; filter 'Trạng thái
 * hiệu lực' + options Tất cả/Không hiệu lực/Hiệu lực vốn đúng gốc.
 * (2) khang-sinh typelevel: gốc AntibioticTypeQuery align 'left'
 * cả 2 lưới cấp 1/2 nhưng FE 'center' -> bỏ align (mặc định left).
 * (3) thuoc-sap-het-han: gốc ExpiredDateManage slStr align 'left'
 * nhưng FE 'right', placeholder gốc "Tên thuốc/Mã" nhưng FE
 * 'Mã/tên thuốc' ngược thứ tự -> sửa cả hai; dw 'center' đúng gốc.
 * Thứ tự/endpoint/rowKey/form giữ nguyên, money2 tổng portal giữ
 * 23. Khóa cũ cập nhật theo: dot1858 (header zt), dot223 (label
 * form zt), dot1385 (typelevel), dot1711/dot1812 (slStr). Không
 * đụng Shell/HO71/#106/gys/Shell1495/lsze-money2/UpdateFph/
 * LastModifier-backend/shzt-ngày mặc định.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

describe('dot-1864 PDS nhãn zt danh-muc + align khang-sinh/thuoc-sap-het-han đúng gốc', () => {
  it('gốc: SysMedicine zt Hiệu lực + checkbox form; AntibioticType typelevel left x2; ExpiredDateManage slStr left + placeholder Tên thuốc/Mã', () => {
    const sm = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/SysMedicine/Index.cshtml',
    );
    expect(sm).toContain(
      '{ label: "Hiệu lực", name: "zt", width: 60, align: "center"',
    );
    expect(sm).toContain('<td class="formTitle">Trạng thái hiệu lực:</td>');
    const add = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/SysMedicine/SysMedicineAdd.cshtml',
    );
    expect(add).toContain(
      '<input id="zt" name="zt" type="checkbox" checked="checked" /><label for="zt">Hiệu lực</label>',
    );
    const anti = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/AntibioticType/AntibioticTypeQuery.cshtml',
    );
    expect(
      count(anti, "label: 'Cấp phân loại', name: 'typelevel', width: 100, align: 'left'"),
    ).toBe(2);
    const exp = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/StorageManage/Views/DrugStockSearch/ExpiredDateManage.cshtml',
    );
    expect(exp).toContain(
      "{ label: 'Số lượng tồn kho', name: 'slStr', width: 60, align: 'left' }",
    );
    expect(exp).toContain('placeholder="Tên thuốc/Mã"');
    expect(exp).toContain(
      "{ label: 'Đơn vị', name: 'dw', width: 60, align: 'center' }",
    );
  });

  it('FE danh-muc-he-thong: header + label form zt Hiệu lực, labels/filter giữ, 0 money2', () => {
    const dm = readApp('src/app/danh-muc-he-thong/page.tsx');
    expect(dm).toContain(
      "{ key: 'zt', header: 'Hiệu lực', align: 'center', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } }",
    );
    expect(dm).toContain(
      "{ name: 'zt', label: 'Hiệu lực', type: 'select', required: true, defaultValue: '1', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] }",
    );
    expect(dm).toContain("{ name: 'zt', label: 'Trạng thái hiệu lực', options: [");
    expect(dm).not.toContain("header: 'Trạng thái'");
    expect(dm).toContain(
      "listEndpoint: '/api/SysMedicine/GetGridJson', paged: true,",
    );
    expect(dm).toContain("rowKey: 'ypId'");
    expect(dm).not.toContain(`format: 'money2'`);
  });

  it('FE khang-sinh: typelevel không align, endpoint/rowKey giữ, 0 money2', () => {
    const ks = readApp('src/app/khang-sinh/page.tsx');
    expect(ks).toContain(
      "{ key: 'typelevel', header: 'Cấp phân loại', labels: { '1': 'Phân loại cấp 1', '2': 'Phân loại cấp 2' } }",
    );
    expect(ks).not.toContain("align: 'center'");
    expect(ks).toContain(
      "listEndpoint: '/api/AntibioticType/SelectGridList',",
    );
    expect(ks).toContain("rowKey: 'Id'");
    expect(ks).not.toContain(`format: 'money2'`);
  });

  it('FE thuoc-sap-het-han: slStr không align, placeholder Tên thuốc/Mã, dw center giữ, 0 money2', () => {
    const sh = readApp('src/app/thuoc-sap-het-han/page.tsx');
    expect(sh).toContain("{ key: 'slStr', header: 'Số lượng tồn kho' }");
    expect(sh).toContain("searchPlaceholder: 'Tên thuốc/Mã',");
    expect(sh).not.toContain("searchPlaceholder: 'Mã/tên thuốc'");
    expect(sh).toContain("{ key: 'dw', header: 'Đơn vị', align: 'center' }");
    expect(sh).not.toContain("align: 'right'");
    expect(sh).toContain(
      "listEndpoint: '/api/DrugStockSearch/GetStockExpiredSearchByPage', paged: true,",
    );
    expect(sh).toContain("rowKey: 'kcId'");
    expect(sh).not.toContain(`format: 'money2'`);
  });

  it('money2 tổng portal giữ 23', () => {
    let money2 = 0;
    const walk = (dir: string) => {
      for (const entry of readdirSync(join(process.cwd(), dir), {
        withFileTypes: true,
      })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(rel);
        else if (entry.name.endsWith('.tsx')) {
          money2 += count(readApp(rel), `format: 'money2'`);
        }
      }
    };
    walk('src/app');
    expect(money2).toBe(23);
  });
});
