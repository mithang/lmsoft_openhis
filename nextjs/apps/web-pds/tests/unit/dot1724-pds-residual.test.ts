import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1724 (stacked dot-1719 332086d5b) — residual verify dot-1711:
 * panel cảnh báo trang chủ (src/app/page.tsx) dùng cùng endpoint
 * ExpiredDrugsQuery, cùng 7 cột/key với trang Thuốc quá hạn (đã đồng
 * bộ ở dot-1711) nên header yxq 'Hạn sử dụng', kcslStr 'Số lượng
 * tồn kho' đúng gốc ExpiredDrugsView (trước 'Hạn dùng'/'Tồn').
 * Residual verify dot-1719: form zt tu-dien cả 3 panel (syyy/Fypz/
 * KsFypz) label 'Hiệu lực' đúng checkbox gốc syyyForm/FypzForm/
 * KsFypzForm (trước 'Trạng thái'; options Đang dùng/Đã tắt giữ).
 * Chỉ đổi header/label: endpoint, listParams gpyf=0 cố định, thứ tự/key
 * cột và filter giữ nguyên. Panel tra cứu khác không view gốc 1-1
 * (ton-kho kcsl 'Tồn'...) không đụng vòng này.
 * Không đụng Shell/HO71/token #106/gys/backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1724 PDS panel cảnh báo trang chủ đúng gốc', () => {
  it('gốc: ExpiredDrugsView label yxq/kcslStr + endpoint ExpiredDrugsQuery', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/StorageManage/Views/DrugStockSearch/ExpiredDrugsView.cshtml',
    );
    expect(view).toContain(
      '/StorageManage/DrugStockSearch/ExpiredDrugsQuery',
    );
    expect(view).toContain("{ label: 'Hạn sử dụng', name: 'yxq'");
    expect(view).toContain("{ label: 'Số lượng tồn kho', name: 'kcslStr'");
  });

  it('trang chủ: cùng endpoint/cột trang Thuốc quá hạn, header mới, gpyf=0 giữ nguyên', () => {
    const home = readApp('src/app/page.tsx');
    const qh = readApp('src/app/thuoc-qua-han/page.tsx');
    expect(home).toContain(
      "listEndpoint: '/api/DrugStockSearch/ExpiredDrugsQuery', paged: true,",
    );
    expect(qh).toContain(
      "listEndpoint: '/api/DrugStockSearch/ExpiredDrugsQuery', paged: true,",
    );
    expect(home).toContain('listParams: { gpyf: 0 },');
    for (const col of [
      "{ key: 'ypdm', header: 'Mã thuốc' }",
      "{ key: 'ypmc', header: 'Tên thuốc' }",
      "{ key: 'gg', header: 'Quy cách' }",
      "{ key: 'ph', header: 'Số lô', align: 'center' }",
      "{ key: 'yxq', header: 'Hạn sử dụng', align: 'center' }",
      "{ key: 'kcslStr', header: 'Số lượng tồn kho', align: 'center' }",
      "{ key: 'sccj', header: 'Nhà sản xuất' }",
    ]) {
      expect(home).toContain(col);
      expect(qh).toContain(col);
    }
    expect(home).not.toContain("header: 'Hạn dùng'");
    expect(home).not.toContain("header: 'Tồn'");
  });

  it('tu-dien: form zt label Hiệu lực x3 đúng checkbox gốc 3 form', () => {
    const web = 'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Dictionaries/';
    for (const form of ['syyyForm', 'FypzForm', 'KsFypzForm']) {
      expect(readRepo(`${web}${form}.cshtml`)).toContain(
        '<label for="zt">Hiệu lực</label>',
      );
    }
    const tu = readApp('src/app/tu-dien/page.tsx');
    expect(
      tu.split(
        "{ name: 'zt', label: 'Hiệu lực', type: 'select', options: [{ value: '1', label: 'Đang dùng' }, { value: '0', label: 'Đã tắt' }] }",
      ),
    ).toHaveLength(4);
    expect(tu).not.toContain("{ name: 'zt', label: 'Trạng thái'");
    expect(
      tu.split("{ key: 'zt', header: 'Hiệu lực',"),
    ).toHaveLength(4);
  });

  it('ngoài scope giữ nguyên: filter gpyf trang Thuốc quá hạn + ton-kho', () => {
    const qh = readApp('src/app/thuoc-qua-han/page.tsx');
    expect(qh).toContain("{ name: 'gpyf', label: 'Hạn dùng'");
    const tonKho = readApp('src/app/ton-kho/page.tsx');
    expect(tonKho).toContain("{ key: 'kcsl', header: 'Tồn', align: 'right' }");
  });
});
