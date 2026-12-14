/**
 * dot-136 #149 — hằng số trang cầu nối /danh-muc/lien-ket-phi (research-18).
 *
 * Liên kết phí trang đầu (MrFeeRel, DB MRMS nội bộ) vẫn BLOCKED-NO-API, giữ
 * BlockedPanel. Cầu nối tới /danh-muc/phi — danh mục phí/giá dịch vụ HIS dữ
 * liệu thật cùng portal (BFF /api/danh-muc/phi ← Manage GetChargeItemPage,
 * dot-118) để tra cứu mã phí khi đối chiếu liên kết.
 */
export const LIEN_KET_PHI_TARGET_HREF = '/danh-muc/phi';
export const LIEN_KET_PHI_TARGET_LABEL = 'Mở danh mục phí / giá dịch vụ';
export const LIEN_KET_PHI_LIMIT_NOTE =
  'Liên kết phí trang đầu với phí HIS chưa kết nối được. Trong lúc chờ, tra cứu mã phí và giá dịch vụ ở danh mục phí thật — chưa phải bảng liên kết MrFeeRel.';
export const LIEN_KET_PHI_TARGET_SOURCE =
  'BFF /api/danh-muc/phi ← GetChargeItemPage (WebAPI.Manage 8016, chỉ đọc)';
