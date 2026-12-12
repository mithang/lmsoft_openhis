import { SysOrgVoSchema, type SysOrgVo } from '@his-next/shared-types';
import type { OperatorModel } from '@his-next/shared-types';
import { buildLoginStatusOprForOperator, getOrgListForOperator } from './baseapi';

/**
 * Tổ chức hiện tại + tổ chức con — dot-58 #63 (trang /chon-co-so).
 *
 * Dữ liệu thật đã probe 2026-12-13 (xem /tmp/dot58-probe-report.md):
 * - `OrgList` POST api/organize/OrgList: code 10000, `data: []` — RỖNG ĐÚNG
 *   trên demo (chỉ 1 org zt=1, không có org con nào thỏa TopOrganizeId).
 * - `BuildLoginStatusOpr` POST api/login/BuildLoginStatusOpr (Data = UserId):
 *   code 10000, OperatorModel organizeId = topOrganizeId = 6d5752a7-…,
 *   needChooseOrgFlag = false.
 * - Chuỗi đổi context FAIL (envelope OrganizeId bị API bỏ qua; SwithOrg 8/9
 *   portal là stub đơn-org) → KHÔNG build luồng đổi sang org khác, KHÔNG nút
 *   "Đổi cơ sở", KHÔNG gọi SwithOrg. Trang chỉ hiện org hiện tại + trạng thái
 *   "không có tổ chức con" trung thực.
 */

export interface OrgItem {
  organizeId: string | null;
  topOrganizeId: string | null;
  code: string | null;
  name: string | null;
  parentId: string | null;
  zt: string | null;
}

export interface OrgsPayload {
  currentOrganizeId: string | null;
  topOrganizeId: string | null;
  needChooseOrgFlag: boolean;
  orgs: OrgItem[];
}

/** OperatorModel + cờ needChooseOrgFlag (schema passthrough nên field có thật nhưng không khai trong type). */
export type OperatorModelWithOrgFlag = OperatorModel & { needChooseOrgFlag?: boolean | null };

/** Chuẩn hóa 1 dòng SysOrgVo thô → null nếu sai định dạng (bỏ dòng, không vỡ cả danh sách). */
export function normalizeOrg(raw: unknown): OrgItem | null {
  const parsed = SysOrgVoSchema.safeParse(raw);
  if (!parsed.success) return null;
  const v: SysOrgVo = parsed.data;
  return {
    organizeId: v.organizeId ?? null,
    topOrganizeId: v.topOrganizeId ?? null,
    code: v.code ?? null,
    name: v.name ?? null,
    parentId: v.parentId ?? null,
    zt: v.zt ?? null,
  };
}

/** Chuẩn hóa danh sách OrgList thô: null / không phải mảng / phần tử lỗi → []. */
export function normalizeOrgList(raw: unknown): OrgItem[] {
  if (!Array.isArray(raw)) return [];
  const out: OrgItem[] = [];
  for (const item of raw) {
    const n = normalizeOrg(item);
    if (n) out.push(n);
  }
  return out;
}

/** Ghép OperatorModel + OrgList thô thành payload trả cho trang / BFF route. */
export function buildOrgsPayload(operator: OperatorModelWithOrgFlag, orgListRaw: unknown): OrgsPayload {
  const flag = operator.needChooseOrgFlag;
  return {
    currentOrganizeId: operator.organizeId ?? operator.topOrganizeId ?? null,
    topOrganizeId: operator.topOrganizeId ?? null,
    needChooseOrgFlag: flag === true,
    orgs: normalizeOrgList(orgListRaw),
  };
}

/**
 * Lấy dữ liệu thật cho /chon-co-so: OrgList + BuildLoginStatusOpr bằng JWT
 * theo user thật (xem baseapi.ts). Ném lỗi upstream — caller (route BFF /
 * page) chuyển thành 502 / panel lỗi, KHÔNG giấu lỗi thành danh sách rỗng.
 */
export async function fetchOrgsData(operator: OperatorModel): Promise<OrgsPayload> {
  const [orgsRaw, freshOperator] = await Promise.all([
    getOrgListForOperator(operator),
    buildLoginStatusOprForOperator(operator),
  ]);
  return buildOrgsPayload(freshOperator, orgsRaw);
}
