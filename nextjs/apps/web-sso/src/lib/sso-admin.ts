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
) {
  const data = { ...params, ...ssoAdminIdentity(full) };
  if (action === 'GetRoleList' && typeof params.userId === 'string') {
    data.userId = params.userId;
  }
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
    z.unknown() as z.ZodType<T>,
    { headers: { Authorization: `Bearer ${token}` } },
  );
}

export * from './sso-admin-shared';
