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
 * KHÔNG fallback tổ chức đầu danh sách: header phiếu in sai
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
 *
 * dot-1519: logic khớp chuyển sang resolver dùng chung
 * lib/session-org.ts để menu và /chon-co-so hết lệch thứ tự/fallback
 * org đầu; API và hành vi của module này giữ nguyên.
 *
 * dot-1527: trùng exact organizeId khác tên/top trong resolver chung
 * cũng blocked 'org-ambiguous' (giống hệt nhau vẫn dùng); API/lý do
 * của module này không đổi, chỉ hết chọn bản exact đầu theo thứ tự.
 */
import {
  resolveSessionOrg,
  type SessionOrg,
  type SessionOrgName,
  type SessionOrgOperator,
} from './session-org';

export type TemperatureSheetOrg = SessionOrg;
export type TemperatureSheetOperator = SessionOrgOperator;
export type TemperatureSheetOrgName = SessionOrgName;

export const resolveTemperatureSheetOrgName = resolveSessionOrg;
