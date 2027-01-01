/** Tên cookie session BFF — hậu tố riêng từng cổng: các cổng cùng host 127.0.0.1 khác cổng,
 * cookie không phân biệt cổng nên tên chung bị cổng khác ghi đè, gây lỗi RSC prefetch.
 * Tách riêng để middleware (edge runtime) import được (không dùng node:*). */
export const SESSION_COOKIE = 'ohis_next_session_mrqc';

/**
 * Tên cookie phiên SSO .NET — nguồn: OperatorProvider (Lib.Services/Identity):
 * `_loginUserKey = AppId + "_" + "newtouch_loginuserkey_2016"`, SSO AppId là
 * `His.SSO` (BusinessConfig) nên cookie là `His.SSO_newtouch_loginuserkey_2016`.
 * Giá trị là token GUID; phiên thật nằm ở Redis key `OHIS:<token>`.
 * Chỉ là TÊN cookie (edge-safe) — middleware chỉ đọc tên, không validate.
 */
export const SSO_COOKIE = 'His.SSO_newtouch_loginuserkey_2016';

/**
 * Vòng 35 S1: header nội bộ mang đường trang hiện tại — CHỈ
 * middleware được đặt (ghi đè vô điều kiện cho điều hướng trang
 * còn cookie phiên, xóa giá trị client tự khai ở mọi nhánh khác)
 * để requireOperator giữ deep link khi cookie BFF chết mà cookie
 * SSO còn sống (residual vòng 34, mẫu web-base-web vòng 46 S1).
 * Đặt ở file này vì middleware edge-safe import được như hai tên
 * cookie trên; đích vẫn qua resolveAdoptTarget trước khi dùng.
 */
export const CURRENT_PATH_HEADER = 'x-ohis-current-path';
