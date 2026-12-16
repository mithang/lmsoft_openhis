/** Tên cookie session BFF — hậu tố riêng từng cổng: các cổng cùng host 127.0.0.1 khác cổng,
 * cookie không phân biệt cổng nên tên chung bị cổng khác ghi đè, gây lỗi RSC prefetch.
 * Tách riêng để middleware (edge runtime) import được (không dùng node:*). */
export const SESSION_COOKIE = 'ohis_next_session_sett';

/**
 * Tên cookie phiên SSO .NET — nguồn: OperatorProvider (Lib.Services/Identity):
 * `_loginUserKey = AppId + "_" + "newtouch_loginuserkey_2016"`, SSO AppId là
 * `His.SSO` (BusinessConfig) nên cookie là `His.SSO_newtouch_loginuserkey_2016`.
 * Giá trị là token GUID; phiên thật nằm ở Redis key `OHIS:<token>`.
 * Chỉ là TÊN cookie (edge-safe) — middleware chỉ đọc tên, không validate.
 * (dot-89, theo mẫu dot-84 web-sso.)
 */
export const SSO_COOKIE = 'His.SSO_newtouch_loginuserkey_2016';
