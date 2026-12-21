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
  /** Danh tính dòng — luôn có thật (xem normalizeOrg), không bao giờ null/rỗng. */
  organizeId: string;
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

/**
 * Chuẩn hóa 1 dòng SysOrgVo thô — fail-closed (dot-2243, đóng residual
 * lọc lặng còn lại sau dot-2236 strict ở tầng baseapi).
 *
 * Spec .NET trực tiếp: OrgServiceController.GetOrgListAsync trả
 * BusResult<List<SysOrgVo>> (OrgServiceController.cs:41), Data =
 * SysOrgDmnService.GetOrganizeList(...) — entities Sys_Organize zt="1"
 * Adapt<List<SysOrgVo>>() rồi gán tay OrganizeId = entities[i].Id
 * (SysOrgDmnService.cs:11-30); Id là khóa chính string không nullable
 * (SysOrganizeEntity.cs). Nên mọi dòng thật luôn là object có
 * organizeId chuỗi không rỗng; dòng null/vô hướng/mảng hoặc thiếu
 * danh tính là payload lệch spec — ném lỗi tường minh (caller
 * /api/orgs 502, /chon-co-so panel lỗi) thay vì bỏ lặng thành danh
 * sách thiếu dòng giả thành công.
 *
 * Field còn lại của SysOrgVo đều string? (SysOrgVo.cs) nên giữ
 * nullable nguyên trạng qua guard shared-types hiện hành (số hữu hạn
 * → chuỗi, rác bool/Infinity/object/mảng → null) — không siết field
 * nào ngoài danh tính organizeId.
 */
export function normalizeOrg(raw: unknown): OrgItem {
  const parsed = SysOrgVoSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Dữ liệu tổ chức từ BaseAPI không đúng định dạng SysOrgVo');
  }
  const v: SysOrgVo = parsed.data;
  if (!v.organizeId || !v.organizeId.trim()) {
    throw new Error('Dữ liệu tổ chức từ BaseAPI thiếu mã tổ chức (organizeId)');
  }
  return {
    organizeId: v.organizeId,
    topOrganizeId: v.topOrganizeId ?? null,
    code: v.code ?? null,
    name: v.name ?? null,
    parentId: v.parentId ?? null,
    zt: v.zt ?? null,
  };
}

/**
 * Chuẩn hóa danh sách OrgList thô — fail-closed (dot-2243): controller
 * luôn trả List<SysOrgVo> (không có nhánh Data=null như menu), nên
 * null/không phải mảng là lệch spec → ném lỗi, không giả thành rỗng.
 * Rỗng thật [] giữ nguyên []; bất kỳ dòng rác/thiếu danh tính nào
 * cũng ném lỗi qua normalizeOrg, không lọc lặng.
 */
export function normalizeOrgList(raw: unknown): OrgItem[] {
  if (!Array.isArray(raw)) {
    throw new Error('Danh sách tổ chức từ BaseAPI không phải mảng SysOrgVo');
  }
  return raw.map((item) => normalizeOrg(item));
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
