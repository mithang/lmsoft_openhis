import { z } from 'zod';
import { formatDotNetTimestamp, type OperatorModel } from '@his-next/shared-types';
import { baseApi } from './baseapi';
import { BFF_APP_ID, getUserToken } from './user-token';

/**
 * dot-2028 — callSsoAdmin RÚT GỌN cho portal PDS (mẫu EMR/MRMS/MRQC
 * dot-2026, gốc web-sso lib/sso-admin.ts): chỉ 1 action ĐỌC GetRoleList
 * (BaseAPI api/ssoadmin, gốc SysRole/GetRoleList(orgId, userId) —
 * checkstate/selected = vai trò người dùng đích đang giữ) để nối mục
 * "Vai trò đang giữ" ở chi tiết người dùng. Không mở thêm nhật ký hệ
 * thống/lưới vai trò (ngoài phạm vi vòng này); gán/bỏ vai trò là ghi ở
 * cổng SSO/quản trị. JWT theo user thật; danh tính + topOrganizeId từ
 * session server-side, KHÔNG nhận từ browser.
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

export interface SsoAdminQuery {
  /** Chỉ GetRoleList — người dùng đích cần tra vai trò. */
  targetUserId?: string;
}

/** Gọi action đọc ssoadmin; envelope OrganizeId = topOrganizeId của phiên. */
export async function callSsoAdmin<T = unknown>(
  operator: OperatorModel,
  action: SsoAdminReadAction,
  params: SsoAdminQuery = {},
): Promise<T> {
  const identity = ssoAdminIdentity(operator);
  if (!identity.topOrganizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức cấp cao nhất');
  const token = await getUserToken(operator);
  const data = {
    ...identity,
    // GetRoleList dùng userId làm người dùng ĐÍCH (gốc
    // SysRole/GetRoleList(orgId, userId)) nên ghi đè userId danh tính
    // phiên bằng targetUserId (tiền lệ web-sso buildSsoAdminData,
    // dot-2026 EMR/MRMS/MRQC).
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
