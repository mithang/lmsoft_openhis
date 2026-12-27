#!/usr/bin/env node
/**
 * dot-2873 (review156 X-36, slice3): đo count DB cùng phạm vi cho
 * 34 action paged còn lại của dot-2870 (58 = 24 đã đo dot-2839/2844
 * + 34), bổ sung registry scripts/x36-count-scope.mjs.
 *
 * Planning → Review (senior tự approve, ghi tại đây + doc + lock
 * test dot2873): trích lọc nội bộ service/repo/stored-proc thật
 * từng action (anchor snippet source, lệch là đỏ), đo SELECT-only
 * qua rs2-sql.sh org demo DY (CategoryCode Hospital, cổng
 * IsMedicalOrganize qua), keyword rỗng + param mặc định client:
 * Combination type=qb (thuốc/vật tư/hạng mục) / 101 (danh mục),
 * BHYT dataSource=1 (mặc định) và 2, SysMedicine zt='' tất cả,
 * SysChargeItem trang org zt='1' + tab chung '*', CommonLibrary
 * scope '*' tab thuốc dlCode='' / tab vật tư dlCode='18', mẫu cố
 * định ghi rõ: ModuleButton moduleId='2' (nhiều nút nhất),
 * ItemsData itemId loại jytj (nhiều dòng nhất), Antibiotic cấp 2
 * parent nhóm Cephalosporin, Gzyb đủ 12 tbname 1301..1314.
 * scoped=-1 nghĩa object DB vắng (xt_mldz, vw_gb_ypxx/clxx/sfxm):
 * kỳ vọng API 502 + nhãn "chưa xác định", không phải Tổng 0.
 * Staff đếm theo định nghĩa proc wj_xtrycx đọc từ DB (join chức vụ
 * hiệu lực + dedupe theo gh), không EXEC proc.
 *
 * Chạy:
 *   node scripts/x36-count-scope-remaining.mjs   # anchor + tóm tắt
 *   node scripts/x36-count-scope-remaining.mjs --sql --org <OrganizeId>
 *       # in SQL SELECT-only; chạy qua rs2-sql.sh -Q "$(...)" -s ',' -W -h -1
 * Script không tự kết nối DB, không login, không ghi gì.
 * measuredR156 = snapshot đo 2026-12-27 org demo DY; DB đổi thì đo
 * lại và cập nhật registry + doc cùng lúc. Nhãn Tổng live đối chiếu
 * số scope này thuộc web-checker sau merge + rebuild (write-free);
 * X-36 giữ PARTIAL, worker không tự promote.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = join(appRoot, '..', '..', '..');
const INFRA = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure';
const API = 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers';
const MED = `${INFRA}/DomainServices/PharmacyDrugStorage/SysMedicineDmnService.cs`;

// rawSql/scopedSql: biểu thức vô hướng, @org = OrganizeId phiên demo.
// scoped đếm đúng số dòng query nhãn Tổng trả (kể cả nhân dòng join),
// trừ BHYT full-list trần top-200 và Staff dedupe gh theo proc gốc.
export const REMAINING_COUNT_ROWS = [
  { action: 'Organize_GetGridJson', scope: 'parent-null', ret: 'Paged', org: 'TopOrg', rawSql: '(SELECT COUNT(*) FROM Sys_Organize)', scopedSql: "(SELECT COUNT(*) FROM Sys_Organize WHERE ParentId IS NULL AND (Name='' OR Name LIKE '%%' OR Code='' OR Code LIKE '%%'))", anchors: [[`${INFRA}/Repository/SystemManage/SysOrganizeRepo.cs`, 'where ParentId is null and']], measuredR156: { raw: 4, scoped: 1 } },
  { action: 'Organize_GetTreeGridJson', scope: 'tree-org', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM Sys_Organize)', scopedSql: '(SELECT COUNT(*) FROM Sys_Organize WHERE Id=@org)' /* thay bằng CTE đệ quy trong buildRemainingCountSql */, anchors: [[`${INFRA}/Repository/SystemManage/SysOrganizeRepo.cs`, 'cteTree INNER JOIN Sys_Organize ON cteTree.Id= Sys_Organize.ParentId)']], measuredR156: { raw: 4, scoped: 3 } },
  { action: 'Department_GetTreeGridJson', scope: 'org-join', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM Sys_Department)', scopedSql: "(SELECT COUNT(*) FROM Sys_Department dept LEFT JOIN Sys_Organize org ON org.Id=dept.OrganizeId LEFT JOIN Sys_Items it ON it.Name LIKE '%Khoa BHYT%' LEFT JOIN Sys_ItemsDetail de ON it.Id=de.ItemId AND (de.OrganizeId=dept.OrganizeId OR de.OrganizeId='*') AND de.zt=1 AND dept.ybksbm=de.Code WHERE dept.OrganizeId=@org)", anchors: [[`${INFRA}/DomainServices/SystemManage/SysOrganizeDmnService.cs`, "left join Sys_Items it on it.Name like '%Khoa BHYT%'"]], measuredR156: { raw: 19, scoped: 18 } },
  { action: 'Staff_GetGridJson', scope: 'org-duty-dedupe', ret: 'Paged', org: 'Org', rawSql: '(SELECT COUNT(*) FROM Sys_Staff)', scopedSql: "(SELECT COUNT(*) FROM (SELECT ROW_NUMBER() OVER (PARTITION BY staff.gh ORDER BY staff.Name) rn FROM Sys_Staff staff LEFT JOIN Sys_Department dept ON dept.Code=staff.DepartmentCode AND dept.OrganizeId=staff.OrganizeId LEFT JOIN Sys_Organize org ON org.Id=staff.OrganizeId LEFT JOIN Sys_StaffDuty c ON c.StaffId=staff.Id LEFT JOIN Sys_Duty d ON c.DutyId=d.Id WHERE c.zt='1' AND d.zt='1' AND staff.zt='1' AND staff.OrganizeId=@org) b WHERE rn=1)", anchors: [[`${INFRA}/DomainServices/SystemManage/SysStaffDmnService.cs`, 'exec wj_xtrycx @OrganizeId=@OrganizeId']], measuredR156: { raw: 9, scoped: 3 } },
  { action: 'Module_GetTreeGridJson', scope: 'org-or-null', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM Sys_Module)', scopedSql: '(SELECT COUNT(*) FROM Sys_Module WHERE OrganizeId IS NULL OR OrganizeId=@org)', anchors: [[`${INFRA}/DomainServices/SystemManage/SysModuleDmnService.cs`, '(@orgId <> \'\' and (OrganizeId is null or OrganizeId = @orgId))']], measuredR156: { raw: 58, scoped: 52 } },
  { action: 'ModuleButton_GetGridJson', scope: 'sample-module2', ret: 'full-list', org: 'TopOrg', rawSql: '(SELECT COUNT(*) FROM Sys_ModuleButton)', scopedSql: "(SELECT COUNT(*) FROM Sys_ModuleButton WHERE ModuleId='2')", anchors: [[`${INFRA}/DomainServices/SystemManage/SysModuleDmnService.cs`, 'select a.*, cast(1 as bit) IsOpenToOrg']], measuredR156: { raw: 9, scoped: 3 } },
  { action: 'Combination_GetYpxxList', scope: 'type-qb', ret: 'Paged', org: 'Org', rawSql: '(SELECT COUNT(*) FROM xt_yp)', scopedSql: '(SELECT COUNT(*) FROM xt_yp x LEFT JOIN xt_ypsx d ON x.ypId=d.ypId LEFT JOIN xt_sfdl c ON x.dlCode=c.dlCode AND c.OrganizeId=@org LEFT JOIN xt_ypjx e ON x.jx=e.jxCode LEFT JOIN xt_ypfl f ON d.ypflCode=f.ypflCode WHERE x.OrganizeId=@org AND d.OrganizeId=@org)', anchors: [[MED, 'where x.OrganizeId = @organizeId and d.OrganizeId = @organizeId']], measuredR156: { raw: 308, scoped: 304 } },
  { action: 'Combination_GetMldzxxList', scope: 'type101-absent-xt_mldz', ret: 'Paged', org: 'Org', rawSql: "(SELECT COUNT(*) FROM V_S_xt_yp WHERE (dlCode='01' OR dlCode='02') AND OrganizeId=@org AND zt='1')", scopedSql: "(SELECT CASE WHEN OBJECT_ID('xt_mldz') IS NULL THEN -1 ELSE 0 END)", anchors: [[MED, 'left join  xt_mldz mldz on yp.ypCode=mldz.code']], measuredR156: { raw: 78, scoped: -1 } },
  { action: 'Combination_GetYpypxxList', scope: 'ds1-absent-view', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM G_yb_wm_tcmpat_info_b)', scopedSql: "(SELECT CASE WHEN OBJECT_ID('vw_gb_ypxx') IS NULL THEN -1 ELSE 0 END)", anchors: [[MED, 'from dbo.vw_gb_ypxx']], measuredR156: { raw: 0, scoped: -1 } },
  { action: 'Combination_GetYpypxxList', scope: 'ds2-top200', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM G_yb_wm_tcmpat_info_b)', scopedSql: '(SELECT CASE WHEN COUNT(*)>200 THEN 200 ELSE COUNT(*) END FROM G_yb_wm_tcmpat_info_b)', anchors: [[MED, 'from G_yb_wm_tcmpat_info_b']], measuredR156: { raw: 0, scoped: 0 } },
  { action: 'Combination_GetClxxList', scope: 'type-qb', ret: 'Paged', org: 'Org', rawSql: '(SELECT COUNT(*) FROM xt_yp)', scopedSql: "(SELECT COUNT(*) FROM xt_yp x LEFT JOIN xt_ypsx d ON x.ypId=d.ypId WHERE x.dlCode='18' AND x.zt='1' AND x.OrganizeId=@org)", anchors: [[MED, "where x.dlcode='18' and x.zt='1'"]], measuredR156: { raw: 308, scoped: 8 } },
  { action: 'Combination_GetYbclxxList', scope: 'ds1-absent-view', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM G_yb_mcs_info_b)', scopedSql: "(SELECT CASE WHEN OBJECT_ID('vw_gb_clxx') IS NULL THEN -1 ELSE 0 END)", anchors: [[MED, 'from vw_gb_clxx )a where 1=1']], measuredR156: { raw: 0, scoped: -1 } },
  { action: 'Combination_GetYbclxxList', scope: 'ds2-top200', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM G_yb_mcs_info_b)', scopedSql: '(SELECT CASE WHEN COUNT(*)>200 THEN 200 ELSE COUNT(*) END FROM G_yb_mcs_info_b)', anchors: [[MED, 'from G_yb_mcs_info_b )a where 1=1']], measuredR156: { raw: 0, scoped: 0 } },
  { action: 'Combination_GetXmxxList', scope: 'type-qb', ret: 'Paged', org: 'Org', rawSql: '(SELECT COUNT(*) FROM xt_sfxm)', scopedSql: "(SELECT COUNT(*) FROM xt_sfxm WHERE sfdlCode!='126' AND zt='1' AND OrganizeId=@org)", anchors: [[MED, "where sfdlcode!='126' and zt='1'"]], measuredR156: { raw: 5854, scoped: 5854 } },
  { action: 'Combination_GetYbxmxxList', scope: 'ds1-absent-view', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM G_yb_ylfuxm_new_list_b)', scopedSql: "(SELECT CASE WHEN OBJECT_ID('vw_gb_sfxm') IS NULL THEN -1 ELSE 0 END)", anchors: [[MED, 'from vw_gb_sfxm)a where 1=1']], measuredR156: { raw: 0, scoped: -1 } },
  { action: 'Combination_GetYbxmxxList', scope: 'ds2-top200', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM G_yb_ylfuxm_new_list_b)', scopedSql: '(SELECT CASE WHEN COUNT(*)>200 THEN 200 ELSE COUNT(*) END FROM G_yb_ylfuxm_new_list_b)', anchors: [[MED, 'from G_yb_ylfuxm_new_list_b)a where 1=1']], measuredR156: { raw: 0, scoped: 0 } },
  { action: 'ItemsData_GetGridJson', scope: 'org-sample-jytj', ret: 'full-list', org: 'ScopeOrg', rawSql: "(SELECT COUNT(*) FROM Sys_ItemsDetail WHERE (OrganizeId=@org OR OrganizeId='*') AND zt='1')", scopedSql: "(SELECT COUNT(*) FROM Sys_ItemsDetail WHERE (OrganizeId=@org OR OrganizeId='*') AND zt='1' AND ItemId='d0cd1bf2-0f7e-4bfa-865e-50b4dfa6bb96' AND (Code LIKE '%%' OR Name LIKE '%%'))", anchors: [[`${INFRA}/Repository/SystemManage/SysItemsDetailRepo.cs`, "and(OrganizeId = @orgId or OrganizeId = '*')"]], measuredR156: { raw: 391, scoped: 24 } },
  { action: 'ItemsData_GetGridJson', scope: 'star-sample-jytj', ret: 'full-list', org: 'ScopeOrg', rawSql: "(SELECT COUNT(*) FROM Sys_ItemsDetail WHERE OrganizeId='*')", scopedSql: "(SELECT COUNT(*) FROM Sys_ItemsDetail WHERE OrganizeId='*' AND ItemId='d0cd1bf2-0f7e-4bfa-865e-50b4dfa6bb96')", anchors: [[`${INFRA}/Repository/SystemManage/SysItemsDetailRepo.cs`, 'expression = expression.And(t => t.OrganizeId == "*");']], measuredR156: { raw: 364, scoped: 0 } },
  { action: 'ItemsType_GetTreeGridJson', scope: 'all', ret: 'full-list', org: 'none', rawSql: '(SELECT COUNT(*) FROM Sys_Items)', scopedSql: '(SELECT COUNT(*) FROM Sys_Items)', anchors: [[`${API}/BaseController.Sys2.cs`, 'Svc<ISysItemsRepository>().GetList().ToList()']], measuredR156: { raw: 73, scoped: 73 } },
  { action: 'Registor_GetRegistorList', scope: 'org-zt1', ret: 'Paged', org: 'Org', rawSql: '(SELECT COUNT(*) FROM xt_accessregistor)', scopedSql: "(SELECT COUNT(*) FROM xt_accessregistor WHERE zt='1' AND OrganizeId=@org)", anchors: [[`${INFRA}/Repository/AccessManage/AccessAuthRepo.cs`, "select * from xt_accessregistor with(nolock) where zt='1'"]], measuredR156: { raw: 1, scoped: 1 } },
  { action: 'CommonLibrary_GetGridJson', scope: 'star-yp', ret: 'Paged', org: 'ScopeOrg', rawSql: '(SELECT COUNT(*) FROM xt_yp_base)', scopedSql: "(SELECT COUNT(*) FROM xt_yp_base x LEFT JOIN xt_ypsx_base d ON x.ypId=d.ypId LEFT JOIN xt_sfdl_base c ON x.dlCode=c.dlCode AND c.OrganizeId='*' LEFT JOIN xt_ypjx e ON x.jx=e.jxCode LEFT JOIN xt_ypfl f ON d.ypflCode=f.ypflCode WHERE x.OrganizeId='*' AND d.OrganizeId='*')", anchors: [[`${INFRA}/DomainServices/SystemManage/CommonLibrayDmnService.cs`, 'FROM xt_yp_base as x']], measuredR156: { raw: 0, scoped: 0 } },
  { action: 'CommonLibrary_GetGridJson', scope: 'star-hc-dl18', ret: 'Paged', org: 'ScopeOrg', rawSql: '(SELECT COUNT(*) FROM xt_yp_base)', scopedSql: "(SELECT COUNT(*) FROM xt_yp_base x LEFT JOIN xt_ypsx_base d ON x.ypId=d.ypId LEFT JOIN xt_sfdl_base c ON x.dlCode=c.dlCode AND c.OrganizeId='*' LEFT JOIN xt_ypjx e ON x.jx=e.jxCode LEFT JOIN xt_ypfl f ON d.ypflCode=f.ypflCode WHERE x.OrganizeId='*' AND d.OrganizeId='*' AND x.dlCode='18')", anchors: [['nextjs/apps/web-base-hosp/src/components/CommonLibraryTabs.tsx', "fixedParams: { dlCode: '18' },"]], measuredR156: { raw: 0, scoped: 0 } },
  { action: 'SysDiagnosis_SurgeryGetGridJson', scope: 'none', ret: 'Paged', org: 'none', rawSql: '(SELECT COUNT(*) FROM xt_ssm)', scopedSql: "(SELECT COUNT(*) FROM xt_ssm WHERE ssm LIKE '%%' OR ssmc LIKE '%%' OR pym LIKE '%%')", anchors: [[`${INFRA}/Repository/Settlement/SysSurgeryRepo.cs`, 'select * from xt_ssm(nolock)']], measuredR156: { raw: 1, scoped: 1 } },
  { action: 'SysMedicine_GetGridJson', scope: 'org', ret: 'Paged', org: 'ScopeOrg', rawSql: '(SELECT COUNT(*) FROM xt_yp)', scopedSql: '(SELECT COUNT(*) FROM xt_yp x LEFT JOIN xt_ypsx d ON x.ypId=d.ypId LEFT JOIN xt_sfdl c ON x.dlCode=c.dlCode AND c.OrganizeId=@org LEFT JOIN xt_ypjx e ON x.jx=e.jxCode LEFT JOIN xt_ypfl f ON d.ypflCode=f.ypflCode WHERE x.OrganizeId=@org AND d.OrganizeId=@org)', anchors: [[MED, 'FROM xt_yp as x']], measuredR156: { raw: 308, scoped: 304 } },
  { action: 'PharmacyDepartment_GetOpenMedicineGridJson', scope: 'org-join', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM xt_yfbm_yp)', scopedSql: '(SELECT COUNT(*) FROM xt_yfbm_yp yfbmyp LEFT JOIN xt_yfbm yfbm ON yfbm.yfbmCode=yfbmyp.yfbmCode LEFT JOIN xt_sfdl sfdl ON sfdl.dlCode=yfbmyp.dlCode WHERE yfbmyp.OrganizeId=@org AND yfbm.OrganizeId=@org AND sfdl.OrganizeId=@org)', anchors: [[`${INFRA}/DomainServices/PharmacyDrugStorage/PharmacyDmnService.cs`, 'FROM xt_yfbm_yp(NOLOCK) yfbmyp']], measuredR156: { raw: 17, scoped: 16 } },
  { action: 'PharmacyWindow_GetWindowsInformation', scope: 'org', ret: 'Paged', org: 'Org', rawSql: '(SELECT COUNT(*) FROM xt_yfck)', scopedSql: '(SELECT COUNT(*) FROM xt_yfck WHERE OrganizeId=@org)', anchors: [[`${INFRA}/DomainServices/PharmacyDrugStorage/PharmacyDmnService.cs`, 'from xt_yfck yfck']], measuredR156: { raw: 4, scoped: 2 } },
  { action: 'AntibioticType_SelectGridList', scope: 'level1-root', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM xt_kssType)', scopedSql: "(SELECT COUNT(*) FROM xt_kssType WHERE zt='1' AND OrganizeId=@org AND typelevel='1' AND parentId IS NULL)", anchors: [[`${INFRA}/Repository/PharmacyDrugStorage/SysMedicineAntibioticTypeRepo.cs`, "from xt_kssType where zt='1' and OrganizeId=@OrganizeId"]], measuredR156: { raw: 58, scoped: 3 } },
  { action: 'AntibioticType_SelectGridList', scope: 'level2-sample-ceph', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM xt_kssType)', scopedSql: "(SELECT COUNT(*) FROM xt_kssType WHERE zt='1' AND OrganizeId=@org AND typelevel='2' AND parentId='967f64f8-6fec-4b00-9d8e-4b38e579b864')", anchors: [[`${INFRA}/Repository/PharmacyDrugStorage/SysMedicineAntibioticTypeRepo.cs`, 'sql += " and parentId = @parentId ";']], measuredR156: { raw: 58, scoped: 1 } },
  { action: 'SysMedicineElectronicPrescription_GetGridJson', scope: 'sett-all', ret: 'Paged', org: 'none', rawSql: '(SELECT COUNT(*) FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output)', scopedSql: '(SELECT COUNT(*) FROM NewtouchHIS_Sett.dbo.Dzcf_CFYP_output)', anchors: [[`${INFRA}/DomainServices/PharmacyDrugStorage/SysMedicineElectronicPrescriptionDmnService.cs`, 'select * from [NewtouchHIS_Sett]..Dzcf_CFYP_output where 1=1']], measuredR156: { raw: 1, scoped: 1 } },
  { action: 'SysChargeClassification_GetTreeGridJson', scope: 'org', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM xt_sffl)', scopedSql: '(SELECT COUNT(*) FROM xt_sffl WHERE OrganizeId=@org)', anchors: [[`${INFRA}/Domain/Entity/Settlement/SysChargeClassificationEntity.cs`, '[SugarTable("xt_sffl")]']], measuredR156: { raw: 1, scoped: 1 } },
  { action: 'SysChargeItem_GetGridJson', scope: 'org-zt1', ret: 'Paged', org: 'ScopeOrg', rawSql: '(SELECT COUNT(*) FROM xt_sfxm)', scopedSql: "(SELECT COUNT(*) FROM xt_sfxm a LEFT JOIN xt_sfdl b ON a.sfdlCode=b.dlCode AND a.OrganizeId=b.OrganizeId WHERE a.OrganizeId=@org AND a.zt='1')", anchors: [[`${INFRA}/DomainServices/Settlement/SysChargeItemDmnService.cs`, 'where a.OrganizeId = @orgId']], measuredR156: { raw: 5854, scoped: 5854 } },
  { action: 'SysChargeItem_GetGridJson', scope: 'star-base', ret: 'Paged', org: 'ScopeOrg', rawSql: '(SELECT COUNT(*) FROM xt_sfxm_base)', scopedSql: "(SELECT COUNT(*) FROM xt_sfxm_base a LEFT JOIN xt_sfdl b ON a.sfdlCode=b.dlCode AND a.OrganizeId=b.OrganizeId WHERE a.OrganizeId='*')", anchors: [[`${INFRA}/DomainServices/Settlement/SysChargeItemDmnService.cs`, 'tableName = "xt_sfxm_base";']], measuredR156: { raw: 0, scoped: 0 } },
  { action: 'SysChargeCategoryTypeRelation_GetGridJson', scope: 'org', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM xt_sfdl_lx)', scopedSql: "(SELECT COUNT(*) FROM xt_sfdl_lx lx LEFT JOIN xt_sfdl dl ON lx.dlCode=dl.dlCode AND dl.zt='1' AND lx.OrganizeId=dl.OrganizeId WHERE lx.OrganizeId=@org AND (lx.dlCode LIKE '%%' OR lx.Type LIKE '%%'))", anchors: [[`${INFRA}/Repository/Settlement/SysChargeCategoryTypeRelationRepo.cs`, 'from  xt_sfdl_lx lx']], measuredR156: { raw: 47, scoped: 47 } },
  { action: 'SysMedicineAuthority_GetGridJson', scope: 'org-zt1', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM xt_qxkz)', scopedSql: "(SELECT COUNT(*) FROM xt_qxkz WHERE zt=1 AND OrganizeId=@org AND (qxCode LIKE '%%' OR qxmc LIKE '%%' OR rel_value LIKE '%%'))", anchors: [[`${INFRA}/Repository/Settlement/SysMedicineAuthorityRepo.cs`, 'select * from xt_qxkz(nolock) where zt=1 and OrganizeId = @orgId']], measuredR156: { raw: 43, scoped: 40 } },
  { action: 'SysMedicineAuthorityRelation_GetGridJson', scope: 'org-staff', ret: 'Paged', org: 'Org', rawSql: '(SELECT COUNT(*) FROM Sys_Staff)', scopedSql: '(SELECT COUNT(*) FROM Sys_Staff staff LEFT JOIN Sys_Department dept ON dept.Code=staff.DepartmentCode AND dept.OrganizeId=staff.OrganizeId LEFT JOIN Sys_Organize org ON org.Id=staff.OrganizeId WHERE staff.OrganizeId=@org)', anchors: [[`${INFRA}/DomainServices/Settlement/SysMedicineAuthorityRelationDmnService.cs`, 'from Sys_Staff staff']], measuredR156: { raw: 9, scoped: 9 } },
  { action: 'SysWardRoom_GetGridJson', scope: 'org-join', ret: 'Paged', org: 'Org', rawSql: '(SELECT COUNT(*) FROM xt_bf)', scopedSql: '(SELECT COUNT(*) FROM xt_bf a LEFT JOIN xt_bq b ON a.bqCode=b.bqCode AND a.OrganizeId=b.OrganizeId LEFT JOIN Sys_Department c ON a.OrganizeId=c.OrganizeId AND a.ksCode=c.Code WHERE a.OrganizeId=@org)', anchors: [[`${INFRA}/DomainServices/Settlement/SysWardRoomDmnService.cs`, 'from xt_bf a']], measuredR156: { raw: 5, scoped: 5 } },
  { action: 'SysWardBed_GetGridJson', scope: 'org-join', ret: 'Paged', org: 'Org', rawSql: '(SELECT COUNT(*) FROM xt_cw)', scopedSql: '(SELECT COUNT(*) FROM xt_cw cw LEFT JOIN xt_bq bq ON cw.bqCode=bq.bqCode AND bq.OrganizeId=cw.OrganizeId LEFT JOIN xt_bf bf ON cw.bfCode=bf.bfCode AND cw.OrganizeId=bf.OrganizeId WHERE cw.OrganizeId=@org)', anchors: [[`${INFRA}/DomainServices/Settlement/SysWardBedDmnService.cs`, 'FROM xt_cw cw']], measuredR156: { raw: 20, scoped: 20 } },
  ...[
    ['1301', 'G_yb_wm_tcmpat_info_b', 'MED_LIST_CODG', 'REG_NAME'],
    ['1302', 'G_yb_tcmherb_info_b', 'MED_LIST_CODG', 'TCMHERB_NAME'],
    ['1303', 'G_yb_selfprep_info_b', 'MED_LIST_CODG', 'DRUG_PRODNAME'],
    ['1305', 'G_yb_trt_serv_b', 'MED_LIST_CODG', 'SERVITEM_NAME'],
    ['1306', 'G_yb_mcs_info_b', 'MED_LIST_CODG', 'HI_GENNAME'],
    ['1307', 'G_yb_diag_list_b', 'DIAG_CODE', 'DIAG_NAME'],
    ['1308', 'G_yb_oprn_std_b', 'OPRN_OPRT_CODE', 'OPRN_OPRT_NAME'],
    ['1309', 'G_yb_opsp_dise_list_b', 'OPSP_DISE_CODE', 'OPSP_DISE_MAJCLS_NAME'],
    ['1310', 'G_yb_dise_setl_list_b', 'BYDISE_SETL_LIST_CODE', 'BYDISE_SETL_DISE_NAME'],
    ['1311', 'G_yb_daysrg_trt_list_b', 'DAYSRG_DISE_LIST_CODE', 'DAYSRG_DISE_NAME'],
    ['1313', 'G_yb_tmor_mpy_b', 'TMOR_CELL_TYPE_CODE', 'TMOR_CELL_TYPE'],
    ['1314', 'G_yb_tcm_diag_b', 'DISE_TYPE_CODE', 'DISE_TYPE_NAME'],
  ].map(([code, table, c1, c2]) => ({
    action: 'GzybBaseInfo_CatalogueData',
    scope: `tbname-${code}`,
    ret: 'Paged',
    org: 'none',
    rawSql: `(SELECT COUNT(*) FROM ${table})`,
    scopedSql: `(SELECT COUNT(*) FROM ${table} WHERE ${c1} LIKE '%%' OR ${c2} LIKE '%%')`,
    anchors: [[`${INFRA}/DomainServices/GzybBaseInfo/GzybBaseInfoDmnService.cs`, `case "${code}":`]],
    measuredR156: { raw: 0, scoped: 0 },
  })),
  { action: 'RehabChargeClassification_GetRehabChargeClassificationList', scope: 'org', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM kf_sffl)', scopedSql: '(SELECT COUNT(*) FROM kf_sffl WHERE OrganizeId=@org)', anchors: [[`${INFRA}/Domain/Entity/Rehabilitation/RehabChargeClassificationEntity.cs`, '[SugarTable("kf_sffl")]']], measuredR156: { raw: 8, scoped: 1 } },
  { action: 'RehabChargeItem_GetRehabChargeItemList', scope: 'org-join', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM kf_sfxm)', scopedSql: '(SELECT COUNT(*) FROM kf_sfxm sfxm LEFT JOIN kf_sffl sffl ON sffl.Code=sfxm.sfflCode AND sffl.OrganizeId=sfxm.OrganizeId WHERE sfxm.OrganizeId=@org)', anchors: [[`${INFRA}/DomainServices/Rehabilitation/RehabilitationDmnService.cs`, 'FROM kf_sfxm sfxm']], measuredR156: { raw: 12, scoped: 1 } },
  { action: 'RehabChargeItemComparison_GetRehabChargeItemComparisonList', scope: 'org-join', ret: 'full-list', org: 'Org', rawSql: '(SELECT COUNT(*) FROM xt_kf_sfxmdz)', scopedSql: '(SELECT COUNT(*) FROM xt_kf_sfxmdz sfxmdz LEFT JOIN kf_sfxm kfsfxm ON kfsfxm.Code=sfxmdz.kfsfxmCode LEFT JOIN xt_sfxm xtsfxm ON xtsfxm.sfxmCode=sfxmdz.xtsfxmCode AND xtsfxm.OrganizeId=@org WHERE sfxmdz.OrganizeId=@org)', anchors: [[`${INFRA}/DomainServices/Rehabilitation/RehabilitationDmnService.cs`, 'from xt_kf_sfxmdz sfxmdz']], measuredR156: { raw: 4, scoped: 0 } },
];

/** SQL SELECT-only đếm raw vs scope; scoped=-1 = object vắng. */
export function buildRemainingCountSql(org) {
  if (!/^[A-Za-z0-9-]{1,100}$/.test(org ?? '')) {
    throw new Error('org phải là OrganizeId dạng chữ/số/gạch ngang');
  }
  const selects = REMAINING_COUNT_ROWS.filter(
    (r) => !(r.action === 'Organize_GetTreeGridJson' && r.scope === 'tree-org'),
  ).map(
    (r) =>
      `SELECT '${r.action}|${r.scope}' AS k, ${r.rawSql} AS raw_count, ${r.scopedSql} AS scope_count`,
  );
  return [
    'USE NewtouchHIS_Base;',
    'SET NOCOUNT ON;',
    `DECLARE @org nvarchar(100) = '${org}';`,
    // cây tổ chức đệ quy đúng GetListByParentOrg (CTE không lồng scalar được)
    ';WITH t AS (SELECT Id FROM Sys_Organize WHERE Id=@org UNION ALL SELECT o.Id FROM t JOIN Sys_Organize o ON o.ParentId=t.Id) ' +
      "SELECT 'Organize_GetTreeGridJson|tree-org' AS k, (SELECT COUNT(*) FROM Sys_Organize) AS raw_count, (SELECT COUNT(*) FROM t) AS scope_count;",
    selects.join('\nUNION ALL\n') + ';',
    '',
  ].join('\n');
}

/** Kiểm anchor source; trả danh sách lệch (rỗng = khớp). */
export function verifyRemainingAnchors() {
  const bad = [];
  for (const row of REMAINING_COUNT_ROWS) {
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
    process.stdout.write(buildRemainingCountSql(org));
  } else {
    const bad = verifyRemainingAnchors();
    const absent = REMAINING_COUNT_ROWS.filter((r) => r.measuredR156.scoped === -1).length;
    const match = REMAINING_COUNT_ROWS.filter(
      (r) => r.measuredR156.scoped >= 0 && r.measuredR156.raw === r.measuredR156.scoped,
    ).length;
    process.stdout.write(
      JSON.stringify(
        {
          actions: new Set(REMAINING_COUNT_ROWS.map((r) => r.action)).size,
          scopeRows: REMAINING_COUNT_ROWS.length,
          measuredR156: {
            rawMatch: match,
            scopeExplained: REMAINING_COUNT_ROWS.length - match - absent,
            absentObject: absent,
          },
          anchorMismatch: bad,
        },
        null,
        2,
      ) + '\n',
    );
    if (bad.length) process.exit(1);
  }
}
