import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1612: residual chắc chắn còn lại của dot-1603 + cùng lớp ở tu-dien.
 * - Ô tìm chết mua-thuoc (panel đơn mua) + xuat-kho: gốc Purchase/Index
 *   chỉ lọc kssj/jssj (không input txt_keyword), DirectDeliveryBatch chỉ
 *   chọn kho đích; API GetPurchaseGridJson/GetDirectDeliveryDrugsList
 *   không đọc req.keyword nên gõ gì cũng không lọc. ParityPanel thêm
 *   hideSearch: ẩn ô tìm + không gửi param tìm chết; nút Tìm vẫn tải
 *   lại theo filter. Rà toàn bộ panel paged không searchParam còn lại:
 *   keyword đều thật (SysMedicine/PharmacyDepartment/PharmacyWindow/
 *   DrugStockSearch/Dictionaries API đều truyền req.keyword).
 * - tu-dien Fypz/KsFypz: SQL select b.yfbmmc as ykCode, c.yfbmmc as
 *   yfCode, c.Name as ksCode (TÊN) nhưng header ghi "Mã ..." -> header
 *   gốc FypzIndex/KsFypzIndex "Kho thuốc"/"Nhà thuốc"/"Khoa";
 *   placeholder theo LIKE thật (Fypz cả hai tên kho/nhà thuốc; KsFypz
 *   SQL chỉ LIKE tên nhà thuốc dù placeholder gốc "Nhà thuốc/Khoa").
 * - Sửa Fypz/KsFypz prefill từ dòng lưới gửi TÊN thành mã (select
 *   options là mã, API Submit validate IsYfbmCode/IsDepartmentCode nên
 *   sửa luôn bị chặn "không tồn tại" hoặc ghi sai) -> formEndpoint
 *   GetFypzFormJson/GetKsFypzFormJson nạp mã thật như gốc
 *   FypzForm/KsFypzForm.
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

describe('dot-1612 PDS ẩn ô tìm chết + tu-dien header/form mã thật', () => {
  it('ParityPanel hideSearch: ẩn ô tìm, không gửi param tìm, panel khác giữ nguyên', () => {
    const src = readApp('src/components/ParityPanel.tsx');
    expect(src).toContain('hideSearch?: boolean;');
    // dot-1653: cơ chế gửi mở rộng searchParam tường minh cả
    // non-paged (keyWork bao-cao); hideSearch vẫn chặn gửi như cũ.
    expect(src).toContain(
      "if (!config.hideSearch && (config.paged || config.searchParam)) params[config.searchParam ?? 'keyword'] = kw;",
    );
    expect(src).toContain('{config.hideSearch ? null : (');
    expect(src).toContain("placeholder={config.searchPlaceholder ?? 'Tìm kiếm'}");
  });

  it('mua-thuoc đơn mua + xuat-kho hideSearch, panel hóa đơn giữ searchParam fph', () => {
    const mua = readApp('src/app/mua-thuoc/page.tsx');
    const main = panel(mua, '/api/Purchase/GetPurchaseGridJson');
    expect(main).toContain('hideSearch: true,');
    expect(main).not.toContain('searchPlaceholder');
    expect(mua).toContain("searchPlaceholder: 'Số hóa đơn', searchParam: 'fph'");
    const xuat = panel(
      readApp('src/app/xuat-kho/page.tsx'),
      '/api/DrugStorage/GetDirectDeliveryDrugsList',
    );
    expect(xuat).toContain('hideSearch: true,');
    expect(xuat).not.toContain('searchPlaceholder');
  });

  it('tu-dien: header tên theo gốc, placeholder theo LIKE thật, formEndpoint mã thật', () => {
    const tu = readApp('src/app/tu-dien/page.tsx');
    const fypz = panel(tu, '/api/Dictionaries/GetFypzPagintionGridJson');
    expect(fypz).toContain("{ key: 'ykCode', header: 'Kho thuốc' }");
    expect(fypz).toContain("{ key: 'yfCode', header: 'Nhà thuốc' }");
    expect(fypz).toContain("searchPlaceholder: 'Kho thuốc/Nhà thuốc',");
    expect(fypz).toContain(
      "formEndpoint: '/api/Dictionaries/GetFypzFormJson', formKeyParam: 'keyValue',",
    );
    const ks = panel(tu, '/api/Dictionaries/GetKsFypzGridJson');
    expect(ks).toContain("{ key: 'ksCode', header: 'Khoa' }");
    expect(ks).toContain("{ key: 'yfCode', header: 'Nhà thuốc' }");
    expect(ks).toContain("searchPlaceholder: 'Tên nhà thuốc',");
    expect(ks).toContain(
      "formEndpoint: '/api/Dictionaries/GetKsFypzFormJson', formKeyParam: 'keyValue',",
    );
    expect(tu).not.toContain("header: 'Mã kho thuốc'");
    expect(tu).not.toContain("header: 'Mã nhà thuốc'");
    expect(tu).not.toContain("header: 'Mã khoa'");
  });

  it('bằng chứng gốc + backend/SQL', () => {
    const index = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Purchase/Index.cshtml',
    );
    expect(index).not.toContain('id="txt_keyword"');
    expect(index).toContain('postData: { kssj: $("#kssj").val(), jssj: $("#jssj").val() ,ddzt:0}');
    const purchaseApi = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PurchaseController.cs',
    );
    expect(purchaseApi).toContain(
      'GetPurchaseGridJson(p, req.kssj, req.jssj, req.OrganizeId,',
    );
    const drugApi = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/DrugStorageController.cs',
    );
    expect(drugApi).toContain(
      'GetDirectDeliveryDrugsList(p, req.yfbmCode, req.rkbm, req.OrganizeId)',
    );

    const fypzIndex = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Dictionaries/FypzIndex.cshtml',
    );
    expect(fypzIndex).toContain('placeholder="Kho thuốc/Nhà thuốc"');
    expect(fypzIndex).toContain('{ label: "Kho thuốc", name: "ykCode"');
    expect(fypzIndex).toContain('{ label: "Nhà thuốc", name: "yfCode"');
    const ksIndex = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Dictionaries/KsFypzIndex.cshtml',
    );
    expect(ksIndex).toContain('{ label: "Nhà thuốc", name: "yfCode"');
    expect(ksIndex).toContain('{ label: "Khoa", name: "ksCode"');
    const fypzForm = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Dictionaries/FypzForm.cshtml',
    );
    expect(fypzForm).toContain('url: "/Dictionaries/GetFypzFormJson"');
    expect(fypzForm).toContain('$("#ykCode").val(data.ykCode)');
    const ksForm = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Dictionaries/KsFypzForm.cshtml',
    );
    expect(ksForm).toContain('url: "/Dictionaries/GetKsFypzFormJson"');
    expect(ksForm).toContain('$("#ksCode").val(data.ksCode)');

    const fypzRepo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysDispensingaConfigRepo.cs',
    );
    expect(fypzRepo).toContain(',b.yfbmmc as ykCode');
    expect(fypzRepo).toContain(',c.yfbmmc as yfCode');
    expect(fypzRepo).toContain('sql.Append(" or b.yfbmmc like @keyword");');
    expect(fypzRepo).toContain('sql.Append(" or c.yfbmmc like @keyword");');
    const ksRepo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysYpksfypzEntityRepo.cs',
    );
    expect(ksRepo).toContain(',b.yfbmmc as yfCode');
    expect(ksRepo).toContain(',c.Name as ksCode');
    expect(ksRepo).toContain('sql.Append(" or b.yfbmmc like @keyword");');
    expect(ksRepo).not.toContain('c.Name like @keyword');

    const dictApi = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/DictionariesController.cs',
    );
    expect(dictApi).toContain('resp.data = _fypzRepo.FindEntity(p => p.Id == req.keyValue);');
    expect(dictApi).toContain('resp.data = _ksFypzRepo.FindEntity(p => p.Id == req.keyValue);');
    expect(dictApi).toContain('if (!IsYfbmCode(req.OrganizeId, dto.ykCode))');
    expect(dictApi).toContain('if (!IsDepartmentCode(req.OrganizeId, dto.ksCode))');
  });
});
