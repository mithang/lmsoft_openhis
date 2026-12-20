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
import { nullableBoolFlag, nullableInt, optionalBoolFlag, optionalLimitFlag } from './guards.js';

export const SysOrgVoSchema = z.object({
  topOrganizeId: z.string().nullable().optional(),
  organizeId: z.string().nullable().optional(),
  code: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  parentId: z.string().nullable().optional(),
  gjjgdm: z.string().nullable().optional(),
  zt: z.string().nullable().optional(),
});
export type SysOrgVo = z.infer<typeof SysOrgVoSchema>;

export const SysDepartmentSchema = z.object({
  id: z.string(),
  organizeId: z.string().nullable().optional(),
  topOrganizeId: z.string().nullable().optional(),
  parentId: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  code: z.string().nullable().optional(),
  py: z.string().nullable().optional(),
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
  gh: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  departmentCode: z.string().nullable().optional(),
  departmentName: z.string().nullable().optional(),
}).passthrough();
export type SysUserVO = z.infer<typeof SysUserVOSchema>;

export const QueryParamsBaseSchema = z.object({
  keyword: z.string().nullable().optional(),
  orgId: z.string().nullable().optional(),
  code: z.string().nullable().optional(),
  stringList: z.array(z.string()).nullable().optional(),
});
export type QueryParamsBase = z.infer<typeof QueryParamsBaseSchema>;

export const MenuAuthRequestSchema = z.object({
  RoleIdList: z.array(z.string()).nullable().optional(),
  // dot-2077: cờ quyền rác -> false (fail-closed, xem guards.ts);
  // ValidLimit rác -> true (giữ giới hạn menu, .NET mặc định true).
  IsRoot: optionalBoolFlag,
  IsAdministrator: optionalBoolFlag,
  DB: z.string().nullable().optional(),
  UserId: z.string().nullable().optional(),
  ValidLimit: optionalLimitFlag,
  MenuAppId: z.string().nullable().optional(),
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
  code: zod.string().nullable().optional(),
  yplx: zod.number().int().nullable().optional(),
});
export type DrugUsageRequest = zod.infer<typeof DrugUsageRequestSchema>;

export const DrugUsageSchema = zod.object({
  yfId: zod.string(),
  yfCode: zod.string(),
  yfmc: zod.string(),
  py: zod.string().nullable().optional(),
  px: zod.number().int().nullable().optional(),
  /** "1" thuốc tây, "2" thuốc đông y. */
  yplx: zod.string().nullable().optional(),
  createTime: zod.string().nullable().optional(),
  creatorCode: zod.string().nullable().optional(),
  lastModifyTime: zod.string().nullable().optional(),
  lastModifierCode: zod.string().nullable().optional(),
  zt: zod.string().nullable().optional(),
});
export type DrugUsage = zod.infer<typeof DrugUsageSchema>;

export const DrugFormulationUsageSchema = zod.object({
  jxCode: zod.string().nullable().optional(),
  yfCode: zod.string().nullable().optional(),
  zt: zod.string().nullable().optional(),
});
export type DrugFormulationUsage = zod.infer<typeof DrugFormulationUsageSchema>;
