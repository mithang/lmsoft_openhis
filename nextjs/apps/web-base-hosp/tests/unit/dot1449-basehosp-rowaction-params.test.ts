// dot-1449: rowAction params phai dung ten backend doc, khong mac dinh
// keyValue. Bang chung backend HOSP.API + goc HOSP.Web:
// - SysMedicineFormulation_SubmitUsage: BaseController.Catalog.cs doc
//   P(r,"jxCode") + Require('Vui long chon dang bao che'), khong doc
//   keyValue; goc Index lay .jxCode, CorrelationUsage submitUsage?jxCode=.
//   Truoc day FE gui {keyValue:'jxId'} -> luon Fail Require (anh em bug
//   BaseWeb verify dot-1391).
// - Role_SubmitRoleUser: backend P(r,"roleId") + Require; goc
//   Role/Index submitRoleUser?roleId=keyValue, userIds csv prompt giu nguyen.
// - ReportManagement_ReportStopOrON: backend P(r,"ReportId") +
//   P(r,"ReportStatus"); goc ReportStop/ReportON(ismx) gui
//   {ReportId:ismx, ReportStatus:"0"/"1"} (chi dong chi tiet ismx!='0').
// - SysMedicineAuthorityRelation_UpdateAuthority: backend Require
//   P(r,"gh") + AuthorityList; goc Form UpdateAuthority?gh= + postData
//   AuthorityList csv (rong = xoa het, label prompt ghi ro).
// Audit mau dung giu nguyen (backend co fallback keyValue/Key(r)):
// SysChargeItem_UpdateZt PInt(sfxmId,keyValue), ChargeCategory_UpdateZt
// PInt(dlId,keyValue), Department_UpdateYbUpload Key(id,keyValue),
// User_/Application_ Key(r)=keyValue|id, ModuleButton_ prompt keyValue.
// Residual khong khoa o day: CommonLibrary_Sync toolbar chua gui
// Type+idList (can chon nhieu, prompt don khong du) — ghi report dot-1449.
// Fix-forward conditional dot-1441: comment ItemsDataByType khong chua
// cum bi test dot1441:107 assert not.toContain tren toan source.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const page = (rel: string) =>
  readFileSync(join(appRoot, 'src/app', rel, 'page.tsx'), 'utf8');

describe('dot-1449 rowAction params dung ten backend', () => {
  it('dang-bao-che: dot-2411 panel cay GetDosageTree jxCode dong, bo prompt yfCode', () => {
    const src = page('du-lieu-co-ban/dang-bao-che');
    // dot-2411: prompt go tay 1 ma yfCode (ghi de toan bo lien he)
    // thay bang panel checkbox CorrelationUsage goc; payload
    // SubmitUsage {jxCode, yfCode csv} khoa o dot2411 test.
    expect(src).toContain('medicineDosageTree: true');
    expect(src).not.toContain('promptField');
    expect(src).not.toContain("params: { keyValue: 'jxId' }");
    // idField/form van jxId (GetFormJson/submitForm goc dung keyValue=jxId)
    expect(src).toContain("idField: 'jxId'");
  });

  it('vai-tro: roleId tu Id, userIds giu nguyen (dot-2414 RoleClient rieng)', () => {
    const src = page('to-chuc/vai-tro');
    expect(src).toContain('RoleClient');
    const client = readFileSync(
      join(appRoot, 'src/app/to-chuc/vai-tro/RoleClient.tsx'),
      'utf8',
    );
    // dot-2559: payload qua buildRoleSubmitPayload + lib/role-users
    // gui action Role_SubmitRoleUser {roleId, userList}.
    expect(client).toContain('buildRoleSubmitPayload(');
    const lib = readFileSync(join(appRoot, 'src/lib/role-users.ts'), 'utf8');
    expect(lib).toContain("action: 'Role_SubmitRoleUser', roleId: id, userList");
    expect(client).not.toContain('keyValue: assignRole.Id');
  });

  it('bao-cao: ReportId tu ismx + ReportStatus co dinh 1/0 (dot-1494 bo prompt, dot-2401 ReportClient)', () => {
    const src = page('he-thong/bao-cao');
    expect(src).toContain('ReportClient');
    expect(src).not.toContain('promptField');
    expect(src).not.toContain("params: { keyValue: 'Id' }");
    // Payload Bat/Vo hieu {ReportId:ismx, ReportStatus:'1'/'0'} khoa
    // bang mock fetch o dot2401-basehosp-report.test.ts.
  });

  it('quan-he-uy-quyen-thuoc: dot-1501 bo prompt, gan quyen cay checkbox gh/AuthorityList', () => {
    const src = page('thanh-toan/quan-he-uy-quyen-thuoc');
    // dot-1501 thay prompt csv GUID raw bang assignment cay goc
    // (GetAuthorityList {gh} -> UpdateAuthority {gh, AuthorityList csv}
    // trong BaseCrudClient, khoa chi tiet o dot1501 test).
    expect(src).toContain('medicineAuthorityAssignment: true');
    expect(src).not.toContain('promptField');
    expect(src).not.toContain("params: { keyValue: 'Id' }");
  });

  it('audit mau dung: keyValue/id co fallback backend thi giu nguyen', () => {
    expect(page('du-lieu-co-ban/danh-muc-thu-phi')).toContain(
      "action: 'SysChargeItem_UpdateZt', params: { keyValue: 'sfxmId', zt: '=1' }",
    );
    expect(page('thanh-toan/phan-loai-phi')).toContain(
      "action: 'ChargeCategory_UpdateZt', params: { keyValue: 'dlId', zt: '=1' }",
    );
    expect(page('to-chuc/khoa-phong')).toContain(
      "action: 'Department_UpdateYbUpload', params: { id: 'Id' }",
    );
    expect(page('to-chuc/nguoi-dung')).toContain(
      "action: 'User_DisabledAccount', params: { keyValue: 'Id' }",
    );
    // dot-2559: AuthAll o ApplicationOrganizeAuth rieng, action theo
    // trang thai all/cancel, khong rowAction params keyValue cu.
    const appAuth = readFileSync(
      join(appRoot, 'src/app/to-chuc/ung-dung/ApplicationOrganizeAuth.tsx'),
      'utf8',
    );
    expect(appAuth).toContain(
      "action: all ? 'Application_AuthAllOrganize' : 'Application_AuthCancelAllOrganize'",
    );
    // dot-2400: nut-chuc-nang bỏ prompt nhập tay keyValue, AuthAll đi
    // từ dòng nút đã chọn trong ModuleButtonClient (keyValue=Id nút).
    expect(page('to-chuc/nut-chuc-nang')).not.toContain('promptField');
    const mbClient = readFileSync(
      join(appRoot, 'src/app/to-chuc/nut-chuc-nang/module-button.ts'),
      'utf8',
    );
    expect(mbClient).toContain("'ModuleButton_AuthAllOrganize'");
    expect(mbClient).toContain('keyValue: requireId(keyValue)');
    expect(page('to-chuc/du-an')).toContain("formActionParams: { kmdm: 'id' }");
  });

  it('fix-forward dot-1441: comment ItemsDataByType sach cum bi assert', () => {
    const src = readFileSync(
      join(appRoot, 'src/components/ItemsDataByType.tsx'),
      'utf8',
    );
    expect(src).not.toContain('Tất cả');
    expect(src).toContain('không có lựa chọn');
    expect(src).toContain('mặc định — gốc không có, lưới chưa chọn là trống');
  });
});
