/**
 * Auth DTO — nguồn:
 * - LoginBO/UALoginBO: openhis-core/Newtouch.HIS.Center/NewtouchHIS.Base.Domain/BusinessObjects/LoginBO.cs
 * - SysUserVEntity: .../Entity/SysUser/SysUserVEntity.cs (view V_C_Sys_User)
 * - OperatorModel: openhis-core/Newtouch.HIS.Lib/NewtouchHIS.Lib.Base/Model/Authentication/OperatorModel.cs
 * - LoginController (BaseAPI): POST api/login/CheckPwd, BuildLoginStatusOpr, GetUserInfo
 */
import { z } from 'zod';
import { nullableBoolFlag, nullableStr, nullableStrList, optionalBoolFlag } from './guards.js';

/** LoginBO: Password là MD5 hex của mật khẩu (client hash — xem LoginController CheckPwd). */
export const LoginBOSchema = z.object({ Username: z.string().min(1), Password: z.string().min(1) });
export type LoginBO = z.infer<typeof LoginBOSchema>;

// dot-2078: credential giữ strict — số/bool/object không thành token giả.
export const UALoginBOSchema = z.object({ access_token: z.string().nullable().optional() });
export type UALoginBO = z.infer<typeof UALoginBOSchema>;

/**
 * RESPONSE dùng camelCase (System.Text.Json — đã verify live 2026-12-11:
 * CheckPwd trả {"id","topOrganizeId","account","languageType","locked","zt"}).
 * REQUEST gửi đi dùng PascalCase như C# định nghĩa (binding không phân biệt hoa/thường).
 * Lưu ý live: `zt` có thể null dù C# ghi [Required].
 */
export const SysUserVSchema = z.object({
  // dot-2078: id/topOrganizeId/account bắt buộc quyết định danh tính —
  // giữ strict, rác fail-closed thay vì bịa mã/tài khoản giả.
  id: z.string(),
  topOrganizeId: z.string(),
  account: z.string(),
  languageType: nullableStr,
  // KHÔNG expose userPassword/userSecretkey ra client — chỉ dùng ở BFF/server.
  // dot-2077: locked bool .NET thật (bool? Locked) + cờ vendor 1/0 giữ
  // semantics; 'true'/Infinity/NaN/số khác/object/mảng -> null (không
  // rõ) thay vì ném vỡ CheckPwd/danh sách người dùng (SysUserVO kế thừa).
  locked: nullableBoolFlag,
  zt: nullableStr,
});
/** SysUserVEntity — bản public (đã lược mật khẩu). Dùng cho UI. */
export type SysUserV = z.infer<typeof SysUserVSchema>;

/**
 * OperatorModel — danh tính đăng nhập (lưu Redis 30 phút sliding, key = token).
 * dot-2078: field chuỗi/mảng mã nullable dùng guard nội bộ (xem guards.ts) —
 * rác bool/Infinity/object/mảng thành null/phần tử bị bỏ, không thành
 * tên/mã/vai trò giả, không ném vỡ phiên; null/thiếu/mảng rỗng giữ nguyên.
 */
export const OperatorModelSchema = z.object({
  userId: nullableStr,
  staffId: nullableStr,
  userCode: nullableStr,
  rygh: nullableStr,
  userName: nullableStr,
  departmentCode: nullableStr,
  yfbmCodeList: nullableStrList,
  roleIdList: nullableStrList,
  roleCodeList: nullableStrList,
  // dot-2077: cờ quyền bool .NET thật + vendor 1/0 giữ semantics;
  // thiếu giữ undefined, null/'true'/Infinity/NaN/số khác/object/
  // mảng -> false (fail-closed) thay vì ném vỡ phiên hoặc cấp quyền giả.
  isHospAdministrator: optionalBoolFlag,
  isAdministrator: optionalBoolFlag,
  isRoot: optionalBoolFlag,
  loginIPAddress: nullableStr,
  loginIPAddressName: nullableStr,
  topOrganizeId: nullableStr,
  organizeId: nullableStr,
  appId: nullableStr,
  // Các field còn lại của OperatorModel (TopOrganizeId, OrganizeId, ...) — TODO:
  // đọc nốt file OperatorModel.cs khi cần dùng tới, không đoán thêm.
}).passthrough();
export type OperatorModel = z.infer<typeof OperatorModelSchema>;

/**
 * TODO: `UserIdentity` trả về từ POST api/login/GetUserInfo chưa kiểm chứng
 * field (GetUserDataCache trong SysCacheDmnService). BFF mẫu KHÔNG parse sâu
 * UserIdentity — chỉ kiểm tra code==10000 + data khác null.
 */
export type UserIdentity = Record<string, unknown>;
