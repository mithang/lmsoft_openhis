/**
 * dot-136 #149 — hằng số trang cầu nối /quan-tri/nguoi-dung/chon (research-18).
 *
 * Picker cây tổ chức (GetOrgUserTreeWithDept) vẫn trả data=null vì thiếu dữ
 * liệu demo (TopOrganizeId lệch — xem BlockedPanel trên trang, giữ nguyên).
 * Cầu nối tới danh sách người dùng thật cùng portal /quan-tri/nguoi-dung
 * (BaseAPI GetSysUserPage, dot-63) để không còn ngõ cụt — KHÔNG endpoint mới,
 * không cây giả.
 */
export const CHON_NGUOI_DUNG_TARGET_HREF = '/quan-tri/nguoi-dung';
export const CHON_NGUOI_DUNG_TARGET_LABEL = 'Mở danh sách người dùng hệ thống';
export const CHON_NGUOI_DUNG_LIMIT_NOTE =
  'Cây chọn người dùng theo tổ chức/khoa chưa tải được (thiếu dữ liệu demo). Trong lúc chờ, dùng danh sách người dùng hệ thống thật để tra cứu tài khoản.';
export const CHON_NGUOI_DUNG_TARGET_SOURCE =
  'POST api/sysuser/GetSysUserPage (BaseAPI, JWT theo user thật, chỉ đọc)';
