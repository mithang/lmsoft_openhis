import { isIP } from 'node:net';

/**
 * A093 GetWebClientIp (LoginController gốc HOSP.Web): đọc
 * X-Forwarded-For trước, RemoteIpAddress sau, không có -> "".
 * Route handler Next không lấy được RemoteIpAddress tin cậy
 * (standalone sau proxy), nên tương đương ở BFF là:
 * hop đầu của X-Forwarded-For, rồi x-real-ip (proxy đặt), else "".
 *
 * Fail-closed hơn gốc (gốc trả nguyên header, kể cả chain dài/chuỗi
 * rác): chỉ trả khi hop đầu là IP hợp lệ (node:net isIP, IPv4/IPv6);
 * rác/control -> thử nguồn sau, không echo nguyên header ra response
 * (tránh chèn header/log). Đây chỉ là IP hiển thị/chẩn đoán như gốc —
 * KHÔNG dùng làm căn cứ auth (XFF giả mạo được khi không có proxy
 * tin cậy đứng trước, đúng như gốc).
 */
export function resolveWebClientIp(headers: {
  get(name: string): string | null;
}): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const firstHop = forwarded.split(',')[0]?.trim() ?? '';
    if (isIP(firstHop)) return firstHop;
  }
  const realIp = headers.get('x-real-ip')?.trim() ?? '';
  return isIP(realIp) ? realIp : '';
}
