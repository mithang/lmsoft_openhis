/**
 * CSRF parity X-10 (dot-2538, review80 slice2) — kiểm Origin/Referer
 * fail-closed cho request ghi /api/*, lớp tập trung ở middleware như
 * antiforgery filter của MVC gốc (Program.cs HOSP.Web AddAntiforgery +
 * [ValidateAntiForgeryToken] trên action ghi).
 *
 * Vì sao không token double-submit: mọi fetch ghi của UI (hàng chục
 * component + Shell) sẽ phải gắn header token và cookie token phải
 * mint/rotate theo session/adopt — xâm lấn rộng, dễ phá login/SSO.
 * Origin check là cơ chế chuẩn của framework BFF hiện đại (SvelteKit
 * csrf.checkOrigin, Astro checkOrigin, Django Origin/Referer check):
 * browser luôn gửi Origin trên POST và trang tấn công không giả/sửa
 * được header này, nên chặn lệch Origin đóng đúng đường CSRF ambient-
 * cookie. Cookie session SameSite=Lax (lib/session.ts) vẫn giữ làm
 * lớp 1; lớp này bịt lỗ same-site (cổng/subdomain khác cùng site vẫn
 * gửi cookie Lax kèm POST — vd cổng portal/SSO khác trên 127.0.0.1)
 * và làm phòng thủ chiều sâu nếu SameSite đổi sau này.
 *
 * Hợp đồng fail-closed:
 * - Sec-Fetch-Site có mặt mà không phải same-origin/none -> chặn
 *   (cross-site/same-site/giá trị lạ), kể cả Origin khớp.
 * - Origin ưu tiên; thiếu Origin mới xét Referer; thiếu cả hai,
 *   Origin "null"/hỏng/có path/userinfo, scheme không http(s), host
 *   đích thiếu/hỏng -> chặn. Client không phải browser (node/curl)
 *   muốn ghi phải khai Origin cùng cổng như browser thật — e2e
 *   global-setup đã khai; không có đường ghi server-to-server hợp lệ
 *   nào tới BFF này (BFF chỉ phục vụ browser của chính cổng).
 * - Host đích: X-Forwarded-Host đầu tiên nếu có (sau reverse proxy
 *   production Host là nội bộ, Origin là host công khai), không thì
 *   Host. Trang tấn công cross-site không đặt được hai header này
 *   (form không đặt header tùy ý; fetch đặt header lạ thì preflight
 *   CORS chặn trước). Chỉ so host:cổng, không so scheme: scheme công
 *   khai sau proxy không suy chắc được từ request nội bộ, và http->https
 *   cùng host không mở thêm đường tấn công khi cookie production đã
 *   Secure + SameSite=Lax.
 * - Không echo giá trị Origin/Referer/Host vào response (tránh phản
 *   chiếu header client khai vào body/log).
 *
 * Edge-safe: chỉ dùng Headers/URL chuẩn, không node:* — middleware
 * import trực tiếp được như lib/cookies.ts.
 */

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function isMutatingMethod(method: string): boolean {
  return MUTATING_METHODS.has(method.toUpperCase());
}

export type CsrfVerdict = { ok: true } | { ok: false; reason: string };

const FORBIDDEN = (reason: string): CsrfVerdict => ({ ok: false, reason });

/** Host đích chuẩn hóa (thường, bỏ khoảng trắng); hỏng -> null. */
function targetHost(headers: Headers): string | null {
  // dot-2869 (r155 X-22/X-23): X-Forwarded-Host trống/trắng (proxy
  // gắn header rỗng) coi như vắng, rơi về Host — trước đây header
  // rỗng đè mất Host hợp lệ thành missing-host chặn oan mọi ghi.
  // XFH có giá trị thật vẫn quyết định như dot-2538.
  const forwarded = headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const raw = forwarded ? forwarded : (headers.get('host') ?? '');
  const host = raw.trim().toLowerCase();
  // Host hợp lệ: hostname/IP[:cổng] hoặc [IPv6][:cổng]; ký tự lạ
  // (khoảng trắng, /, @, điều khiển) là header hỏng/giả -> fail-closed.
  if (!host || /[\s/@\\]/.test(host)) return null;
  // dot-2886 (r157 X-22/X-23): proxy đặt XFH không cổng +
  // X-Forwarded-Port 8443 thì Origin thật :8443 từng mismatch
  // chặn oan mọi ghi (cùng họ default-port dot-2869). Chỉ ghép
  // XFP khi XFH có giá trị và chưa mang cổng (XFH đã có cổng
  // thì không ghép tránh hai nguồn cổng; không XFH thì Host
  // quyết, XFP không xét). Phần tử đầu như XFH khi proxy chain;
  // XFP trống coi như vắng, port không phải số 1-65535 là
  // header hỏng -> fail-closed missing-host. Chuẩn hóa cổng
  // mặc định dot-2869 áp sau khi ghép ở checkSameOrigin.
  if (!forwarded) return host;
  const hasPort = host.startsWith('[')
    ? host.includes(']:')
    : host.includes(':');
  if (hasPort) return host;
  const forwardedPort = headers.get('x-forwarded-port');
  if (forwardedPort === null || forwardedPort.trim() === '') return host;
  const portText = forwardedPort.split(',')[0]?.trim() ?? '';
  if (!/^\d+$/.test(portText)) return null;
  const port = Number(portText);
  if (port < 1 || port > 65535) return null;
  return `${host}:${port}`;
}

export function checkSameOrigin(headers: Headers): CsrfVerdict {
  const secFetchSite = headers.get('sec-fetch-site')?.trim().toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return FORBIDDEN('sec-fetch-site');
  }
  const host = targetHost(headers);
  if (!host) return FORBIDDEN('missing-host');

  const origin = headers.get('origin');
  const candidate = origin ?? headers.get('referer');
  if (!candidate || candidate.trim() === 'null') return FORBIDDEN('missing-origin');

  let url: URL;
  try {
    url = new URL(candidate.trim());
  } catch {
    return FORBIDDEN('invalid-origin');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return FORBIDDEN('invalid-origin');
  }
  if (url.username || url.password) return FORBIDDEN('invalid-origin');
  // Origin header đúng chuẩn là serialized origin (không path/query/
  // fragment); có path là header tự chế -> chặn. Referer được phép path.
  if (origin !== null && (url.pathname !== '/' || url.search || url.hash)) {
    return FORBIDDEN('invalid-origin');
  }
  // dot-2869 (r155 X-22/X-23): cổng mặc định đúng scheme là cùng
  // endpoint — URL parser bỏ :443/:80 khỏi Origin nên Host/XFH
  // "his.example:443" (proxy gắn cổng tường minh) từng mismatch
  // chặn oan mọi ghi production. Chỉ gỡ cổng mặc định khớp
  // scheme của Origin/Referer; sai scheme (:80 đối https) hoặc
  // cổng thật khác vẫn mismatch fail-closed.
  const defaultPort = url.protocol === 'https:' ? ':443' : ':80';
  const normalizedHost = host.endsWith(defaultPort)
    ? host.slice(0, -defaultPort.length)
    : host;
  if (url.host.toLowerCase() !== normalizedHost) {
    return FORBIDDEN('origin-mismatch');
  }
  return { ok: true };
}

/**
 * dot-2869 (r155 X-23 audit): CSRF 403 ở middleware từng im lặng —
 * ghi bị chặn nguồn lạ không để vết, authz-audit chỉ chạy trong
 * base-bff sau session. Ghi 1 dòng JSON stdout như authz-audit:
 * chỉ ts/method/pathname/reason, KHÔNG echo Origin/Referer/Host/
 * cookie client khai. Pathname do client kiểm soát nên gỡ ký tự
 * điều khiển + cắt 200 ký tự chống log injection/phình log.
 * dot-2886 (r157): gỡ thêm U+2028/U+2029 (log parser tách dòng
 * theo separator) + bidi/format + \p{C} tổng quát còn sót —
 * pathname giả mạo được dòng audit là trái mục đích ghi vết.
 */
/**
 * dot-2899 (r159 X-23): pathname audit không echo PII/secret
 * client khai trong path — segment động đã biết thành template
 * ([account] là định danh người dùng, [sfxmCode]/[ypCode] mã
 * danh mục), segment dạng CCCD/SĐT (>=9 chữ số)/email/JWT/token
 * dài (>=32 ký tự base64url có cả chữ+số) thành [redacted].
 * Route tĩnh giữ nguyên để chẩn đoán endpoint bị probe.
 */
const DYNAMIC_AUDIT_SEGMENTS: Record<string, string> = {
  '/api/nguoi-dung': '[account]',
  '/api/danh-muc/thu-phi': '[sfxmCode]',
  '/api/danh-muc/thuoc': '[ypCode]',
};

function redactAuditSegment(segment: string, prefix: string): string {
  const dynamic = DYNAMIC_AUDIT_SEGMENTS[prefix];
  if (dynamic && segment) return dynamic;
  if (
    /^\+?\d{9,}$/.test(segment) ||
    /^%2b\d{9,}$/i.test(segment) ||
    segment.includes('@') ||
    /%40/i.test(segment) ||
    /^[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}$/.test(segment) ||
    (segment.length >= 32 &&
      /^[A-Za-z0-9_-]+$/.test(segment) &&
      /\d/.test(segment) &&
      /[A-Za-z]/.test(segment))
  ) {
    return '[redacted]';
  }
  return segment;
}

function cleanAuditPath(pathname: string): string {
  const segments = pathname.split('/');
  const redacted = segments
    .map((segment, i) =>
      redactAuditSegment(segment, segments.slice(0, i).join('/')),
    )
    .join('/');
  // dot-2892: cắt theo code point — slice UTF-16 cắt đôi
  // surrogate pair ở biên 200 thành lone surrogate trong log.
  return [...redacted.replace(/[\u2028\u2029\p{C}]/gu, '')]
    .slice(0, 200)
    .join('');
}

/** dot-2899: method/reason whitelist — U+2028/control không sống trong dòng JSON. */
function cleanAuditMethod(method: string): string {
  const upper = method.toUpperCase();
  return /^[A-Z]{1,16}$/.test(upper) ? upper : 'OTHER';
}

function cleanAuditReason(reason: string): string {
  return /^[a-z0-9-]{1,64}$/.test(reason) ? reason : 'unknown';
}

/**
 * dot-2899 (r159 X-23): validate IP chặt edge-safe (không
 * node:net cho middleware) tương đương isIP của
 * resolveWebClientIp — trước đây regex ký tự cho "999.999.999.999"/
 * "::::"/"deadbeef" vào trường ip audit. Zone id %eth0 bị từ
 * chối (không echo tên interface; isIP node nhận nhưng audit
 * không cần). IPv4 không leading-zero, IPv6 :: tối đa một lần,
 * đuôi IPv4 nhúng tính 2 nhóm.
 */
export function isValidAuditIp(value: string): boolean {
  if (!value || value.length > 45 || value.includes('%')) return false;
  const ipv4 = (text: string): boolean => {
    const parts = text.split('.');
    return (
      parts.length === 4 &&
      parts.every(
        (part) =>
          /^\d{1,3}$/.test(part) &&
          (part === '0' || !part.startsWith('0')) &&
          Number(part) <= 255,
      )
    );
  };
  if (!value.includes(':')) return ipv4(value);
  const halves = value.split('::');
  if (halves.length > 2) return false;
  const groups = (text: string): number | null => {
    if (text === '') return 0;
    const parts = text.split(':');
    let count = 0;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (part.includes('.')) {
        if (i !== parts.length - 1 || !ipv4(part)) return null;
        count += 2;
      } else if (/^[0-9a-fA-F]{1,4}$/.test(part)) {
        count += 1;
      } else {
        return null;
      }
    }
    return count;
  };
  const head = groups(halves[0]);
  if (head === null) return false;
  if (halves.length === 1) return head === 8;
  const tail = groups(halves[1]);
  return tail !== null && head + tail < 8;
}

/**
 * IP nguồn audit: hop đầu X-Forwarded-For hợp lệ, không thì
 * x-real-ip hợp lệ, không thì rỗng — cùng thứ tự/fallback
 * resolveWebClientIp (lib/client-ip) mà authz-audit dùng qua
 * base-bff. Chỉ chẩn đoán, không căn cứ auth (XFF giả được khi
 * không có proxy tin cậy).
 */
export function auditClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '';
  if (isValidAuditIp(forwarded)) return forwarded;
  const realIp = headers.get('x-real-ip')?.trim() ?? '';
  return isValidAuditIp(realIp) ? realIp : '';
}

export function auditCsrfForbidden(
  method: string,
  pathname: string,
  reason: string,
  headers?: Headers,
): void {
  // Audit stdout có chủ đích (mẫu authz-audit) — không phải log debug.
  // eslint-disable-next-line no-console
  console.info(
    JSON.stringify({
      type: 'csrf_audit',
      ts: new Date().toISOString(),
      method: cleanAuditMethod(method),
      pathname: cleanAuditPath(pathname),
      reason: cleanAuditReason(reason),
      // dot-2899: csrf_audit trước đây thiếu IP nguồn trong khi
      // write_audit/authz_audit đều có — chặn nguồn lạ là sự
      // kiện cần truy nguồn nhất.
      ip: headers ? auditClientIp(headers) : '',
    }),
  );
}

/**
 * dot-2892 (r158 X-23): ghi /api/* thiếu cả cookie BFF lẫn SSO
 * bị middleware chặn 401 TRƯỚC route/base-bff — audit
 * denied_401 của action nhạy cảm (dot-2771) và mọi vết của
 * doi-mat-khau/notice/thong-bao không bao giờ chạy cho probe
 * không cookie, trong khi CSRF 403 cùng lớp đã có csrf_audit
 * (dot-2869). Ghi 1 dòng write_audit như csrf_audit: chỉ
 * ts/method/pathname đã làm sạch/IP hop đầu, KHÔNG echo
 * Origin/Referer/Host/cookie. dot-2899: IP validate chặt
 * edge-safe + fallback x-real-ip qua auditClientIp (trước đây
 * regex ký tự nhận IP giả và XFF rác chặn mất x-real-ip thật).
 */
export function auditWriteDenied401(
  method: string,
  pathname: string,
  headers: Headers,
): void {
  // Audit stdout có chủ đích (mẫu csrf_audit) — không phải log debug.
  // eslint-disable-next-line no-console
  console.info(
    JSON.stringify({
      type: 'write_audit',
      ts: new Date().toISOString(),
      outcome: 'denied_401_no_cookie',
      method: cleanAuditMethod(method),
      pathname: cleanAuditPath(pathname),
      ip: auditClientIp(headers),
    }),
  );
}
