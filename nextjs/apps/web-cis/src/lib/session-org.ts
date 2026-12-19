/**
 * Resolver tên tổ chức của phiên từ OrgList (DB) — dùng chung cho
 * header phiếu nhiệt độ (dot-1499/1511), menu (dot-179) và
 * /chon-co-so.
 *
 * dot-1519: dot-1511 chỉ sửa thứ tự khớp cho phiếu nhiệt độ; hai điểm
 * hiển thị còn lại vẫn lệch: /chon-co-so dùng
 * find(organizeId === top || topOrganizeId === top) ?? orgs[0] nên tổ
 * chức con đứng trước tổ chức gốc thì hiện tên con, không khớp thì
 * hiện tổ chức đầu danh sách; /api/menu exact-match nhưng fallback
 * orgs[0]?.name nên không khớp vẫn hiện tên một cơ sở khác (trái
 * chính comment dot-179: không có tên thật thì organizeName=null để
 * UI fallback mã cắt ngắn). OrgList không bảo đảm thứ tự, nên cả ba
 * điểm nay dùng một resolver: exact organizeId trước, đúng một khớp
 * topOrganizeId thì dùng, nhiều khớp top không exact là mơ hồ —
 * không chọn theo thứ tự, không fallback tổ chức đầu danh sách.
 * Không đọc/bịa cấu hình tên cơ sở phía server (guard dot-1465).
 *
 * dot-1527: residual dot-1519 — trùng exact organizeId (dữ liệu hỏng)
 * vẫn lấy bản ghi đầu tiên nên tên hiển thị phụ thuộc thứ tự OrgList
 * (đảo thứ tự là đổi tên, một bản tên trống/một bản có tên còn lật
 * org-name-empty <-> ok). Nay nhiều bản exact khác tên (sau trim)
 * hoặc khác topOrganizeId (chuẩn hoá trim/thường) là mơ hồ
 * 'org-ambiguous' như nhiều khớp top — fail-closed, không chọn theo
 * thứ tự; các bản exact giống hệt nhau (cùng tên/top) vẫn dùng được
 * như một bản duy nhất, tên trống giống hệt vẫn 'org-name-empty'.
 */
export interface SessionOrg {
  organizeId?: string | null;
  topOrganizeId?: string | null;
  name?: string | null;
}

import { firstNonBlank } from './text-normalize';

export interface SessionOrgOperator {
  organizeId?: string | null;
  topOrganizeId?: string | null;
}

export type SessionOrgName =
  | { status: 'ok'; name: string }
  | {
      status: 'blocked';
      reason:
        | 'orglist-unavailable'
        | 'no-session-org'
        | 'org-not-found'
        | 'org-name-empty'
        | 'org-ambiguous';
    };

const norm = (v: unknown): string =>
  // dot-1662: mã/tên tổ chức số hoặc dòng OrgList null/sai kiểu
  // từng vỡ resolver cả menu/phiếu nhiệt độ.
  typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
    ? String(v).trim().toLowerCase()
    : '';
const nameText = (v: unknown): string =>
  typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
    ? String(v).trim()
    : '';

/**
 * Mã tổ chức phiên (dot-1578): topOrganizeId trước, trắng/đệm coi như
 * thiếu rồi lùi organizeId — cùng thứ tự resolver dưới đây và
 * resolveUserOrganizeId. Trước đây 17 route BFF còn
 * `operator.topOrganizeId ?? DEMO_ORGANIZE_ID` nên top chỉ-khoảng-trắng
 * gửi nguyên văn upstream, top đệm gửi đệm, top thiếu bỏ qua
 * organizeId thật mà rơi về tổ chức demo. Trả '' khi phiên không có
 * mã nào — caller tự quyết fallback demo/thiếu.
 */
export function sessionOrgCode(
  operator: SessionOrgOperator | null | undefined,
): string {
  return firstNonBlank(operator?.topOrganizeId, operator?.organizeId);
}

export function resolveSessionOrg(
  orgs: readonly SessionOrg[] | null | undefined,
  operator: SessionOrgOperator | null | undefined,
): SessionOrgName {
  if (!orgs) return { status: 'blocked', reason: 'orglist-unavailable' };
  const sessionOrgId = sessionOrgCode(operator).toLowerCase();
  if (!sessionOrgId) return { status: 'blocked', reason: 'no-session-org' };
  // Exact organizeId trước — tổ chức con khớp qua topOrganizeId không
  // được thắng tổ chức gốc chỉ vì đứng trước trong OrgList (dot-1511).
  // Trùng exact khác tên/top là dữ liệu hỏng mơ hồ (dot-1527): không
  // lấy bản đầu theo thứ tự; giống hệt nhau thì dùng như một bản.
  const exactMatches = orgs.filter(
    (o) => o !== null && typeof o === 'object' && norm(o.organizeId) === sessionOrgId,
  );
  let org: SessionOrg | undefined = exactMatches[0];
  if (org && exactMatches.length > 1) {
    const firstName = nameText(org.name);
    const firstTop = norm(org.topOrganizeId);
    const identical = exactMatches.every(
      (o) => nameText(o.name) === firstName && norm(o.topOrganizeId) === firstTop,
    );
    if (!identical) return { status: 'blocked', reason: 'org-ambiguous' };
  }
  if (!org) {
    const topMatches = orgs.filter(
      (o) => o !== null && typeof o === 'object' && norm(o.topOrganizeId) === sessionOrgId,
    );
    // dot-1652: bản trùng identical qua top (cùng organizeId/tên/top)
    // là một tổ chức như trùng exact dot-1527 — trước đây 2 bản sao
    // giống hệt nhau vẫn blocked org-ambiguous.
    const distinctTop = topMatches.filter(
      (o, i) =>
        topMatches.findIndex(
          (x) =>
            norm(x.organizeId) === norm(o.organizeId) &&
            nameText(x.name) === nameText(o.name) &&
            norm(x.topOrganizeId) === norm(o.topOrganizeId),
        ) === i,
    );
    if (distinctTop.length > 1) return { status: 'blocked', reason: 'org-ambiguous' };
    org = distinctTop[0];
  }
  if (!org) return { status: 'blocked', reason: 'org-not-found' };
  const name = nameText(org.name);
  if (!name) return { status: 'blocked', reason: 'org-name-empty' };
  return { status: 'ok', name };
}

/** Tên tổ chức phiên hoặc null khi không có nguồn thật khớp chặt. */
export function resolveSessionOrgName(
  orgs: readonly SessionOrg[] | null | undefined,
  operator: SessionOrgOperator | null | undefined,
): string | null {
  const resolved = resolveSessionOrg(orgs, operator);
  return resolved.status === 'ok' ? resolved.name : null;
}
