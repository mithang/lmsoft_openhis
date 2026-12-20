/**
 * Tổ chức / khoa / người dùng — nguồn:
 * - SysOrgVo: openhis-core/Newtouch.HIS.Center/NewtouchHIS.Base.Domain/ValueObjects/SysManage/SysOrgVo.cs
 * - SysDepartmentEntity: .../Entity/Organize/SysDepartmentEntity.cs
 * - SysUserVO: .../ValueObjects/SysManage/SysUserVO.cs (extends SysUserVEntity)
 * - QueryParamsBase: .../Model/PageModel.cs
 * - MenuAuthRequest: openhis-core/Newtouch.HIS.SSO/HIS.BaseAPI/Models/System/MenuAuthRequest.cs
 */
import { z } from 'zod';
import { SysUserVSchema } from './auth.js';
import {
  nullableAnyInt,
  nullableBoolFlag,
  nullableInt,
  nullableStr,
  nullableStrList,
  optionalBoolFlag,
  optionalLimitFlag,
} from './guards.js';

// dot-2078: mọi field chuỗi/mảng nullable trong file này dùng guard
// nội bộ nullableStr/nullableStrList/nullableAnyInt (xem guards.ts) —
// rác bool/Infinity/object/mảng thành null/phần tử bị bỏ, không thành
// mã/tên giả, không vỡ cả danh sách tổ chức/khoa/người dùng/thuốc.
// Field bắt buộc (SysDepartment id, DrugUsage yfId/yfCode/yfmc) giữ
// strict fail-closed.
export const SysOrgVoSchema = z.object({
  topOrganizeId: nullableStr,
  organizeId: nullableStr,
  code: nullableStr,
  name: nullableStr,
  parentId: nullableStr,
  gjjgdm: nullableStr,
  zt: nullableStr,
});
export type SysOrgVo = z.infer<typeof SysOrgVoSchema>;

export const SysDepartmentSchema = z.object({
  id: z.string(),
  organizeId: nullableStr,
  topOrganizeId: nullableStr,
  parentId: nullableStr,
  name: nullableStr,
  code: nullableStr,
  py: nullableStr,
  // dot-2077: mzzybz nguyên rác -> null; yjbz bool .NET thật
  // (System.Boolean yjbz) + cờ vendor 1/0 giữ semantics, rác
  // ('true'/Infinity/NaN/số khác/object/mảng) -> null, không vỡ
  // cả danh sách khoa GetsysDepartList.
  mzzybz: nullableInt(0),
  yjbz: nullableBoolFlag,
  // Các field còn lại của SysDepartmentEntity (vd: zt, sort...) — TODO khi cần.
}).passthrough();
export type SysDepartment = z.infer<typeof SysDepartmentSchema>;

export const SysUserVOSchema = SysUserVSchema.extend({
  gh: nullableStr,
  name: nullableStr,
  departmentCode: nullableStr,
  departmentName: nullableStr,
}).passthrough();
export type SysUserVO = z.infer<typeof SysUserVOSchema>;

export const QueryParamsBaseSchema = z.object({
  keyword: nullableStr,
  orgId: nullableStr,
  code: nullableStr,
  stringList: nullableStrList,
});
export type QueryParamsBase = z.infer<typeof QueryParamsBaseSchema>;

export const MenuAuthRequestSchema = z.object({
  RoleIdList: nullableStrList,
  // dot-2077: cờ quyền rác -> false (fail-closed, xem guards.ts);
  // ValidLimit rác -> true (giữ giới hạn menu, .NET mặc định true).
  IsRoot: optionalBoolFlag,
  IsAdministrator: optionalBoolFlag,
  DB: nullableStr,
  UserId: nullableStr,
  ValidLimit: optionalLimitFlag,
  MenuAppId: nullableStr,
});
export type MenuAuthRequest = z.infer<typeof MenuAuthRequestSchema>;

/**
 * TODO: SysModuleVO (menu item trả về từ GetMenuList) chưa đọc field.
 * BFF mẫu KHÔNG parse menu sâu — chỉ trả nguyên data về client.
 * Nguồn cần đọc ở P1: SysModuleVO trong Base.Domain.
 */
export type SysModuleVO = Record<string, unknown>;

/**
 * Từ điển thuốc — endpoint AllowAnonymous, đã verify live (GetMediUsageList
 * trả 43 dòng, GetDrugFormulationUsageList trả 10000 — 2026-12-11).
 * - DrugUsageEntity: openhis-core/.../Entity/Dictionary/DrugUsageEntity.cs
 * - DrugUsageRequest: HIS.BaseAPI/Models/System/MedicineRequest.cs {code?, yplx?}
 * - DrugFormulationUsageVO: .../ValueObjects/SysManage/DrugUsageExtendVO.cs
 */
import { z as zod } from 'zod';

export const DrugUsageRequestSchema = zod.object({
  code: nullableStr,
  yplx: nullableAnyInt,
});
export type DrugUsageRequest = zod.infer<typeof DrugUsageRequestSchema>;

export const DrugUsageSchema = zod.object({
  yfId: zod.string(),
  yfCode: zod.string(),
  yfmc: zod.string(),
  py: nullableStr,
  px: nullableAnyInt,
  /** "1" thuốc tây, "2" thuốc đông y. */
  yplx: nullableStr,
  createTime: nullableStr,
  creatorCode: nullableStr,
  lastModifyTime: nullableStr,
  lastModifierCode: nullableStr,
  zt: nullableStr,
});
export type DrugUsage = zod.infer<typeof DrugUsageSchema>;

export const DrugFormulationUsageSchema = zod.object({
  jxCode: nullableStr,
  yfCode: nullableStr,
  zt: nullableStr,
});
export type DrugFormulationUsage = zod.infer<typeof DrugFormulationUsageSchema>;
