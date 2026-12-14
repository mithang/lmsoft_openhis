/**
 * dot-136 #149 — hằng số trang cầu nối /phi-mo (research-18).
 *
 * Báo cáo phí mổ gốc chạy Report Server (BLOCKED-NO-API, giữ BlockedPanel).
 * Cầu nối tới /mau-phi — danh mục hạng mục phí chung dữ liệu thật cùng
 * portal (Manage GetChargeItemPage, dot-133) để tra cứu khoản phí/đơn giá.
 * KHÔNG cầu nối tới /bao-cao: trang đó tự nó vẫn là stub Report Server
 * (kiểm chứng dot-136), link tới đó chỉ đổi ngõ cụt này sang ngõ cụt khác.
 */
export const PHI_MO_TARGET_HREF = '/mau-phi';
export const PHI_MO_TARGET_LABEL = 'Mở mẫu phí mổ / danh mục hạng mục phí';
export const PHI_MO_LIMIT_NOTE =
  'Báo cáo phí mổ theo ca/khoa/thời gian chưa có (Report Server chưa mở). Trong lúc chờ, tra cứu khoản phí và đơn giá ở danh mục hạng mục phí thật — chưa phải báo cáo phí theo ca mổ.';
export const PHI_MO_TARGET_SOURCE = 'GetChargeItemPage (WebAPI.Manage 8016, chỉ đọc)';
