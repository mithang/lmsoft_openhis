import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1846 (stacked dot-1835 4b7fdd2c8, base V2.2 544f734ca; chưa có
 * verify dot-1835 trong vòng nên không fix-forward bắt buộc) — thứ tự
 * cột lưới + field form còn lệch gốc ở 2 panel, residual dot-1835 ghi
 * lại. quay-thuoc: gốc PharmacyWindow/Index colModel 'Tên' yfckmc
 * trước 'Mã' yfckCode và PharmacyWindow/Form formTitle Tên trước Mã,
 * FE trước mã trước tên. tu-dien KsFypz: gốc KsFypzIndex colModel
 * 'Nhà thuốc' yfCode trước 'Khoa' ksCode và KsFypzForm formTitle Nhà
 * thuốc trước Khoa, FE trước khoa trước nhà thuốc. Nay cả cột lẫn
 * form đúng thứ tự gốc; nhãn/endpoint/rowKey/placeholder/options giữ
 * nguyên, money2 tổng portal giữ 23 cột dot-1787. Khóa dot1826 cập
 * nhật thứ tự cột quay-thuoc theo. Không đụng Shell/HO71/#106/gys/
 * Shell1495/lsze-money2/UpdateFph.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;
const inOrder = (src: string, lits: string[]) => {
  let at = -1;
  for (const lit of lits) {
    const idx = src.indexOf(lit, at + 1);
    expect(idx, lit).toBeGreaterThan(at);
    at = idx;
  }
};

describe('dot-1846 PDS thứ tự cột/form quay-thuoc + KsFypz đúng gốc', () => {
  it('gốc: PharmacyWindow Index/Form Tên yfckmc trước Mã yfckCode', () => {
    const index = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyWindow/Index.cshtml',
    );
    inOrder(index, [
      `{ label: 'Tên', name: 'yfckmc', width: 150, align: 'left' }`,
      `{ label: "Mã", name: "yfckCode", width: 60, align: 'left' }`,
      `{ label: 'Sắp xếp', name: 'px', width: 55, align: 'left' }`,
    ]);
    const form = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyWindow/Form.cshtml',
    );
    inOrder(form, [
      '<input id="yfckmc" name="yfckmc"',
      '<input id="yfckCode" name="yfckCode"',
    ]);
  });

  it('gốc: KsFypzIndex/KsFypzForm Nhà thuốc yfCode trước Khoa ksCode', () => {
    const index = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Dictionaries/KsFypzIndex.cshtml',
    );
    inOrder(index, [
      '{ label: "Nhà thuốc", name: "yfCode", autowidth: true, align: "left" }',
      '{ label: "Khoa", name: "ksCode", autowidth: true, align: "left" }',
      '{ label: "Hiệu lực", name: "zt"',
    ]);
    const form = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Dictionaries/KsFypzForm.cshtml',
    );
    inOrder(form, [
      '<select id="yfCode" name="yfCode"',
      '<select id="ksCode" name="ksCode"',
    ]);
  });

  it('FE quay-thuoc: cột + form yfckmc trước yfckCode, endpoint giữ nguyên', () => {
    const src = readApp('src/app/quay-thuoc/page.tsx');
    inOrder(src, [
      "{ key: 'yfckmc', header: 'Tên cửa sổ' }",
      "{ key: 'yfckCode', header: 'Mã cửa sổ' }",
      "{ key: 'px', header: 'Sắp xếp' }",
      "{ name: 'yfckmc', label: 'Tên cửa sổ', required: true, placeholder: 'Vui lòng nhập tên' }",
      "{ name: 'yfckCode', label: 'Mã cửa sổ', required: true }",
      "{ name: 'px', label: 'Sắp xếp', type: 'number' }",
    ]);
    for (const lit of [
      "listEndpoint: '/api/PharmacyWindow/GetWindowsInformation', paged: true,",
      "rowKey: 'yfckId'",
      "submitEndpoint: '/api/PharmacyWindow/submitForm'",
      "searchPlaceholder: 'Tên/Mã'",
    ]) {
      expect(src, lit).toContain(lit);
    }
    expect(src).not.toContain(`format: 'money2'`);
  });

  it('FE tu-dien KsFypz: cột + form yfCode trước ksCode, money2 giữ 23', () => {
    const src = readApp('src/app/tu-dien/page.tsx');
    const ks = src.slice(src.indexOf("listEndpoint: '/api/Dictionaries/GetKsFypzGridJson'"));
    inOrder(ks, [
      "{ key: 'yfCode', header: 'Nhà thuốc' }",
      "{ key: 'ksCode', header: 'Khoa' }",
      "{ key: 'zt', header: 'Hiệu lực', align: 'center', labels: { '1': 'Đang dùng', '0': 'Đã tắt' } }",
      "{ name: 'yfCode', label: 'Nhà thuốc', required: true, optionsEndpoint: '/api/Dictionaries/GetCodeSelectJson', optionsParams: { yjbmjb: '2' } }",
      "{ name: 'ksCode', label: 'Khoa', required: true, optionsEndpoint: '/api/Dictionaries/GetKsCodeSelectJson', optionsParams: { yjbmjb: '2' } }",
    ]);
    for (const lit of [
      "submitEndpoint: '/api/Dictionaries/SubmitKsFypzForm'",
      "searchPlaceholder: 'Tên nhà thuốc'",
    ]) {
      expect(ks, lit).toContain(lit);
    }
    expect(src).not.toContain(`format: 'money2'`);
    let money2 = 0;
    const walk = (dir: string) => {
      for (const entry of readdirSync(join(process.cwd(), dir), { withFileTypes: true })) {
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
