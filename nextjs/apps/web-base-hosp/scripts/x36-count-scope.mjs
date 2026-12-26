#!/usr/bin/env node
/**
 * dot-2839 (review151 X-36, slice3): đối chiếu count DB cùng phạm vi
 * cho họ danh mục web-base-hosp, dùng bản đồ phạm vi dot-2836.
 *
 * Registry dưới đây khóa mapping nhãn "Tổng N" ↔ query scope cho
 * 24/58 action paged (28 dòng phạm vi; Diagnosis/Frequency/
 * ChargeCategory có 2 phạm vi theo chỗ gọi trang org / tab thư viện
 * chung '*', User có 2 phạm vi theo nhánh top-org/org-con của
 * SysUserDmnService — dot-2844): ret Paged = nhãn đọc records của query phân trang,
 * full-list = nhãn đọc độ dài mảng trần (BFF records=rows.length);
 * where = lọc nội bộ service/repo thật khi keyword rỗng + zt mặc
 * định client (kể cả LIKE '%%' loại dòng NULL hết cột tìm kiếm ở họ
 * không có nhánh keyword-rỗng). Anchor là snippet source thật: lệch
 * source/registry là đỏ (script mặc định + lock test dot2839).
 *
 * Chạy:
 *   node scripts/x36-count-scope.mjs            # kiểm anchor + tóm tắt
 *   node scripts/x36-count-scope.mjs --sql --org <OrganizeId phiên>
 *       # in SQL SELECT-only đếm raw vs scope; chạy qua wrapper đọc
 *       # DB của môi trường (vd rs2-sql.sh -d NewtouchHIS_Base -i file)
 * Script không tự kết nối DB, không login, không ghi gì.
 * measuredR151 = snapshot đo 2026-12-27 org demo DY (CategoryCode
 * Hospital nên cổng IsMedicalOrganize qua) qua rs2-sql.sh SELECT-only;
 * DB đổi thì đo lại và cập nhật registry + doc cùng lúc.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = join(appRoot, '..', '..', '..');
const INFRA = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure';
const API = 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers';

export const COUNT_SCOPE_ROWS = [
  { action: 'SysNation_GetGridJson', scope: 'none', caller: 'trang dân tộc', ret: 'full-list', org: 'none', table: 'xt_mz', from: 'xt_mz', where: '1=1', anchors: [[`${INFRA}/Repository/SystemManage/SysNationRepo.cs`, 'select * from xt_mz(nolock) where 1 = 1']], measuredR151: { raw: 71, scoped: 71 } },
  { action: 'SysNationality_GetGridJson', scope: 'none', caller: 'trang quốc tịch', ret: 'full-list', org: 'none', table: 'xt_gj', from: 'xt_gj', where: '1=1', anchors: [[`${INFRA}/Repository/SystemManage/SysNationalityRepo.cs`, 'select * from xt_gj(nolock) where 1 = 1']], measuredR151: { raw: 262, scoped: 262 } },
  { action: 'SysGlobalConfig_GetGridJson', scope: 'none', caller: 'trang cấu hình toàn cục', ret: 'full-list', org: 'none', table: 'Sys_GlobalConfig', from: 'Sys_GlobalConfig', where: '1=1', anchors: [[`${INFRA}/Repository/SystemManage/SysGlobalConfigRepo.cs`, 'select * from Sys_GlobalConfig(nolock) where 1 = 1']], measuredR151: { raw: 0, scoped: 0 } },
  { action: 'Duty_GetGridJson', scope: 'none', caller: 'trang chức vụ', ret: 'full-list', org: 'none', table: 'Sys_Duty', from: 'Sys_Duty', where: '1=1', anchors: [[`${INFRA}/Repository/SystemManage/SysDutyRepo.cs`, 'select * from Sys_Duty(nolock) where 1 = 1']], measuredR151: { raw: 18, scoped: 18 } },
  { action: 'Application_GetGridJson', scope: 'none', caller: 'trang ứng dụng', ret: 'full-list', org: 'none', table: 'Sys_Application', from: 'Sys_Application', where: '1=1', anchors: [[`${INFRA}/Repository/SystemManage/SysApplicationRepo.cs`, 'return this.IQueryable().ToList();'], [`${INFRA}/Domain/Entity/SystemManage/SysApplicationEntity.cs`, '[SugarTable("Sys_Application")]']], measuredR151: { raw: 4, scoped: 4 } },
  { action: 'SysMedicineUnit_GetGridJson', scope: 'none', caller: 'trang đơn vị thuốc', ret: 'full-list', org: 'none', table: 'xt_ypdw', from: 'xt_ypdw', where: "(ypdwCode LIKE '%%' OR ypdwmc LIKE '%%')", anchors: [[`${INFRA}/Repository/PharmacyDrugStorage/SysMedicineUnitRepo.cs`, '(ypdwCode like @searchKeyword or ypdwmc like @searchKeyword)']], measuredR151: { raw: 87, scoped: 87 } },
  { action: 'SysMedicineClassification_GetGridJson', scope: 'none-zt1', caller: 'trang phân loại thuốc (repo ép zt=1)', ret: 'Paged', org: 'none', table: 'xt_ypfl', from: 'xt_ypfl', where: "zt='1' AND (ypflCode LIKE '%%' OR ypflmc LIKE '%%' OR py LIKE '%%')", anchors: [[`${INFRA}/Repository/PharmacyDrugStorage/SysMedicineClassificationRepo.cs`, "select * from xt_ypfl(nolock) where zt='1'"]], measuredR151: { raw: 115, scoped: 115 } },
  { action: 'SysMedicineStorageIOMode_GetGridJson', scope: 'none', caller: 'trang phương thức nhập/xuất thuốc', ret: 'full-list', org: 'none', table: 'xt_ypcrkfs', from: 'xt_ypcrkfs', where: '1=1', anchors: [[`${INFRA}/Repository/PharmacyDrugStorage/SysMedicineStorageIOModeRepo.cs`, 'select * from xt_ypcrkfs(nolock) where 1 = 1']], measuredR151: { raw: 11, scoped: 11 } },
  { action: 'SysMedicineUsage_GetGridJson', scope: 'none', caller: 'trang cách dùng thuốc', ret: 'Paged', org: 'none', table: 'xt_ypyf', from: 'xt_ypyf', where: '1=1', anchors: [[`${INFRA}/Repository/PharmacyDrugStorage/SysMedicineUsageRepo.cs`, 'select * from xt_ypyf(nolock) where  1=1']], measuredR151: { raw: 43, scoped: 43 } },
  { action: 'SysMedicineFormulation_GetGridJson', scope: 'none-zt1', caller: 'trang dạng bào chế (repo ép zt=1)', ret: 'Paged', org: 'none', table: 'xt_ypjx', from: 'xt_ypjx', where: "zt='1' AND (jxCode LIKE '%%' OR jxmc LIKE '%%' OR py LIKE '%%')", anchors: [[`${INFRA}/Repository/PharmacyDrugStorage/SysMedicineFormulationRepo.cs`, "select * from xt_ypjx(nolock) where zt='1'"]], measuredR151: { raw: 35, scoped: 35 } },
  { action: 'ProductType_GetTypeGridJson', scope: 'none', caller: 'trang loại sản phẩm (cây, đếm node)', ret: 'full-list', org: 'none', table: 'wz_type', from: 'wz_type', where: '1=1', anchors: [[`${API}/BaseController.RehabProduct.cs`, 'Svc<IWzTypeRepo>().IQueryable().ToList()'], [`${INFRA}/Domain/Entity/Product/WzTypeEntity.cs`, '[SugarTable("wz_type")]']], measuredR151: { raw: 27, scoped: 27 } },
  { action: 'ProductUnit_GetUnitGridJson', scope: 'none', caller: 'trang đơn vị sản phẩm', ret: 'Paged', org: 'none', table: 'wz_unit', from: 'wz_unit', where: '1=1', anchors: [[`${API}/BaseController.RehabProduct.cs`, 'p => "" == keyWord || p.name.Contains(keyWord.Trim()), pagination'], [`${INFRA}/Domain/Entity/Product/WzUnitEntity.cs`, '[SugarTable("wz_unit")]']], measuredR151: { raw: 48, scoped: 48 } },
  { action: 'ProductCrkfs_GetCrkfsGridJson', scope: 'none', caller: 'trang phương thức nhập/xuất kho', ret: 'Paged', org: 'none', table: 'wz_crkfs', from: 'wz_crkfs', where: '1=1', anchors: [[`${API}/BaseController.RehabProduct.cs`, 'p => "" == keyWord || p.crkfsmc.Contains(keyWord.Trim()), pagination'], [`${INFRA}/Domain/Entity/Product/WzCrkfsEntity.cs`, '[SugarTable("wz_crkfs")]']], measuredR151: { raw: 7, scoped: 7 } },
  { action: 'SysDiagnosis_GetGridJson', scope: 'org+star', caller: 'trang chẩn đoán (org phiên + dùng chung, cổng y tế)', ret: 'Paged', org: 'ScopeOrg', table: 'xt_zd', from: 'xt_zd', where: "(OrganizeId='*' OR OrganizeId=@org) AND (zdCode LIKE '%%' OR zdmc LIKE '%%' OR py LIKE '%%' OR icd10 LIKE '%%')", anchors: [[`${INFRA}/Repository/Settlement/SysDiagnosisRepo.cs`, "where (OrganizeId = '*' or OrganizeId = @orgId)"]], measuredR151: { raw: 37781, scoped: 37781 } },
  { action: 'SysDiagnosis_GetGridJson', scope: 'star', caller: 'scope dùng chung (orgScope=*)', ret: 'Paged', org: 'ScopeOrg', table: 'xt_zd', from: 'xt_zd', where: "OrganizeId='*' AND (zdCode LIKE '%%' OR zdmc LIKE '%%' OR py LIKE '%%' OR icd10 LIKE '%%')", anchors: [[`${INFRA}/Repository/Settlement/SysDiagnosisRepo.cs`, "select * from xt_zd(nolock) where (OrganizeId = '*')"]], measuredR151: { raw: 37781, scoped: 0 } },
  { action: 'SysTCMSyndrome_GetGridJson', scope: 'org+star', caller: 'trang chứng hậu Đông y (org phiên + dùng chung, cổng y tế)', ret: 'Paged', org: 'ScopeOrg', table: 'xt_zyzh', from: 'xt_zyzh', where: "(OrganizeId='*' OR OrganizeId=@org) AND (zhCode LIKE '%%' OR zhmc LIKE '%%' OR py LIKE '%%')", anchors: [[`${INFRA}/Repository/Settlement/SysTCMSyndromeRepo.cs`, "where (OrganizeId = '*' or OrganizeId = @orgId)"]], measuredR151: { raw: 1, scoped: 1 } },
  { action: 'SysMedicalOrderFrequency_GetGridJson', scope: 'org', caller: 'trang tần suất y lệnh', ret: 'full-list', org: 'ScopeOrg', table: 'xt_yzpc', from: 'xt_yzpc', where: 'OrganizeId=@org', anchors: [[`${INFRA}/Repository/PharmacyDrugStorage/SysMedicalOrderFrequencyRepo.cs`, 'a.OrganizeId == orgId'], ['nextjs/apps/web-base-hosp/src/lib/base-bff.ts', "'SysMedicalOrderFrequency_GetGridJson',"]], measuredR151: { raw: 49, scoped: 25 } },
  { action: 'SysMedicalOrderFrequency_GetGridJson', scope: 'star', caller: 'tab thư viện chung (orgScope=*)', ret: 'full-list', org: 'ScopeOrg', table: 'xt_yzpc', from: 'xt_yzpc', where: "OrganizeId='*'", anchors: [[`${INFRA}/Repository/PharmacyDrugStorage/SysMedicalOrderFrequencyRepo.cs`, 'a.OrganizeId == orgId'], ['nextjs/apps/web-base-hosp/src/components/CommonLibraryTabs.tsx', "fixedParams: { libraryScope: 'common' },"]], measuredR151: { raw: 49, scoped: 0 } },
  { action: 'ChargeCategory_GetTreeGridJson', scope: 'org-zt1', caller: 'trang phân loại phí (zt mặc định 1, đếm node cây)', ret: 'full-list', org: 'ScopeOrg', table: 'xt_sfdl', from: 'xt_sfdl', where: "OrganizeId=@org AND zt='1'", anchors: [[`${INFRA}/Repository/Settlement/SysChargeCategoryRepo.cs`, 'var query = this.IQueryable().Where(a => a.OrganizeId == orgId);'], ['nextjs/apps/web-base-hosp/src/app/thanh-toan/phan-loai-phi/page.tsx', "name: 'zt', label: 'Trạng thái hiệu lực', type: 'select', defaultValue: '1'"]], measuredR151: { raw: 58, scoped: 57 } },
  { action: 'ChargeCategory_GetTreeGridJson', scope: 'star-base', caller: 'tab thư viện chung (bảng base, zt trống=tất cả)', ret: 'full-list', org: 'ScopeOrg', table: 'xt_sfdl_base', from: 'xt_sfdl_base', where: "OrganizeId='*'", anchors: [[`${API}/BaseController.Settlement.cs`, 'Svc<ISysChargeCategoryBaseRepo>().GetList(org, P(r, "zt"))'], [`${INFRA}/Domain/Entity/Settlement/SysChargeCategoryBaseEntity.cs`, '[SugarTable("xt_sfdl_base")]']], measuredR151: { raw: 0, scoped: 0 } },
  { action: 'User_GetGridJson', scope: 'top-org', caller: 'trang người dùng khi org phiên = TopOrganizeId (phiên demo DY: mọi user top-org trừ admin, gồm user chưa link nhân viên)', ret: 'Paged', org: 'Org', table: 'Sys_User', from: 'Sys_User a', where: "a.TopOrganizeId=@org AND a.Account <> 'admin'", anchors: [[`${INFRA}/DomainServices/SystemManage/SysUserDmnService.cs`, 'if (OrganizeId == Constants.TopOrganizeId)'], [`${INFRA}/DomainServices/SystemManage/SysUserDmnService.cs`, "and a.TopOrganizeId = @topOrganizeId and a.Account != 'admin'"]], measuredR151: { raw: 13, scoped: 12 } },
  { action: 'User_GetGridJson', scope: 'child-org', caller: 'trang người dùng khi org phiên là org con (join nhân viên thuộc org đó)', ret: 'Paged', org: 'Org', table: 'Sys_User', from: 'Sys_User a LEFT JOIN Sys_UserStaff b ON a.Id=b.UserId LEFT JOIN Sys_Staff c ON b.StaffId=c.Id', where: 'c.OrganizeId=@org AND c.Id IS NOT NULL', anchors: [[`${INFRA}/DomainServices/SystemManage/SysUserDmnService.cs`, 'and c.OrganizeId = @OrganizeId and c.Id is not null']], measuredR151: { raw: 13, scoped: 9 } },
  { action: 'Role_GetGridJson', scope: 'org', caller: 'trang vai trò (org phiên, không zt)', ret: 'Paged', org: 'Org', table: 'Sys_Role', from: 'Sys_Role', where: 'OrganizeId=@org', anchors: [[`${INFRA}/Application/Implementation/SystemManage/RoleApp.cs`, 'expression = expression.And(t => t.OrganizeId == orgId);']], measuredR151: { raw: 161, scoped: 10 } },
  { action: 'Ward_GetGridJson', scope: 'org', caller: 'trang khu phòng', ret: 'Paged', org: 'Org', table: 'xt_bq', from: 'xt_bq bq', where: 'bq.OrganizeId=@org', anchors: [[`${INFRA}/Repository/Settlement/SysWardRepo.cs`, 'where bq.OrganizeId=@organizeId']], measuredR151: { raw: 3, scoped: 3 } },
  { action: 'MedicineSupplier_GetGridJson', scope: 'org', caller: 'trang nhà cung cấp thuốc', ret: 'Paged', org: 'Org', table: 'xt_ypgys', from: 'xt_ypgys', where: 'OrganizeId=@org', anchors: [[`${INFRA}/Repository/PharmacyDrugStorage/SysMedicineSupplierRepo.cs`, 'select * from xt_ypgys where OrganizeId=@OrganizeId']], measuredR151: { raw: 3, scoped: 3 } },
  { action: 'PharmacyDepartment_GetGridJson', scope: 'org', caller: 'trang khoa dược', ret: 'Paged', org: 'Org', table: 'xt_yfbm', from: 'xt_yfbm', where: 'OrganizeId=@org', anchors: [[`${INFRA}/Repository/PharmacyDrugStorage/SysPharmacyDepartmentRepo.cs`, "where OrganizeId=@organizeId  and (isnull(@keyword, '') = ''"]], measuredR151: { raw: 4, scoped: 4 } },
  { action: 'SysAgriInsuranceChargeCategory_GetGridJson', scope: 'org', caller: 'trang phân loại bảo hiểm nông nghiệp', ret: 'full-list', org: 'Org', table: 'xt_nbsfdl', from: 'xt_nbsfdl', where: "OrganizeId=@org AND (dlCode LIKE '%%' OR dlmc LIKE '%%' OR py LIKE '%%')", anchors: [[`${INFRA}/Repository/Settlement/SysAgriInsuranceChargeCategoryRepo.cs`, 'select * from xt_nbsfdl(nolock) where OrganizeId = @orgId']], measuredR151: { raw: 9, scoped: 1 } },
  { action: 'SysMedicalRecordChargeCategory_GetGridJson', scope: 'org', caller: 'trang phân loại phí bệnh án', ret: 'full-list', org: 'Org', table: 'xt_basfdl', from: 'xt_basfdl', where: "OrganizeId=@org AND (dlCode LIKE '%%' OR dlmc LIKE '%%' OR py LIKE '%%')", anchors: [[`${INFRA}/Repository/Settlement/SysMedicalRecordChargeCategoryRepo.cs`, 'select * from xt_basfdl(nolock) where OrganizeId = @orgId']], measuredR151: { raw: 28, scoped: 27 } },
];

/** SQL SELECT-only đếm raw (toàn bảng) vs scope (đúng query nhãn Tổng). */
export function buildCountSql(org) {
  if (!/^[A-Za-z0-9-]{1,100}$/.test(org ?? '')) {
    throw new Error('org phải là OrganizeId dạng chữ/số/gạch ngang');
  }
  const selects = COUNT_SCOPE_ROWS.map(
    (r) =>
      `SELECT '${r.action}|${r.scope}' AS k, (SELECT COUNT(*) FROM ${r.table}) AS raw_count, ` +
      `(SELECT COUNT(*) FROM ${r.from} WHERE ${r.where}) AS scope_count`,
  );
  return [
    'SET NOCOUNT ON;',
    `DECLARE @org nvarchar(100) = '${org}';`,
    selects.join('\nUNION ALL\n') + ';',
    '',
  ].join('\n');
}

/** Kiểm anchor source; trả danh sách lệch (rỗng = khớp). */
export function verifyAnchors() {
  const bad = [];
  for (const row of COUNT_SCOPE_ROWS) {
    for (const [file, snippet] of row.anchors) {
      let src = '';
      try {
        src = readFileSync(join(repoRoot, file), 'utf8');
      } catch {
        bad.push(`${row.action}:${row.scope} thiếu file ${file}`);
        continue;
      }
      if (!src.includes(snippet)) bad.push(`${row.action}:${row.scope} anchor lệch ${file}`);
    }
  }
  return bad;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.includes('--sql')) {
    const org = args[args.indexOf('--org') + 1];
    process.stdout.write(buildCountSql(org));
  } else {
    const bad = verifyAnchors();
    const match = COUNT_SCOPE_ROWS.filter(
      (r) => r.measuredR151.raw === r.measuredR151.scoped,
    ).length;
    process.stdout.write(
      JSON.stringify(
        {
          actions: new Set(COUNT_SCOPE_ROWS.map((r) => r.action)).size,
          scopeRows: COUNT_SCOPE_ROWS.length,
          measuredR151: { rawMatch: match, scopeExplained: COUNT_SCOPE_ROWS.length - match },
          anchorMismatch: bad,
        },
        null,
        2,
      ) + '\n',
    );
    if (bad.length) process.exit(1);
  }
}
