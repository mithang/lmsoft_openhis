import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1435: wire 2 panel còn thiếu trên phat-thuoc-noi-tru (allowlist đã có,
 * write:true, nhưng 0 FE panel — gap verify dot-1400).
 *
 * 1. KcApplyNoReturnDrugsConfirm: trang gốc DeptMedicineApplyReturn (Trả
 *    thuốc khoa) nút F3 "Xác nhận" POST { Sqd: ThisbrCode }; controller gốc
 *    KcApplyNoReturnDrugsConfirm(string Sqd) lấy kho từ
 *    Constants.CurrentYfbm.yfbmCode (phiên). API port WriteRequest đọc
 *    req.Sqd + req.yfbmCode -> FE gửi Sqd (không phải SqdArr của
 *    ApplyNoSend/ApplyNoReturn) + select yfbmCode bắt buộc như dot-1400.
 * 2. ExecuteReturnDrug V1 chưa bị V2 thay thế: RepercussionIndex() mặc định
 *    trả View("RepercussionIndex2019") gọi ExecuteReturnDrug(tyParam[]);
 *    bản 2021 là action riêng RepercussionIndex2021 gọi V2. Contract khác:
 *    tymx 2019 kèm applyNo/zyh/sl/zhyz/zsm/sfcl, KHÔNG zytyapplyno (trường
 *    bắt buộc của V2); V1 đồng bộ phí SyncPatFee theo zyh sau khi trả.
 *    Placeholder V2 cũ thiếu sl/zhyz/zytyapplyno (copy theo sẽ luôn bị lọc
 *    effectiveLs rỗng -> lỗi) nên sửa placeholder V2 đúng tymx 2021.
 * Cả hai panel đều có confirmText trước khi ghi như gốc ($.modalConfirm).
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readApi = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers', rel), 'utf8');
const readWeb = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.Web', rel), 'utf8');

/** Đoạn config của một panel: từ endpoint tới StockActionPanel kế tiếp. */
function panelSegment(page: string, endpoint: string): string {
  const start = page.indexOf(`endpoint: '/api/HospitalizationPharmacy/${endpoint}'`);
  expect(start, endpoint).toBeGreaterThan(-1);
  const next = page.indexOf('StockActionPanel', start + 10);
  return page.slice(start, next > -1 ? next : undefined);
}

describe('dot-1435 PDS panel trả thuốc còn thiếu', () => {
  it('KcApplyNoReturnDrugsConfirm: panel gửi Sqd + yfbmCode, có confirm, đúng gốc/API/allowlist', () => {
    const page = readApp('src/app/phat-thuoc-noi-tru/page.tsx');
    expect(page.match(/KcApplyNoReturnDrugsConfirm'/g)).toHaveLength(1);
    const seg = panelSegment(page, 'KcApplyNoReturnDrugsConfirm');
    expect(seg).toContain("{ name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true");
    expect(seg).toContain("{ name: 'Sqd', label: 'Số đơn xin trả thuốc khoa', required: true }");
    expect(seg).not.toContain('SqdArr');
    expect(seg).toContain('confirmText:');
    expect(seg).toContain('tồn kho');

    // Gốc: F3 trang Trả thuốc khoa gửi Sqd; controller lấy kho từ phiên.
    const view = readWeb('Views/HospitalizationPharmacy/DeptMedicineApplyReturn.cshtml');
    expect(view).toContain('url: "/HospitalizationPharmacy/KcApplyNoReturnDrugsConfirm"');
    expect(view).toContain('Sqd: ThisbrCode');
    const web = readWeb('Controllers/HospitalizationPharmacyController.cs');
    expect(web).toContain('public IActionResult KcApplyNoReturnDrugsConfirm(string Sqd)');
    expect(web).toContain('KcApplyNoReturnDrugs(Sqd, OperatorProvider.GetCurrent().UserCode, Constants.CurrentYfbm.yfbmCode, OrganizeId)');

    // API port + allowlist sẵn sàng, không cần sửa backend.
    const api = readApi('HospitalizationPharmacyController.cs');
    // dot-1990: backend siết RequireApplyNos(req.Sqd) + chỉ 1 đơn/lần,
    // gọi service bằng sqds[0] thay req.Sqd thẳng.
    expect(api).toContain('var sqds = RequireApplyNos(req.Sqd,');
    expect(api).toContain('ThrowIfError(_disp.KcApplyNoReturnDrugs(sqds[0], req.UserCode,');
    expect(api).toContain('req.yfbmCode, req.OrganizeId));');
    expect(readApp('src/lib/pds-parity-allowlist.ts')).toContain(
      "{ path: '/api/HospitalizationPharmacy/KcApplyNoReturnDrugsConfirm', write: true }",
    );
  });

  it('ExecuteReturnDrug V1 còn caller gốc mặc định 2019, panel đúng contract V1 (zyh, không zytyapplyno)', () => {
    const web = readWeb('Controllers/HospitalizationPharmacyController.cs');
    // V1 chưa bị thay thế: route mặc định vẫn view 2019, 2021 là action riêng.
    expect(web).toContain('return View("RepercussionIndex2019");');
    expect(web).toContain('public IActionResult RepercussionIndex2021()');
    expect(web).toContain('public IActionResult ExecuteReturnDrug(tyParam[] tyParams)');
    expect(web).toContain('_dispensingDmnService.SyncPatFee(OrganizeId, zyhs, 1);');
    const view2019 = readWeb('Views/HospitalizationPharmacy/RepercussionIndex2019.cshtml');
    expect(view2019).toContain('url: "/HospitalizationPharmacy/ExecuteReturnDrug"');
    expect(view2019).toContain('"applyNo": rowData.applyNo');
    expect(view2019).toContain('"zyh": rowData.zyh');
    expect(view2019).not.toContain('zytyapplyno');

    const page = readApp('src/app/phat-thuoc-noi-tru/page.tsx');
    // Endpoint V1 nguyên văn (dấu nháy đóng phân biệt với V2), đúng 1 panel mỗi bản.
    expect(page.match(/ExecuteReturnDrug'/g)).toHaveLength(1);
    expect(page.match(/ExecuteReturnDrugV2'/g)).toHaveLength(1);
    const seg = panelSegment(page, 'ExecuteReturnDrug');
    expect(seg).toContain("{ name: 'yfbmCode', label: 'Kho / nhà thuốc', type: 'select', required: true");
    expect(seg).toContain("{ name: 'tyParams', label: 'Chi tiết thuốc trả', type: 'json', required: true");
    expect(seg).toContain('confirmText:');
    for (const field of ['"applyNo"', '"yzId"', '"zxId"', '"ypCode"', '"ph"', '"pc"', '"sl":1', '"zhyz":1', '"zyh"', '"zsm"', '"sfcl":2']) {
      expect(seg, field).toContain(field);
    }
    expect(seg).not.toContain('zytyapplyno');

    const api = readApi('HospitalizationPharmacyController.cs');
    expect(api).toContain('public tyParam[] tyParams { get; set; }');
    expect(api).toContain('_resourcesOperateApp.HospitalizatiionReturnMedicine(');
    expect(api).toContain('_dispensing.SyncPatFee(req.OrganizeId, zyhs, 1);');
    expect(readApp('src/lib/pds-parity-allowlist.ts')).toContain(
      "{ path: '/api/HospitalizationPharmacy/ExecuteReturnDrug', write: true }",
    );
  });

  it('placeholder V2 đúng contract 2021 (zytyapplyno + sl/zhyz), không lẫn zyh của V1', () => {
    const page = readApp('src/app/phat-thuoc-noi-tru/page.tsx');
    const seg = panelSegment(page, 'ExecuteReturnDrugV2');
    for (const field of ['"applyNo"', '"sl":1', '"zhyz":1', '"zytyapplyno"', '"zsm"', '"sfcl":2']) {
      expect(seg, field).toContain(field);
    }
    expect(seg).not.toContain('"zyh"');
    const view2021 = readWeb('Views/HospitalizationPharmacy/RepercussionIndex2021.cshtml');
    expect(view2021).toContain('url: "/HospitalizationPharmacy/ExecuteReturnDrugV2"');
    expect(view2021).toContain('"zytyapplyno": $("#selzytyapplyno").val()');
  });
});
