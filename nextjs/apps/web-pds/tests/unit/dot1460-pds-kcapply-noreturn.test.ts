import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1460: panel KcApplyNoReturnDrugs đúng phía PDS (spec dot-1448).
 * Gốc DeptMedicineApplyReturn F6 "Trả lại" confirm
 * 'Bạn có chắc muốn trả lại đơn đăng ký đã chọn không?' POST
 * { Sqd: ThisbrCode }; controller gốc KcApplyNoReturnDrugs(string Sqd)
 * gửi OrganizeId/SqdArray=Sqd/UserCode=UserId sang CIS
 * UpdateReturnApplyNoStatus (gate thzt='1' -> shzt=5). Panel chỉ gửi
 * Sqd bắt buộc — không yfbmCode (khác F3 KcApplyNoReturnDrugsConfirm
 * dot-1435 nhận thuốc vào tồn kho khoa), không SqdArr (khác
 * ApplyNoReturnDrugs), identity/org từ session/BFF. Allowlist
 * write:true đã có sẵn, không mở write mới. Giới hạn token #106 chưa
 * quyết: note trung thực, không tự quyết token/F-API-01.
 *
 * Kèm fix-forward conditional verify dot-1443 (cùng commit):
 * mua-thuoc ddzt:-1 -> 0 (repo chỉ bỏ lọc khi ddzt==0, -1 lọc
 * ddzt=-1 không bao giờ có dòng) + note đúng; don-hang thêm djh:''
 * (gốc luôn gửi rỗng, null làm SQL LIKE rỗng); cap-phat-khoa thêm
 * ffzt:'-1' (API chỉ map ''->'-1', null lọt AND ffzt=@ffzt);
 * ParityPanel.remove() setNotice('') đầu hàm để notice xanh cũ
 * không hiện cùng error mới.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../..', rel), 'utf8');

function panelSegment(page: string, endpoint: string): string {
  const start = page.indexOf(`endpoint: '/api/HospitalizationPharmacy/${endpoint}'`);
  expect(start, endpoint).toBeGreaterThan(-1);
  const next = page.indexOf('StockActionPanel', start + 10);
  return page.slice(start, next > -1 ? next : undefined);
}

describe('dot-1460 PDS panel KcApplyNoReturnDrugs (F6 Trả lại)', () => {
  it('panel chỉ gửi Sqd bắt buộc, confirm F6 gốc, note token trung thực, phân biệt Confirm dot-1435', () => {
    const page = readApp('src/app/phat-thuoc-noi-tru/page.tsx');
    expect(page.match(/KcApplyNoReturnDrugs'/g)).toHaveLength(1);
    expect(page.match(/KcApplyNoReturnDrugsConfirm'/g)).toHaveLength(1);
    const seg = panelSegment(page, 'KcApplyNoReturnDrugs');
    expect(seg).toContain(
      "confirmText: 'Bạn có chắc muốn trả lại đơn đăng ký đã chọn không?'",
    );
    expect(seg).toContain(
      "fields: [{ name: 'Sqd', label: 'Số đơn xin trả thuốc khoa', required: true }]",
    );
    for (const forbidden of ['yfbmCode', 'SqdArr', 'OrganizeId', 'UserCode', 'userId']) {
      expect(seg, forbidden).not.toContain(forbidden);
    }
    expect(seg).toContain('Khác nút Xác nhận ở trên');
    expect(seg).toContain('gọi CIS API bằng mã truy cập phiên');
    expect(seg).toContain('nếu CIS từ chối, lỗi hiện nguyên văn');
    // Panel Confirm dot-1435 vẫn giữ yfbmCode + Sqd (không bị lẫn).
    const confirmSeg = panelSegment(page, 'KcApplyNoReturnDrugsConfirm');
    expect(confirmSeg).toContain("{ name: 'yfbmCode'");
    expect(confirmSeg).toContain("{ name: 'Sqd', label: 'Số đơn xin trả thuốc khoa', required: true }");
  });

  it('đúng gốc view/controller/API/CIS gate + allowlist write:true sẵn', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/HospitalizationPharmacy/DeptMedicineApplyReturn.cshtml',
    );
    expect(view).toContain('function newtouch_event_f6()');
    expect(view).toContain(
      '$.modalConfirm("Bạn có chắc muốn trả lại đơn đăng ký đã chọn không?"',
    );
    expect(view).toContain('url: "/HospitalizationPharmacy/KcApplyNoReturnDrugs"');
    expect(view).toContain('Sqd: ThisbrCode');

    const web = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Controllers/HospitalizationPharmacyController.cs',
    );
    expect(web).toContain('public IActionResult KcApplyNoReturnDrugs(string Sqd)');
    expect(web).toContain('SqdArray = Sqd');
    expect(web).toContain('UserCode = OperatorProvider.GetCurrent().UserId');
    expect(web).toContain('"/api/Hospitalized/UpdateReturnApplyNoStatus"');

    const api = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/HospitalizationPharmacyController.cs',
    );
    // dot-1990: backend siết RequireApplyNos(req.Sqd) + chỉ 1 đơn/lần,
    // UpdateApplyNoStatus nhận sqds[0] thay req.Sqd thẳng.
    expect(api).toContain('var sqds = RequireApplyNos(req.Sqd,');
    expect(api).toContain(
      'UpdateApplyNoStatus(req, sqds[0],\n                    "/api/Hospitalized/UpdateReturnApplyNoStatus");',
    );
    expect(readApp('src/lib/pds-parity-allowlist.ts')).toContain(
      "{ path: '/api/HospitalizationPharmacy/KcApplyNoReturnDrugs', write: true }",
    );

    const cis = readRepo(
      'Newtouch.HIS.CIS/Newtouch.CIS.Infrastructure/DomainServices/Inpatient/DeptMedicineApplyNoDmnService.cs',
    );
    expect(cis).toContain('if (thzt != "1")');
    expect(cis).toContain('set shzt=5');
  });

  it('fix-forward dot-1443: listParams mua-thuoc/don-hang/cap-phat-khoa đúng contract gốc/API', () => {
    const mua = readApp('src/app/mua-thuoc/page.tsx');
    // dot-1622: kssj/jssj filter date, ddzt 0 giữ trong listParams.
    expect(mua).toContain('listParams: { ddzt: 0 }');
    expect(mua).toContain("defaultValue: '2020-01-01'");
    expect(mua).not.toContain('ddzt: -1');
    expect(mua).toContain('đơn mua mọi trạng thái trong khoảng ngày lọc');
    expect(mua).not.toContain('bảng trống là dữ liệu thật');
    expect(
      readRepo(
        'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PurchaseRepo.cs',
      ),
    ).toContain('if (ddzt != 0)');

    const don = readApp('src/app/don-hang/page.tsx');
    // dot-1641: ffzt/ngày filter gốc ApplyOutStock thay listParams hardcode.
    expect(don).toContain(
      "{ name: 'ffzt', label: 'Trạng thái phát thuốc', numeric: true, defaultValue: '-1'",
    );
    expect(don).not.toContain("listParams: { ffzt: -1");

    const cap = readApp('src/app/cap-phat-khoa/page.tsx');
    // dot-1622: filter gốc ApplyDelivery thay listParams hardcode.
    // dot-1630: mặc định ngày -31..hôm nay clearable, ffzt mặc định
    // '0' (ToDescSelectList selectedValue None gốc).
    expect(cap).toContain("{ name: 'txtStartDate', label: 'Từ ngày', type: 'date', defaultValue: startDate, clearable: true }");
    expect(cap).toContain("{ name: 'ffzt', label: 'Trạng thái phát thuốc', defaultValue: '0'");
    expect(
      readRepo('Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/DrugStorageController.cs'),
    ).toContain('var ffzt = req.ffzt == "" ? "-1" : req.ffzt;');
  });

  it('fix-forward dot-1443: ParityPanel.remove() xóa notice cũ trước khi gọi xóa', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    const start = panel.indexOf('async function remove(row: Row)');
    expect(start).toBeGreaterThan(-1);
    const seg = panel.slice(start, panel.indexOf('const columns', start));
    const noticeIdx = seg.indexOf("setNotice('');");
    const errorIdx = seg.indexOf("setError('');");
    const callIdx = seg.indexOf('callParity(config.deleteEndpoint');
    expect(noticeIdx).toBeGreaterThan(-1);
    expect(noticeIdx).toBeLessThan(errorIdx);
    expect(noticeIdx).toBeLessThan(callIdx);
    // Notice thành công vẫn set sau khi xóa xong.
    expect(seg).toContain("setNotice(config.deleteNotice ?? 'Đã xóa.');");
  });
});
