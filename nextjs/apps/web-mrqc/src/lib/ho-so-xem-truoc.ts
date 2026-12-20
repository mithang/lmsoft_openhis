/**
 * dot-135 #148 — hằng số trang cầu nối /ho-so/xem-truoc (research-18).
 *
 * Stub cũ ghi BLOCKED-JWT cho `MedicalCenterBlwsTree`, nhưng endpoint đó đã
 * wire thật cùng portal ở /cay-benh-an (dot-60) qua BFF /api/qc/cay-benh-an
 * (app-token His.NextJS → WebAPI.Manage 8016). Trang cầu nối tái dùng đúng
 * BFF/component đó — KHÔNG endpoint mới. Phần xem-trước TOÀN VĂN hồ sơ
 * (PreView/DCWriter) vẫn chưa có API đọc nội dung văn bản: giữ BlockedPanel
 * BLOCKED-NO-API, không nút giả.
 */
export const XEM_TRUOC_TREE_HREF = '/cay-benh-an';
export const XEM_TRUOC_TREE_BFF = '/api/qc/cay-benh-an';
export const XEM_TRUOC_TREE_ENDPOINT = 'hệ thống gốc';
export const XEM_TRUOC_DEFAULT_ZYH = '01000';
export const XEM_TRUOC_LIMIT_NOTE =
  'Trang này hiển thị cây văn bản bệnh án thật (nhóm loại mẫu + văn bản đã lập) — chưa phải xem-trước toàn văn hồ sơ.';
export const XEM_TRUOC_FULL_PREVIEW_UNLOCK =
  'Cần hệ thống gốc mở đường đọc nội dung toàn văn văn bản (phần xem trước của cổng kiểm soát chất lượng gốc) — hiện chưa có đường đọc tương đương.';
