import { z } from 'zod';
import { formatDotNetTimestamp, type OperatorModel } from '@his-next/shared-types';
import { baseApi } from './baseapi';
import { hasNonNullSecretField } from './secret-guard';
import { stripPayload } from './strip-payload';
import {
  BFF_APP_ID,
  callWithUserToken,
  normalizedIdentityText,
  normalizedRoleIdList,
  normalizedUserOrganizeId,
} from './user-token';

/**
 * dot-193 — callSsoAdmin RÚT GỌN cho portal MRQC (mẫu web-sso
 * lib/sso-admin.ts dot-142, chỉ 2 action ĐỌC): nhật ký hệ thống
 * GetSysLogGridJson (BaseAPI api/ssoadmin, Sys_Log lọc TopOrganizeId) +
 * vai trò GetRoleGridJson; vòng 18 S2 thêm ghi UpdateUserRole
 * (callSsoAdminUpdateUserRole, ngoài allowlist đọc).
 * JWT theo user thật; danh tính + topOrganizeId từ session server-side,
 * KHÔNG nhận từ browser (params bị identity ghi đè).
 */

export const SSO_ADMIN_READ_ACTIONS = [
  'GetSysLogGridJson',
  'GetRoleGridJson',
  'GetRoleList',
  // Vòng 18 S1 (mục 34): cây chọn người dùng tổ chức > khoa >
  // người dùng, chỉ đọc (xem lib/user-selector.ts).
  'GetSysUserSelectorTree',
] as const;
export type SsoAdminReadAction = (typeof SSO_ADMIN_READ_ACTIONS)[number];

export function isSsoAdminReadAction(v: unknown): v is SsoAdminReadAction {
  return typeof v === 'string' && (SSO_ADMIN_READ_ACTIONS as readonly string[]).includes(v);
}

/** Danh tính server-side gắn vào Data của mọi request ssoadmin. */
export function ssoAdminIdentity(operator: OperatorModel) {
  return {
    // Vòng 13 S1: danh tính envelope chuẩn hóa hai đầu cùng
    // luật với JWT user (user-token.ts), không mã thô kẹp
    // khoảng trắng/vô hình lệch danh tính token đã cấp.
    userCode:
      normalizedIdentityText(operator.userCode) ||
      normalizedIdentityText(operator.userName),
    userId: normalizedIdentityText(operator.userId),
    staffId: normalizedIdentityText(operator.staffId),
    // Vòng 12 S1: cùng mã đã chuẩn hóa với JWT user, không mã thô.
    topOrganizeId: normalizedUserOrganizeId(operator),
    // Vòng 68 S1: mã vai trò chuẩn hóa cùng luật danh tính —
    // trắng/bẩn giữa chuỗi bị loại, mã kẹp đệm bỏ đệm, khử
    // trùng; không gửi mã vai trò thô vào Data ssoadmin.
    roleIdList: normalizedRoleIdList(operator.roleIdList),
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
  /** Vòng 18 S1: chỉ GetSysUserSelectorTree — mã vai trò (keyValue gốc). */
  keyValue?: string;
  isShowEmpty?: boolean;
  isExpand?: boolean;
  isContansChildOrg?: boolean;
}

/** Gọi 1 action đọc ssoadmin; envelope OrganizeId = topOrganizeId của phiên. */
export async function callSsoAdmin<T = unknown>(
  operator: OperatorModel,
  action: SsoAdminReadAction,
  params: SsoAdminGridQuery = {},
): Promise<T> {
  const identity = ssoAdminIdentity(operator);
  if (!identity.topOrganizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức cấp cao nhất');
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
    // Vòng 18 S1: cây chọn người dùng — keyValue là mã vai trò cần
    // đánh dấu checkstate; gốc MRQC chỉ cần keyValue, backend
    // ssoadmin còn đòi from=rolerelatioinuser nên BFF tự gắn khi có
    // keyValue. Tổ chức vẫn từ phiên (OrganizeId envelope +
    // topOrganizeId danh tính), trình duyệt không khai orgId được.
    ...(action === 'GetSysUserSelectorTree'
      ? {
          ...(params.keyValue
            ? { keyValue: params.keyValue, from: 'rolerelatioinuser' }
            : {}),
          isShowEmpty: params.isShowEmpty ?? false,
          isExpand: params.isExpand ?? true,
          isContansChildOrg: params.isContansChildOrg ?? true,
        }
      : {}),
  };
  // Vòng 54 S1: JWT user qua callWithUserToken (wrapper vòng 53)
  // — token chết phía máy chủ (401/INVALIDTOKEN/TOKEN_IS_EXPIRED)
  // thì hủy đúng token hỏng, xin lại, thử lại đúng 1 lần; lỗi
  // khác (kể cả 40001 phân quyền) không thử lại.
  return callWithUserToken(operator, (token) =>
    baseApi().post(
      `/api/ssoadmin/${action}`,
      { AppId: BFF_APP_ID, OrganizeId: identity.topOrganizeId, Timestamp: formatDotNetTimestamp(), Data: data },
      z.unknown() as z.ZodType<T, z.ZodTypeDef, unknown>,
      { headers: { Authorization: `Bearer ${token}` } },
    ),
  );
}

/**
 * Vòng 18 S2 (mục 35 SysUser/UpdateUserRole): action GHI duy nhất
 * của BFF ssoadmin MRQC, tách khỏi allowlist đọc ở trên. Backend đã
 * có sẵn SsoAdminController.UpdateUserRole (port từ
 * SysUserBaseController.UpdateUserRole gốc: keyValue=userId đích,
 * organizeId, roleList, userCode người thao tác) nên không cần
 * endpoint backend mới. organizeId + userCode lấy từ session
 * server-side, browser không khai được; roleList phải qua
 * validateRoleAssignment ở route trước khi gọi (service gốc lọc
 * thầm id lạ). Ack gốc là chuỗi thành công; rỗng/sai kiểu là lệch
 * spec -> ném lỗi, không success giả.
 */
export async function callSsoAdminUpdateUserRole(
  operator: OperatorModel,
  args: { targetUserId: string; roleIds: string[] },
): Promise<string> {
  const identity = ssoAdminIdentity(operator);
  if (!identity.topOrganizeId) throw new Error('Phiên đăng nhập thiếu mã tổ chức cấp cao nhất');
  if (!identity.userCode) throw new Error('Phiên đăng nhập thiếu mã người thao tác');
  const data = {
    ...identity,
    keyValue: args.targetUserId,
    organizeId: identity.topOrganizeId,
    roleList: args.roleIds,
  };
  // Vòng 54 S1: đường GHI cũng qua callWithUserToken nhưng wrapper
  // chỉ thử lại khi lỗi xác thực token rõ ràng (401/INVALIDTOKEN/
  // TOKEN_IS_EXPIRED — middleware/envelope từ chối trước khi
  // action chạy, request chưa được xử lý nên không ghi trùng);
  // lỗi khác không thử lại.
  const ack = await callWithUserToken(operator, (token) =>
    baseApi().post(
      '/api/ssoadmin/UpdateUserRole',
      { AppId: BFF_APP_ID, OrganizeId: identity.topOrganizeId, Timestamp: formatDotNetTimestamp(), Data: data },
      z.unknown() as z.ZodType<unknown, z.ZodTypeDef, unknown>,
      { headers: { Authorization: `Bearer ${token}` } },
    ),
  );
  if (typeof ack !== 'string' || !ack.trim()) {
    throw new Error('Hệ thống gốc không xác nhận kết quả cập nhật vai trò');
  }
  return ack.trim();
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
    // mrqc r59 s4: giá trị dừng trước &tham-số=/;tham-số= kế
    // tiếp (URI otpauth secret=...&issuer=... giữ issuer lành
    // tính), phần chứa &/; không dạng tham số vẫn che trọn.
    .replace(/\b(password|passwd|pwd|mat\s*khau|token|secret|appsecret|authorization)\b(\s*[:=]\s*)[^\s&;]+(?:[&;](?![A-Za-z][A-Za-z0-9_.-]*=)[^\s&;]*)*/gi, '$1$2***')
    .replace(/\bBearer\s+\S+/gi, 'Bearer ***');
}

// dot-1871: giá trị toàn khoảng trắng (cột char đệm hệ gốc) coi như vắng như
// '' trước đây — nếu không, date '   ' truthy lọt qua kiểm tra ở SsoAdminGrids
// vào formatCellValue thay vì '—'; giá trị thật kể cả đệm hai đầu giữ nguyên văn.
// dot-2056: chỉ chuỗi thật (giữ đệm hai đầu, trắng -> null) / số hữu
// hạn; bool/object/mảng/Infinity trước đây String(v) thành
// 'true'/'[object Object]'/'1'/'Infinity' ở account/date/zt trả browser.
const asStr = (v: unknown): string | null => {
  if (typeof v === 'string') return v.trim() === '' ? null : v;
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return null;
};

export function normalizeSysLog(raw: unknown): SysLogRow {
  const r = (raw ?? {}) as Record<string, unknown>;
  const result = pick(r, 'result', 'Result');
  return {
    id: asStr(pick(r, 'id', 'Id')) ?? '',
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
    id: asStr(pick(r, 'id', 'Id')) ?? '',
    name: asStr(pick(r, 'name', 'Name')) ?? '',
    code: asStr(pick(r, 'code', 'Code')),
    description: asStr(pick(r, 'description', 'Description')),
    px: typeof px === 'number' && Number.isFinite(px) ? px : null,
    zt: asStr(pick(r, 'zt', 'Zt')),
  };
}

export interface SsoAdminGrid<T> {
  rows: T[];
  total: number;
  page: number;
  records: number;
}

/**
 * dot-2164 (partial-fix118, residual verify157; mẫu web-mrms
 * dot-2163): chuẩn hóa envelope lưới backend fail-closed. Spec gốc
 * SsoAdminController (HIS.BaseAPI): GetRoleGridJson trả
 * BusResult<RoleGridResult> rows = List<SysRoleEntity> Skip/Take
 * (?? new List khi service null), records = list.Count sau lọc,
 * page = q.page, total = ceil(records / q.rows); GetSysLogGridJson
 * rows = list ?? new List, records = count(1) cùng điều kiện lọc,
 * page chuẩn hóa >= 1, total = ceil(records / rows-trang). BFF luôn
 * gửi page >= 1 và rows 1..100 (route BodySchema + callSsoAdmin mặc
 * định 1/20) và api-client chỉ trả envelope.data khi BusResult code
 * 10000 (Fail đã ném lỗi), nên payload thành công luôn là object
 * {rows: mảng object, total/page/records int} với records >=
 * rows.length, records = 0 <=> total = 0 + rows rỗng thật, trang
 * vượt cuối (rows rỗng, records > 0, page > total) hợp lệ. Trước
 * đây payload lạ (raw null/chuỗi, rows thiếu/không phải mảng, dòng
 * rác, total/page/records hỏng lùi fallback, records < rows.length
 * nâng bằng Math.max, total 0 thật nâng thành 1) bị nuốt thành lưới
 * rỗng/tổng giả mà route vẫn ok:true. Lệch spec -> ném lỗi để route
 * trả 502 tường minh; [] thật (total 0, records 0) giữ nguyên.
 */
export function normalizeGrid<T>(raw: unknown, mapRow: (r: unknown) => T): SsoAdminGrid<T> {
  const bad = () => new Error('Dữ liệu lưới trả về không đúng định dạng');
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw bad();
  // mrqc r6 s4: normalizeSysLog/Role pick field nên field bí mật
  // non-null cấp trên/dòng/lồng/chuỗi JSON bị drop thầm thành lưới
  // thành công giả; lệch spec ném lỗi như các shape hỏng khác.
  // Bí mật null/thiếu, [] rỗng thật và Description chứa token=...
  // (chuỗi không phải JSON, được redactLogDescription che) giữ.
  // mrqc r35 s4: guard nay nhận diện cặp trần/URL query/PGP
  // MESSAGE trong văn xuôi nên Description nhật ký chứa
  // token=.../session=... bị chặn oan cả lưới trước khi kịp che
  // như hợp đồng r6/r22 — che đúng field description/Description
  // của từng dòng bằng stripPayload trước guard và mapRow nhận
  // bản đã che; bí mật ở mọi field khác vẫn ném lỗi fail-closed.
  const rawRecord = raw as Record<string, unknown>;
  const rowsInput = Array.isArray(rawRecord.rows)
    ? rawRecord.rows.map((row) => {
        if (!row || typeof row !== 'object' || Array.isArray(row)) return row;
        const copy = { ...(row as Record<string, unknown>) };
        for (const key of ['description', 'Description']) {
          if (typeof copy[key] === 'string') {
            copy[key] = stripPayload(copy[key]);
          }
        }
        return copy;
      })
    : rawRecord.rows;
  if (hasNonNullSecretField({ ...rawRecord, rows: rowsInput })) throw bad();
  const r: Record<string, unknown> = { ...rawRecord, rows: rowsInput };
  if (!Array.isArray(r.rows)) throw bad();
  const rowsRaw: Record<string, unknown>[] = [];
  for (const row of r.rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw bad();
    rowsRaw.push(row as Record<string, unknown>);
  }
  const count = (v: unknown, min: number): number => {
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < min) throw bad();
    return v;
  };
  const total = count(r.total, 0);
  const page = count(r.page, 1);
  const records = count(r.records, 0);
  if (records < rowsRaw.length) throw bad();
  if ((records === 0) !== (total === 0)) throw bad();
  return { rows: rowsRaw.map(mapRow), total, page, records };
}
