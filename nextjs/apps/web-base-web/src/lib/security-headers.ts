/**
 * Vòng 40 S5: header bảo mật tập trung cho mọi response qua
 * middleware — trước đây toàn cổng không phát header nào
 * (src + next.config không có nosniff/Referrer-Policy/
 * Permissions-Policy/CSP/HSTS; web-base-hosp chỉ có
 * Referrer-Policy ở vài route auth). Trang quản trị và JSON
 * BFF đã xác thực vì thế bị trình duyệt đoán lại kiểu nội
 * dung (MIME sniffing), mang nguyên URL chứa mã tài khoản/
 * truy vấn lọc trong Referer khi rời cổng, và để mặc định
 * cho phép camera/micro/vị trí/thanh toán dù cổng không dùng.
 *
 * Hợp đồng (ghi đè bằng set, không append — một giá trị chốt
 * duy nhất, header yếu có sẵn không sống song song):
 * - X-Content-Type-Options: nosniff.
 * - Referrer-Policy: same-origin — giữ Referer nội bộ cho dự
 *   phòng CSRF browser cũ (lib/csrf.ts), cắt Referer khi điều
 *   hướng sang SSO/cổng khác.
 * - Permissions-Policy: tắt camera/microphone/geolocation/
 *   payment/usb/display-capture, các tính năng cổng không
 *   dùng (grep src không có getUserMedia/geolocation/payment).
 * - Content-Security-Policy tối thiểu không vỡ Next inline
 *   script/style: object-src 'none' (không object/embed),
 *   base-uri 'self' (chống chèn thẻ base đổi gốc URL tương
 *   đối), form-action 'self' (mọi biểu mẫu của cổng gửi cùng
 *   cổng; biểu mẫu bị chèn/sửa đích không gửi ra host lạ).
 *   Không khai script-src/style-src ở slice này: Next cần
 *   inline/eval theo môi trường, khai sai là vỡ trang —
 *   CSP đầy đủ cần nonce và kiểm live riêng.
 * - Strict-Transport-Security chỉ khi request thật sự qua
 *   https (X-Forwarded-Proto phần tử đầu là https sau reverse
 *   proxy vận hành thật, hoặc giao thức URL là https):
 *   http nội bộ/demo không bị khóa https oan. Không
 *   includeSubDomains/preload vì chưa biết các subdomain vận
 *   hành thật. Header giả trên http trực tiếp vô hại: trình
 *   duyệt bỏ qua HSTS nhận qua http.
 * - Cố ý KHÔNG đặt X-Frame-Options/frame-ancestors/CORP:
 *   vòng 39 S3 giữ khả năng nhúng cổng trong vỏ SSO (khác
 *   cổng là khác origin, SAMEORIGIN sẽ vỡ nhúng) — khóa
 *   khung là quyết định kiến trúc SSO riêng, không tự quyết
 *   ở đây. Residual clickjacking ghi ở test vòng 40 S5.
 *
 * Edge-safe: chỉ dùng Headers chuẩn, không node:* —
 * middleware import trực tiếp được như lib/csrf.ts.
 */

const PERMISSIONS_POLICY =
  'camera=(), microphone=(), geolocation=(), payment=(), usb=(), display-capture=()';
const CONTENT_SECURITY_POLICY =
  "object-src 'none'; base-uri 'self'; form-action 'self'";
const STRICT_TRANSPORT_SECURITY = 'max-age=31536000';

/** Request có thật sự đi qua https hay không (xem đầu file). */
function isHttpsRequest(requestHeaders: Headers, protocol?: string): boolean {
  const forwardedProto = requestHeaders
    .get('x-forwarded-proto')
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto) return forwardedProto === 'https';
  return protocol === 'https:';
}

/**
 * Gắn header bảo mật vào response middleware (qua thẳng,
 * rewrite, 401, 403 đều qua đây) và trả lại chính response
 * đó để wiring ở middleware giữ nguyên hình dạng return cũ.
 */
export function applySecurityHeaders<T extends { headers: Headers }>(
  res: T,
  requestHeaders: Headers,
  protocol?: string,
): T {
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'same-origin');
  res.headers.set('Permissions-Policy', PERMISSIONS_POLICY);
  res.headers.set('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  if (isHttpsRequest(requestHeaders, protocol)) {
    res.headers.set('Strict-Transport-Security', STRICT_TRANSPORT_SECURITY);
  }
  return res;
}
