import { z } from 'zod';
import { formatDotNetTimestamp, type OperatorModel } from '@his-next/shared-types';
import { baseApi } from './baseapi';
import { BFF_APP_ID, getUserToken } from './user-token';

/**
 * dot-2027 — callSsoAdmin RÚT GỌN cho portal Herp (copy mẫu dot-2026
 * EMR/MRMS/MRQC, vốn rút từ web-sso lib/sso-admin.ts dot-142): cổng này
 * chưa có client SsoAdmin nên chỉ mở đúng 1 action ĐỌC cần cho chi tiết
 * người dùng — GetRoleList (gốc SysRole/GetRoleList(orgId, userId),
 * checkstate/selected = vai trò đang giữ). Không mở thừa nhật ký/lưới
 * vai trò (GetSysLogGridJson/GetRoleGridJson) khi chưa có trang dùng.
 * JWT theo user thật; danh tính + topOrganizeId từ session server-side,
 * KHÔNG nhận từ browser (params bị identity ghi đè, trừ targetUserId).
 */

export const SSO_ADMIN_READ_ACTIONS = ['GetRoleList'] as const;
export type SsoAdminReadAction = (typeof SSO_ADMIN_READ_ACTIONS)[number];

export function isSsoAdminReadAction(v: unknown): v is SsoAdminReadAction {
  return typeof v === 'string' && (SSO_ADMIN_READ_ACTIONS as readonly string[]).includes(v);
}

/** Danh tính server-side gắn vào Data của mọi request ssoadmin. */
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

export interface SsoAdminGridQuery {
  keyword?: string;
  page?: number;
  rows?: number;
  /** dot-2027: chỉ GetRoleList — người dùng đích cần tra vai trò. */
  targetUserId?: string;
}

/** Gọi 1 action đọc ssoadmin; envelope OrganizeId = topOrganizeId của phiên. */
export async function callSsoAdmin<T = unknown>(
  operator: OperatorModel,
  action: SsoAdminReadAction,
  params: SsoAdminGridQuery = {},
): Promise<T> {
  const identity = ssoAdminIdentity(operator);
  if (!identity.topOrganizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức cấp cao nhất');
  const token = await getUserToken(operator);
  const data = {
    keyword: params.keyword ?? '',
    page: params.page ?? 1,
    rows: params.rows ?? 20,
    ...identity,
    // dot-2027: GetRoleList dùng userId làm người dùng ĐÍCH (gốc
    // SysRole/GetRoleList(orgId, userId)) nên ghi đè userId danh tính
    // phiên; các action khác không nhận targetUserId từ browser.
    ...(action === 'GetRoleList' && params.targetUserId
      ? { userId: params.targetUserId }
      : {}),
  };
  return baseApi().post(
    `/api/ssoadmin/${action}`,
    { AppId: BFF_APP_ID, OrganizeId: identity.topOrganizeId, Timestamp: formatDotNetTimestamp(), Data: data },
    z.unknown() as z.ZodType<T, z.ZodTypeDef, unknown>,
    { headers: { Authorization: `Bearer ${token}` } },
  );
}
