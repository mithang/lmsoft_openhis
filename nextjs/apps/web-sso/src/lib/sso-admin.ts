import { z } from 'zod';
import { formatDotNetTimestamp, type OperatorModel } from '@his-next/shared-types';
import { baseApi, buildLoginStatusOpr } from './baseapi';
import { BFF_APP_ID, getUserToken } from './user-token';

/**
 * dot-142 — BFF client gọi endpoint quản trị SSO mới `api/ssoadmin/*` trên
 * BaseAPI (SsoAdminController bọc đúng domain service + logic controller web
 * .NET SSO gốc). JWT theo user thật như các endpoint quản trị khác; danh tính
 * (userCode/userId/staffId/roleIdList/cờ admin) lấy từ session server-side +
 * BuildLoginStatusOpr, KHÔNG nhận từ browser.
 */

export const SSO_ADMIN_ACTIONS = [
  'GetShortcutMenuList',
  'SaveShortcutMenu',
  'GetUserDutyList',
  'GetDutyTotalList',
  'GetOrgTreeSelectJson',
  'GetNoticeList',
  'NoticeStuRead',
  'GetPermissionTree',
  'GetMenuTreeSelectJson',
  'GetAppMenuTreeGridJson',
  'GetTreeGridJson',
  'GetMenuFormJson',
  'SubmitMenuForm',
  'DeleteMenuForm',
  'SubmitMenuSync',
  'GetRoleList',
  'GetRoleGridJson',
  'GetRoleFormJson',
  'SubmitRoleForm',
  'SubmitRoleUser',
  'DeleteRoleForm',
  'GetUserGridJson',
  'GetSysUserSelectorTree',
  'UpdateUserRole',
  'GetSysLogGridJson',
] as const;
export type SsoAdminAction = (typeof SSO_ADMIN_ACTIONS)[number];

export function isSsoAdminAction(v: unknown): v is SsoAdminAction {
  return typeof v === 'string' && (SSO_ADMIN_ACTIONS as readonly string[]).includes(v);
}

/** Danh tính server-side gắn vào mọi request ssoadmin. */
export function ssoAdminIdentity(operator: OperatorModel) {
  return {
    userCode: operator.userCode ?? operator.userName ?? '',
    userId: operator.userId ?? '',
    staffId: operator.staffId ?? '',
    topOrganizeId: operator.topOrganizeId ?? operator.organizeId ?? '',
    roleIdList: operator.roleIdList ?? [],
    isRoot: operator.isRoot ?? false,
    isAdministrator: operator.isAdministrator ?? false,
    isHospAdministrator: operator.isHospAdministrator ?? false,
  };
}

/**
 * Khóa danh tính (lowercase) không bao giờ nhận từ browser ở top-level
 * params — .NET binding không phân biệt case nên `UserCode`/`USERCODE`/
 * `IsRoot` sống sót qua spread identity camelCase sẽ ghi đè danh tính
 * server-side khi bind. Kèm khóa prototype để params JSON không pollute
 * object Data. KHÔNG gồm `appid`: AppId top-level là param nghiệp vụ
 * thật (SaveShortcutMenu, menu theo app); khóa lồng (module.OrganizeId,
 * list[]) cũng là nghiệp vụ và không bị merge nên giữ nguyên.
 */
const IDENTITY_PARAM_KEYS = new Set([
  'usercode', 'userid', 'username', 'staffid', 'rygh',
  'toporganizeid', 'organizeid', 'roleidlist', 'rolecodelist',
  'yfbmcodelist', 'isroot', 'isadministrator', 'ishospadministrator',
  '__proto__', 'constructor', 'prototype',
]);

/** Bỏ khóa danh tính/prototype mọi case khỏi params trước khi gửi Data. */
export function stripIdentityParams(
  params: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(params)) {
    if (IDENTITY_PARAM_KEYS.has(key.toLowerCase())) continue;
    out[key] = value;
  }
  return out;
}

/**
 * Data gửi BaseAPI: identity session ghi đè params (chống giả danh tính),
 * TRỪ GetRoleList — ở action này `userId` là tham số nghiệp vụ "người dùng
 * đích" (gốc SysRole/GetRoleList(orgId, userId), backend chỉ dùng để đánh dấu
 * selected, không dùng làm danh tính/phân quyền). dot-1401: trước đây identity
 * ghi đè userId đích bằng userId operator nên cây vai trò hiện vai trò của
 * chính operator, rồi UpdateUserRole ghi tập sai đó cho người dùng đích.
 */
export function buildSsoAdminData(
  full: OperatorModel,
  action: SsoAdminAction,
  params: Record<string, unknown> = {},
  // dot-1983: Data = params nghiệp vụ (orgId của GetRoleList...) +
  // identity — type suy luận từ spread Record làm mất các khóa params,
  // test dot1401 đọc data.orgId bị TS2339 nên khai báo return tường minh.
): Record<string, unknown> & ReturnType<typeof ssoAdminIdentity> {
  const targetUserId =
    action === 'GetRoleList' && typeof params.userId === 'string'
      ? params.userId
      : undefined;
  params = stripIdentityParams(params);
  const data = { ...params, ...ssoAdminIdentity(full) };
  if (targetUserId !== undefined) data.userId = targetUserId;
  return data;
}

/**
 * Gọi 1 action ssoadmin. `params` là tham số nghiệp vụ từ trang (keyword,
 * keyValue, roleId...); trường danh tính trong params bị ghi đè bởi identity
 * server-side. Operator được enrich qua BuildLoginStatusOpr khi session thiếu
 * roleIdList/staffId (session adopt chỉ có danh tính cơ bản).
 */
export async function callSsoAdmin<T = unknown>(
  operator: OperatorModel,
  action: SsoAdminAction,
  params: Record<string, unknown> = {},
): Promise<T> {
  const full: OperatorModel =
    operator.roleIdList && operator.roleIdList.length > 0 && operator.staffId
      ? operator
      : await buildLoginStatusOpr(operator).catch(() => operator);
  const token = await getUserToken(full);
  const organizeId = full.topOrganizeId ?? full.organizeId ?? '';
  if (!organizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức');
  const data = buildSsoAdminData(full, action, params);
  return baseApi().post(
    `/api/ssoadmin/${action}`,
    { AppId: BFF_APP_ID, OrganizeId: organizeId, Timestamp: formatDotNetTimestamp(), Data: data },
    z.unknown() as z.ZodType<T, z.ZodTypeDef, unknown>,
    { headers: { Authorization: `Bearer ${token}` } },
  );
}

export * from './sso-admin-shared';
