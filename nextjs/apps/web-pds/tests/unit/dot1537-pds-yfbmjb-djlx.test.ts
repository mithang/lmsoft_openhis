import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1537: đóng residual dot-1518 — yfbmjb của kho đã chọn / djlx nhà
 * thuốc 3,4,6. Gốc: Constants.CurrentYfbm.yfbmjb là yjbmjb của kho hiện
 * tại (1 kho thuốc, 2 nhà thuốc; GetYfbmListByUserId CONVERT yjbmjb as
 * yfbmjb), ReceiptApproval/SelectReceiptMainInfo from=approval chọn
 * djlx 3,4,6 nếu yfbmjb=2, còn lại 1,2,5. FE Next.js chỉ gửi yfbmCode
 * (PharmacyDepartmentList chỉ yfbmCode/yfbmmc) nên API trước đây nhận
 * yfbmjb trống và luôn nhóm kho thuốc. Backend nay tự tra yjbmjb theo
 * yfbmCode+OrganizeId bằng repo gốc GetYjbmjbByCode (V_S_xt_yfbm);
 * yfbmjb client chỉ fallback khi không tra được — client không lái
 * được nhóm djlx của kho thuộc tổ chức. Áp cả V1 (chung-tu-nhap-xuat)
 * và V2 (nhap-kho/tra-kho/tra-nha-cung-cap, gốc !=1 là nhà thuốc).
 * Không đụng: duyệt theo dòng, lọc pdh/fph/djlx, guard ghi đè UpdateFph
 * (validation gốc không có guard ghi đè — chỉ guard UI khi fph trống).
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../..', rel), 'utf8');

describe('dot-1537 PDS yfbmjb suy theo kho đã chọn -> djlx nhà thuốc 3,4,6', () => {
  it('bằng chứng gốc: CurrentYfbm.yfbmjb = yjbmjb (1 kho, 2 nhà thuốc), approval 3,4,6 vs 1,2,5', () => {
    const model = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Model/LoginUserCurrentYfbmModel.cs');
    expect(model).toContain('Cấp bộ phận nhà thuốc(1cấp Kho thuốc,2Nhà thuốc cấp)');
    expect(model).toContain('public string yfbmjb { get; set; }');
    const sysUser = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/SystemManage/SysUserExDmnService.cs');
    expect(sysUser).toContain('CONVERT(VARCHAR(4), b.yjbmjb) as yfbmjb');
    expect(sysUser).toContain('V_S_xt_yfbm b');
    const web = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.Web/Controllers/PharmacyDrugStorageController.cs');
    expect(web).toContain('var curYfbmjb = Constants.CurrentYfbm.yfbmjb;');
    expect(web).toContain('if (curYfbmjb == "2")');
    expect(web).toContain('allUseableDjlx = "3,4,6";');
    expect(web).toContain('allUseableDjlx = "1,2,5";');
    expect(web).toContain('allUseableDjlx = "3,4,5,6";');
    const view = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/ReceiptApproval.cshtml');
    expect(view).toContain('if (Constants.CurrentYfbm.yfbmjb == "2") //Nhà thuốc');
    expect(view).toContain('djlxItemStrs = "3,4,6";');
    expect(view).toContain('djlxItemStrs = "1,2,5";');
  });

  it('backend: ResolveYfbmjb tra repo gốc theo yfbmCode+OrganizeId, client chỉ fallback', () => {
    const api = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyDrugStorageController.cs');
    expect(api).toContain('private readonly ISysPharmacyDepartmentRepo _sysPharmacyDepartmentRepo;');
    expect(api).toContain('ISysPharmacyDepartmentRepo sysPharmacyDepartmentRepo)');
    expect(api).toContain('_sysPharmacyDepartmentRepo = sysPharmacyDepartmentRepo;');
    expect(api).toContain('private string ResolveYfbmjb(ReceiptGridRequest req)');
    expect(api).toContain(
      'return _sysPharmacyDepartmentRepo.GetYjbmjbByCode(req.yfbmCode, req.OrganizeId)\n                ?? req.yfbmjb;',
    );
    // Cả V1 và V2 dùng ResolveYfbmjb; không còn đọc thẳng req.yfbmjb làm curYfbmjb.
    expect(api.split('var curYfbmjb = ResolveYfbmjb(req);').length - 1).toBe(2);
    expect(api).not.toContain('var curYfbmjb = req.yfbmjb;');
    // Nhóm djlx gốc giữ nguyên hai action.
    expect(api).toContain('allUseableDjlx = "3,4,6";');
    expect(api).toContain('allUseableDjlx = "1,2,5";');
    expect(api).toContain('if (curYfbmjb != "1")//Nhà thuốc');
    // DI đã đăng ký sẵn từ trước — inject không cần sửa Program.cs.
    const program = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.API/Program.cs');
    expect(program).toContain(
      'AddSingleton<Newtouch.HIS.Domain.IRepository.ISysPharmacyDepartmentRepo, Newtouch.HIS.Repository.SysPharmacyDepartmentRepo>()',
    );
  });

  it('repo gốc GetYjbmjbByCode: V_S_xt_yfbm theo code+org, trống trả null (fallback an toàn)', () => {
    const repo = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysPharmacyDepartmentRepo.cs');
    expect(repo).toContain('public string GetYjbmjbByCode(string code, string orgId)');
    expect(repo).toContain('if (string.IsNullOrWhiteSpace(code) || string.IsNullOrWhiteSpace(orgId))');
    expect(repo).toContain('SELECT  CONVERT(VARCHAR(4), yjbmjb)');
    expect(repo).toContain('FROM NewtouchHIS_Base..V_S_xt_yfbm');
    expect(repo).toContain('WHERE   yfbmCode =@code');
    expect(repo).toContain('AND OrganizeId = @orgId');
    const iface = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/IRepository/PharmacyDrugStorage/ISysPharmacyDepartmentRepo.cs');
    expect(iface).toContain('string GetYjbmjbByCode(string code, string orgId);');
  });

  it('FE: trang chung-tu chỉ gửi yfbmCode, ghi nhóm djlx theo kho, hết residual 3,4,6 chưa hiện', () => {
    const page = readApp('src/app/chung-tu-nhap-xuat/page.tsx');
    expect(page).toContain("{ name: 'yfbmCode', label: 'Kho / nhà thuốc', ...YFBM_OPTIONS, defaultFirstOption: true }");
    expect(page).toContain('kho thuốc loại 1,2,5, nhà thuốc loại 3,4,6');
    expect(page).not.toContain('chứng từ nhà thuốc 3,4,6 chưa hiện');
    expect(page).not.toContain("name: 'yfbmjb'");
    // PharmacyDepartmentList vẫn chỉ yfbmCode/yfbmmc — FE không bịa yfbmjb.
    const sysUser = readRepo('Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/SystemManage/SysUserExDmnService.cs');
    expect(sysUser).toContain('select C.yfbmCode ,C.yfbmmc');
    const yfbm = readApp('src/lib/yfbm-options.ts');
    expect(yfbm).toContain("idField: 'yfbmCode'");
    expect(yfbm).not.toContain('yfbmjb');
  });
});
