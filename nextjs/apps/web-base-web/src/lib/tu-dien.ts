/**
 * Từ điển hệ thống Base Web — dot-132 (#145, research-17).
 *
 * Route gốc `/tu-dien` (ItemsData/Index + Form của Base Web .NET 5238) trước
 * đây là trang shell BLOCKED-NO-API kèm form giả chặn, trong khi dữ liệu từ
 * điển THẬT đã đọc được ở `/du-lieu-co-ban/sys-items` (BaseAPI
 * `POST api/system/GetItemDetailsList` qua BFF `GET /api/danh-muc/sys-items`;
 * probe-gate dot-132 2026-12-14: 72 loại / 388 mục con, khớp research-17 17i).
 *
 * Quyết định dot-132: KHÔNG redirect câm (mất giải thích phần ghi bị chặn).
 * `/tu-dien` thành trang cầu nối trung thực: giới thiệu + link rõ tới trang
 * Sys_Items thật (chỉ-đọc) + BlockedPanel cho phần GHI ItemsData
 * SubmitForm/DeleteForm (BLOCKED-NO-API, ghi #1 chờ quyết user). Hằng số ở
 * đây để trang và unit test dùng chung một nguồn — không hardcode dữ liệu
 * bệnh nhân/doanh nghiệp, số loại/mục chỉ là số probe ghi trong văn bản.
 */

/** Trang từ điển thật chỉ-đọc (72 loại Sys_Items qua GetItemDetailsList). */
export const SYS_ITEMS_HREF = '/du-lieu-co-ban/sys-items';

/** BFF của trang Sys_Items thật. */
export const SYS_ITEMS_BFF = 'GET /api/danh-muc/sys-items';

/** Nguồn dữ liệu thật phía backend của trang Sys_Items. */
export const SYS_ITEMS_SOURCE = 'hệ thống gốc';

/** Phần ghi gốc chưa có API cho BFF — giữ BLOCKED-NO-API (ghi #1). */
export const TU_DIEN_WRITE_ENDPOINT =
  'ItemsData/SubmitForm + DeleteForm → ISysItemsRepository / ISysItemsDetailRepository (Base Web 5238)';

export const TU_DIEN_WRITE_UNLOCK =
  'Thêm/sửa/xóa từ điển nằm trong cơ sở dữ liệu qua kho dữ liệu/dịch vụ nghiệp vụ của hệ thống Base Web gốc, không có điểm cuối API ghi cho máy chủ (ghi chờ quyết người dùng). Cần thêm điểm cuối API ghi (BaseAPI hoặc API riêng) hoặc giữ phần ghi ở hệ thống gốc; phần đọc đã có trang từ điển hệ thống thật ở trên.';
