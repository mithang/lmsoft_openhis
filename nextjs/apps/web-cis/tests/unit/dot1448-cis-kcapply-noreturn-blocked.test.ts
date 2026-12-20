import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CIS_WRITE_ACTIONS, findCisWriteAction } from '../../src/lib/cis-write';

/**
 * dot-1448 BLOCKED — KcApplyNoReturnDrugs KHÔNG phải action/view CIS.
 *
 * Bằng chứng gốc (cây 2df192261, git grep "KcApplyNoReturnDrugs" trong
 * Newtouch.HIS.CIS/** và nextjs/apps/web-cis/** đều rỗng):
 * - Action gốc ở PDS Web: HospitalizationPharmacyController.cs:408
 *   KcApplyNoReturnDrugs(string Sqd) — "Trả lại đơn xin tồn kho khoa",
 *   gửi {OrganizeId, SqdArray: Sqd, UserCode: OperatorProvider
 *   .GetCurrent().UserId} (:411-418) sang CIS API liên dịch vụ
 *   /api/Hospitalized/UpdateReturnApplyNoStatus.
 * - View gốc PDS DeptMedicineApplyReturn.cshtml:86 nút F6 "Trả lại",
 *   newtouch_event_f6 (:222-233) modalConfirm "Bạn có chắc muốn trả
 *   lại đơn đăng ký đã chọn không?" rồi POST {Sqd: ThisbrCode} —
 *   ThisbrCode là số đơn xin trên cây đơn xin trả thuốc (:149).
 *   Actor gốc là dược PDS trả lại đơn xin của khoa, không phải
 *   bác sĩ/điều dưỡng CIS tự trả lại đơn của mình.
 * - CIS.API HospitalizedBusinessController.cs:72
 *   UpdateReturnApplyNoStatus là endpoint liên dịch vụ cho PDS gọi
 *   (gate SelectKcthApplyNoStatus thzt='1' rồi update shzt=5),
 *   không có CIS Web action/view nào gọi nó.
 * - Allowlist sẵn có nằm phía PDS: pds-parity-allowlist.ts:221
 *   { path: '/api/HospitalizationPharmacy/KcApplyNoReturnDrugs',
 *   write: true } — đúng residual dot-1435 ("allowlist đã có",
 *   panel cần vòng riêng phía PDS, lưu ý giới hạn token CIS #106).
 *
 * Vì vậy KHÔNG mở panel/write này trong web-cis: thêm entry
 * cis-write gọi IDeptMedicineApplyNoDmnService.UpdateReturnApplyNoStatus
 * qua Invoke sẽ (1) mở write mới ngoài pattern parity (không có
 * action CIS gốc), (2) trao quyền trả lại đơn xin tồn kho khoa cho
 * người dùng CIS thay dược PDS, (3) lệch identity audit — Bind
 * CisController điền UserCode=EffAccount, gốc gửi UserId — và
 * (4) vòng qua giới hạn token CIS #106/F-API-01 chưa được quyết.
 *
 * Test này khóa trạng thái BLOCKED: web-cis không lộ action/endpoint
 * trên. Khi controller giao lại đúng vòng PDS (panel trên
 * phat-thuoc-noi-tru, field Sqd bắt buộc, không yfbmCode,
 * confirmText như F6 gốc) test này vẫn đúng nguyên văn. Chỉ sửa/xóa
 * test khi có quyết định ghi rõ mở panel phía CIS.
 */

function srcFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? srcFiles(path) : [path];
  });
}

describe('dot-1448 KcApplyNoReturnDrugs BLOCKED phía CIS (gốc PDS F6)', () => {
  it('cis-write allowlist không có action KcApplyNoReturnDrugs/UpdateReturnApplyNoStatus ở bất kỳ slug nào', () => {
    for (const [slug, actions] of Object.entries(CIS_WRITE_ACTIONS)) {
      for (const action of actions) {
        expect(action.action, slug).not.toBe('KcApplyNoReturnDrugs');
        expect(action.action, slug).not.toBe('UpdateReturnApplyNoStatus');
        expect(action.method, slug).not.toBe('UpdateReturnApplyNoStatus');
        expect(action.service, slug).not.toBe('IDeptMedicineApplyNoDmnService');
      }
      expect(findCisWriteAction(slug, 'KcApplyNoReturnDrugs')).toBeNull();
      expect(findCisWriteAction(slug, 'UpdateReturnApplyNoStatus')).toBeNull();
    }
  });

  it('toàn bộ src web-cis không nhắc endpoint/service trả lại đơn xin tồn kho khoa', () => {
    const files = srcFiles(join(__dirname, '../../src'));
    expect(files.length).toBeGreaterThan(50);
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      expect(text, file).not.toContain('KcApplyNoReturnDrugs');
      expect(text, file).not.toContain('UpdateReturnApplyNoStatus');
      expect(text, file).not.toContain('IDeptMedicineApplyNoDmnService');
    }
  });
});
