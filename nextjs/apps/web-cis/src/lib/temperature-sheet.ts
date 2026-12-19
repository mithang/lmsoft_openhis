/**
 * dot-1499 — header phiếu nhiệt độ (phiếu theo dõi 3 chỉ số).
 *
 * Gốc .NET: InpatientVitalSignsController.TemperatureChartIndex /
 * FullScreenTemperatureChartIndex đặt tên cơ sở vào ViewBag từ cấu hình
 * server, _TemperatureChartForCQ in tên đó ở dòng đầu phiếu, trên dòng
 * "Phiếu theo dõi 3 chỉ số". dot-1465 kết luận FE không đọc/bịa khóa cấu
 * hình đó và phiếu nhiệt độ chưa chuyển đổi (Partial còn lại).
 *
 * Chuyển đổi ở vòng này: tên cơ sở hiển thị lấy từ danh sách tổ chức
 * trong DB (OrgList, cùng nguồn menu/chon-co-so dot-1465), khớp chặt
 * với tổ chức của phiên đăng nhập (topOrganizeId, thiếu thì organizeId).
 * KHÔNG fallback tổ chức đầu danh sách như menu: header phiếu in sai
 * cơ sở tệ hơn không in. Thiếu nguồn thật (OrgList lỗi, phiên thiếu
 * mã tổ chức, không khớp tổ chức nào, tên trống) trả trạng thái
 * blocked tường minh để trang hiện panel chặn, không bịa tên.
 * Payload workspace/ghi sinh hiệu và BFF strip param cấu hình giữ nguyên.
 *
 * dot-1511 (điều kiện verify dot-1499 §4): OrgList không bảo đảm thứ
 * tự, nên find(organizeId || topOrganizeId) có thể gặp tổ chức con
 * (topOrganizeId = mã gốc) đứng trước tổ chức gốc và in tên tổ chức
 * con. Nay ưu tiên khớp exact organizeId với mã phiên trước; không có
 * exact mà nhiều tổ chức cùng khớp topOrganizeId thì blocked
 * 'org-ambiguous' (lý do thứ 5, mở rộng 4 lý do cũ) thay vì chọn theo
 * thứ tự danh sách; đúng một tổ chức khớp topOrganizeId thì dùng như cũ.
 */
export interface TemperatureSheetOrg {
  organizeId?: string | null;
  topOrganizeId?: string | null;
  name?: string | null;
}

export interface TemperatureSheetOperator {
  organizeId?: string | null;
  topOrganizeId?: string | null;
}

export type TemperatureSheetOrgName =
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

const norm = (v: string | null | undefined): string => (v ?? '').trim().toLowerCase();

export function resolveTemperatureSheetOrgName(
  orgs: readonly TemperatureSheetOrg[] | null | undefined,
  operator: TemperatureSheetOperator | null | undefined,
): TemperatureSheetOrgName {
  if (!orgs) return { status: 'blocked', reason: 'orglist-unavailable' };
  const sessionOrgId = norm(operator?.topOrganizeId) || norm(operator?.organizeId);
  if (!sessionOrgId) return { status: 'blocked', reason: 'no-session-org' };
  // dot-1511: exact organizeId trước — tổ chức con khớp qua
  // topOrganizeId không được thắng tổ chức gốc chỉ vì đứng trước.
  let org = orgs.find((o) => norm(o.organizeId) === sessionOrgId);
  if (!org) {
    const topMatches = orgs.filter((o) => norm(o.topOrganizeId) === sessionOrgId);
    if (topMatches.length > 1) return { status: 'blocked', reason: 'org-ambiguous' };
    org = topMatches[0];
  }
  if (!org) return { status: 'blocked', reason: 'org-not-found' };
  const name = (org.name ?? '').trim();
  if (!name) return { status: 'blocked', reason: 'org-name-empty' };
  return { status: 'ok', name };
}
