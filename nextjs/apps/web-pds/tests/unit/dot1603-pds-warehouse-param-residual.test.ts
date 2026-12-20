import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1603: residual chắc chắn về param kho + cột trống, theo gốc:
 * - xuat-kho GetDirectDeliveryDrugsList: FE chỉ gửi rkbm (đích, lại
 *   defaultFirstOption) thiếu yfbmCode kho hiện tại; API truyền
 *   req.yfbmCode vào SQL direct_delivery_batch_search
 *   WHERE kcxx.yfbmCode=@yfbmCode nên null -> danh sách trống luôn.
 *   Gốc DirectDeliveryBatch: CurrentYfbm phiên + lybm đích bắt buộc
 *   chọn (btn_search chặn trống) -> postData {rkbm}. Nay yfbmCode
 *   defaultFirstOption, rkbm không mặc định; ParityPanel hiện option
 *   trống "Vui lòng chọn" cho filter không mặc định (trước đây select
 *   hiện phần tử đầu trong khi state '' nên không chọn lại được nó).
 *   Cột kcsl/pc trống luôn (SQL tổng hợp không select) -> gg/ycmc/
 *   slStr/lsjdjdw/lsze như lưới gốc.
 * - bao-cao + duoc-khoa SelectStockTotal: filter yfbmCode chết (API
 *   không truyền req.yfbmCode; service @yfbmCode =
 *   Constants.CurrentYfbm.yfbmCode phía máy chủ, cùng lớp kiem-ke
 *   dot-1588) -> bỏ filter, ghi rõ kho hiện tại của phiên. Cột dw ở
 *   bao-cao trống (SQL không select dw) -> gg/deptName.
 * Không đụng token #106, Shell, HO71; không đổi backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const panel = (src: string, endpoint: string) => {
  const i = src.indexOf(endpoint);
  expect(i, endpoint).toBeGreaterThanOrEqual(0);
  const rest = src.slice(i);
  const next = rest.indexOf('<ParityPanel', 1);
  const stock = rest.indexOf('<StockActionPanel', 1);
  const ends = [next, stock].filter((x) => x !== -1);
  return ends.length ? rest.slice(0, Math.min(...ends)) : rest;
};

describe('dot-1603 PDS param kho chắc chắn: xuat-kho thiếu yfbmCode, SelectStockTotal filter chết', () => {
  it('xuat-kho: yfbmCode kho hiện tại defaultFirst, rkbm đích không mặc định, cột theo SQL/gốc', () => {
    const p = panel(readApp('src/app/xuat-kho/page.tsx'), '/api/DrugStorage/GetDirectDeliveryDrugsList');
    expect(p).toContain(
      "{ name: 'yfbmCode', label: 'Kho hiện tại', ...YFBM_OPTIONS, defaultFirstOption: true }",
    );
    // dot-1990: dot-1622 rkbm nạp lower-list theo yfbmCode đã chọn
    // (GetTheLowerYfbmCodeList), không còn YFBM_OPTIONS tĩnh.
    expect(p).toContain("{ name: 'rkbm', label: 'Nhà thuốc đích', optionsEndpoint: '/api/DrugStorage/GetTheLowerYfbmCodeList', optionsParams: { keyword: '' }, optionsParamsFromFilter: { yfbmCode: 'yfbmCode' }, idField: 'yfbmCode', textField: 'yfbmmc'");
    expect(p).not.toContain("name: 'rkbm', label: 'Kho nhận'");
    for (const key of ['ypdm', 'ypmc', 'gg', 'ycmc', 'slStr', 'lsjdjdw', 'lsze']) {
      expect(p, key).toContain(`{ key: '${key}'`);
    }
    expect(p).not.toContain("{ key: 'kcsl'");
    expect(p).not.toContain("{ key: 'pc'");
    // dot-1612: ô tìm chết ẩn hẳn bằng hideSearch thay placeholder.
    expect(p).toContain('hideSearch: true,');
    expect(p).not.toContain("searchPlaceholder: 'Không lọc theo từ khóa'");
  });

  it('ParityPanel: filter không mặc định hiện option trống Vui lòng chọn', () => {
    const src = readApp('src/components/ParityPanel.tsx');
    // dot-1630: không thêm option rỗng trùng khi options tĩnh đã có
    // value '' (ffzt Tất cả chuyen-kho).
    expect(src).toContain("!(f.options ?? []).some((o) => o.value === '')");
    // dot-1630: nhãn option rỗng tùy filter (emptyOptionLabel),
    // mặc định vẫn 'Vui lòng chọn' cho filter bắt buộc chọn.
    expect(src).toContain(`<option value="">{f.emptyOptionLabel ?? 'Vui lòng chọn'}</option>`);
  });

  it('bao-cao + duoc-khoa SelectStockTotal: không còn filter yfbmCode chết, cột dw bỏ ở bao-cao', () => {
    for (const page of ['bao-cao', 'duoc-khoa']) {
      const p = panel(
        readApp(`src/app/${page}/page.tsx`),
        '/api/PharmacyDrugStorage/SelectStockTotal',
      );
      expect(p, page).not.toContain('filters:');
      expect(p, page).not.toContain('...YFBM_OPTIONS');
      expect(p, page).toContain('kho hiện tại của phiên đăng nhập');
      expect(p, page).toContain("searchParam: 'inputCode'");
    }
    const bao = panel(readApp('src/app/bao-cao/page.tsx'), '/api/PharmacyDrugStorage/SelectStockTotal');
    expect(bao).toContain("{ key: 'gg', header: 'Quy cách' }");
    expect(bao).toContain("{ key: 'deptName', header: 'Kho / bộ phận' }");
    expect(bao).not.toContain("{ key: 'dw'");
    // Panel khác giữ kho thật: bao-cao phát thuốc + duoc-khoa chi tiết lô.
    // dot-1990: filters bao-cao đã xuống dòng + thêm startTime/endTime;
    // khóa yfbmCode + emptyTitle theo đúng format hiện tại.
    expect(readApp('src/app/bao-cao/page.tsx')).toContain(
      "rowKey: 'cfh', filters: [\n          { name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true },",
    );
    expect(readApp('src/app/bao-cao/page.tsx')).toContain(
      "emptyTitle: 'Chưa có số liệu phát thuốc trong kỳ'",
    );
    expect(readApp('src/app/duoc-khoa/page.tsx')).toContain(
      "{ name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true, ...YFBM_OPTIONS, defaultFirstOption: true }",
    );
  });

  it('bằng chứng gốc + backend: DirectDeliveryBatch lybm bắt buộc, SQL yfbmCode/rkbm, SelectStockTotal CurrentYfbm', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/DirectDeliveryBatch.cshtml',
    );
    expect(view).toContain('id="lybm" name="lybm"');
    expect(view).toContain('Vui lòng chọn nhà thuốc đích');
    expect(view).toContain('postData: { rkbm: $("#lybm").attr("data-yfbmCode") }');
    for (const col of ["name: 'ypmc'", "name: 'gg'", "name: 'ycmc'", "name: 'slStr'", "name: 'lsjdjdw'", "name: 'lsze'"]) {
      expect(view, col).toContain(col);
    }
    const api = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/DrugStorageController.cs');
    expect(api).toContain(
      'GetDirectDeliveryDrugsList(p, req.yfbmCode, req.rkbm, req.OrganizeId)',
    );
    const tsql = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/TSQL/TSqlStock.cs');
    expect(tsql).toContain('WHERE kcxx.yfbmCode=@yfbmCode');
    expect(tsql).toContain('rkbmyp.yfbmCode=@rkbm');
    expect(tsql).toContain('slStr');
    expect(tsql).toContain('lsjdjdw');

    const stockApi = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyDrugStorageController.cs',
    );
    expect(stockApi).toContain(
      'SelectStockTotal(p, req.inputCode, req.tybz, req.zt, req.noShow0Kc)',
    );
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PharmacyDrugStorageDmnService.cs',
    );
    expect(svc).toContain('new SugarParameter("@yfbmCode", Constants.CurrentYfbm.yfbmCode)');
    expect(svc).toContain('yfbm.yfbmmc deptName');
    // BFF không chặn yfbmCode/rkbm (không phải identity key).
    const parity = readApp('src/lib/pds-parity.ts');
    expect(parity).not.toContain("'yfbmcode'");
    expect(parity).not.toContain("'rkbm'");
  });
});
