/** Tên cookie session BFF — hậu tố riêng từng cổng: các cổng cùng host 127.0.0.1 khác cổng,
 * cookie không phân biệt cổng nên tên chung bị cổng khác ghi đè, gây lỗi RSC prefetch.
 * Tách riêng để middleware (edge runtime) import được (không dùng node:*). */
export const SESSION_COOKIE = 'ohis_next_session_base_web';

/**
 * Tên cookie phiên SSO .NET — nguồn: OperatorProvider (Lib.Services/Identity):
 * `_loginUserKey = AppId + "_" + "newtouch_loginuserkey_2016"`, SSO AppId là
 * `His.SSO` (BusinessConfig) nên cookie là `His.SSO_newtouch_loginuserkey_2016`.
 * Giá trị là token GUID; phiên thật nằm ở Redis key `OHIS:<token>`.
 * Chỉ là TÊN cookie (edge-safe) — middleware chỉ đọc tên, không validate.
 */
export const SSO_COOKIE = 'His.SSO_newtouch_loginuserkey_2016';

/**
 * Vòng 46 S1: header request nội bộ mang đường trang hiện tại
 * (pathname + query) do middleware ghi đè cho mọi điều hướng
 * trang có cookie phiên — requireOperator dùng làm đích `next`
 * khi cookie phiên BFF còn đó nhưng record phía máy chủ đã
 * chết (hết trượt/trần tuyệt đối/khởi động lại tiến trình) mà
 * cookie SSO còn sống, để nhận lại phiên SSO đúng deep link
 * thay vì đá về biểu mẫu đăng nhập. Middleware luôn ghi đè
 * (không tin giá trị client tự khai) và đích vẫn qua
 * resolveSafeNextPath ở requireOperator.
 */
export const CURRENT_PATH_HEADER = 'x-ohis-current-path';
