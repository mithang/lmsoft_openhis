import { z } from 'zod';
import { formatDotNetTimestamp, type OperatorModel } from '@his-next/shared-types';
import { baseApi } from './baseapi';
import { BFF_APP_ID, getUserToken } from './user-token';

/**
 * dot-162 — callSsoAdmin RÚT GỌN cho portal EMR (mẫu web-sso
 * lib/sso-admin.ts dot-142, chỉ 2 action ĐỌC): nhật ký hệ thống
 * GetSysLogGridJson (BaseAPI api/ssoadmin, Sys_Log lọc TopOrganizeId) +
 * vai trò GetRoleGridJson (chỉ đọc; CRUD vai trò ở cổng SSO).
 * JWT theo user thật; danh tính + topOrganizeId từ session server-side,
 * KHÔNG nhận từ browser (params bị identity ghi đè).
 */

export const SSO_ADMIN_READ_ACTIONS = ['GetSysLogGridJson', 'GetRoleGridJson', 'GetRoleList'] as const;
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
  /** dot-2026: chỉ GetRoleList — người dùng đích cần tra vai trò. */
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
    // dot-2026: GetRoleList dùng userId làm người dùng ĐÍCH (gốc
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

/* ---- Chuẩn hóa lưới {rows,total,page,records} (thuần, test được) ---- */

export interface SysLogRow {
  id: string;
  date: string | null;
  account: string | null;
  nickName: string | null;
  moduleName: string | null;
  type: string | null;
  ipAddress: string | null;
  result: boolean | null;
  description: string | null;
}

export interface RoleRow {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  px: number | null;
  zt: string | null;
}

const pick = (r: Record<string, unknown>, a: string, b: string) => r[a] ?? r[b] ?? null;

/** dot-193: che secret lỡ ghi trong Description nhật ký trước khi trả browser. */
export function redactLogDescription(v: string | null): string | null {
  if (!v) return v;
  return v
    .replace(/\b(password|passwd|pwd|mat\s*khau|token|secret|appsecret|authorization)\b(\s*[:=]\s*)\S+/gi, '$1$2***')
    .replace(/\bBearer\s+\S+/gi, 'Bearer ***');
}

// dot-2052: trường log/role object/mảng/không hữu hạn -> null
// (hiện '—') thay '[object Object]'/'Infinity'; chuỗi nguyên văn
// (rỗng -> null như cũ), số hữu hạn/bool (zt) giữ String(v).
const asStr = (v: unknown): string | null => {
  if (typeof v === 'string') return v === '' ? null : v;
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : null;
  if (typeof v === 'boolean') return String(v);
  return null;
};
const asId = (v: unknown): string => asStr(v) ?? '';

export function normalizeSysLog(raw: unknown): SysLogRow {
  const r = (raw ?? {}) as Record<string, unknown>;
  const result = pick(r, 'result', 'Result');
  return {
    id: asId(pick(r, 'id', 'Id')),
    date: asStr(pick(r, 'date', 'Date')),
    account: asStr(pick(r, 'account', 'Account')),
    nickName: asStr(pick(r, 'nickName', 'NickName')),
    moduleName: asStr(pick(r, 'moduleName', 'ModuleName')),
    type: asStr(pick(r, 'type', 'Type')),
    ipAddress: asStr(pick(r, 'ipAddress', 'IPAddress')),
    result: typeof result === 'boolean' ? result : null,
    description: redactLogDescription(asStr(pick(r, 'description', 'Description'))),
  };
}

export function normalizeRole(raw: unknown): RoleRow {
  const r = (raw ?? {}) as Record<string, unknown>;
  const px = pick(r, 'px', 'Px');
  return {
    id: asId(pick(r, 'id', 'Id')),
    name: asId(pick(r, 'name', 'Name')),
    code: asStr(pick(r, 'code', 'Code')),
    description: asStr(pick(r, 'description', 'Description')),
    px: typeof px === 'number' && Number.isFinite(px) ? px : null, // dot-2052
    zt: asStr(pick(r, 'zt', 'Zt')),
  };
}

export interface SsoAdminGrid<T> {
  rows: T[];
  total: number;
  page: number;
  records: number;
}

/** Chuẩn hóa envelope lưới backend; rows thiếu/rỗng → lưới rỗng trung thực. */
export function normalizeGrid<T>(raw: unknown, mapRow: (r: unknown) => T): SsoAdminGrid<T> {
  const r = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const rowsRaw = Array.isArray(r.rows) ? r.rows : [];
  // dot-2112: total/page/records gốc int (Pagination.cs) — finite trần
  // (dot-2052) còn nhận âm/lẻ/1e21 thành "Tổng số: -5 dòng · trang
  // 2.5/-2", records nhỏ hơn dòng thật thành tổng giả (mẫu sso
  // dot-2100/mrms dot-2111). Hỏng lùi mặc định cũ, hợp lệ giữ nguyên.
  const count = (v: unknown, min: number): number | null =>
    typeof v === 'number' && Number.isSafeInteger(v) && v >= min ? v : null;
  return {
    rows: rowsRaw.map(mapRow),
    total: count(r.total, 0) ?? 1,
    page: count(r.page, 1) ?? 1,
    records: Math.max(count(r.records, 0) ?? rowsRaw.length, rowsRaw.length),
  };
}
