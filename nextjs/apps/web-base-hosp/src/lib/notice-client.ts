import {
  canonicalNoticeHubKeyPart,
  hasBadNoticeIdentityChars,
  hasDeceptiveInvisibleNoticeChars,
  hasInvisibleNoticeChars,
  hasLoneSurrogate,
  sanitizeHubErrorText,
  stripInvisibleNoticeChars,
} from './notice-realtime';

/**
 * dot-2474 review vòng 59 (Notice A114/A115 + Error A067): quyết
 * định phía client cho trang thông báo, thuần để test được.
 *
 * Đối chiếu gốc: ErrorController.Forbidden chỉ Content("Forbidden"),
 * HandlerAuthorizeAttribute từ chối quyền bằng Content alert "không
 * đủ quyền, truy cập bị từ chối" thay toàn bộ kết quả action —
 * không có redirect 403 ở gốc và [HandlerAuthorize] tại HOSP.Web
 * đang bị comment. Trang /forbidden (dot-2459) là bề mặt tương
 * đương phía Next; trước dot này nó mồ côi: BFF trả 403
 * NO_ORGANIZE/NO_USER cho đường đọc thông báo mà UI chỉ hiện lỗi
 * inline kèm nút thử lại không bao giờ thành công. Nay đường đọc
 * (NoticeCenter/NoticeRealtime) nhận 403 thì chuyển sang
 * /forbidden như kết quả thay toàn trang của gốc; form gửi giữ
 * lỗi inline để không mất nội dung đang soạn (lệch có chủ đích,
 * an toàn hơn alert thay trang của gốc).
 *
 * 401/403 ở negotiate realtime là terminal (phiên chết/thiếu cơ
 * sở-mã người dùng): tự nối lại 12 lần như trước chỉ hammer BFF.
 * Chỉ lỗi upstream/mạng (502/500/không có status) mới tự nối lại.
 */
export function forbiddenRedirectPath(status: number): string | null {
  return status === 403 ? '/forbidden' : null;
}

/**
 * dot-2838 (review151 X-16): kind loi negotiate deterministic
 * phía BFF — IDENTITY_CONFIG (production thieu secret ticket,
 * 502) thu lai khong doi ket qua nen terminal ngay + nut thu
 * cong, khong hammer negotiate 12 lan nhu loi UPSTREAM 502
 * tam thoi (van retry theo isRetryableNoticeStatus).
 */
export function isTerminalNoticeNegotiateKind(kind: unknown): boolean {
  return kind === 'IDENTITY_CONFIG';
}

export function isRetryableNoticeStatus(status: number | null): boolean {
  // dot-2582: trước đây moi status tru 401/403 deu retry — 400/
  // 404/405/429 (terminal, thu lai khong doi ket qua) cung hammer
  // negotiate toi 12 lan, trai spec o trên. Chi loi upstream/
  // mang (500/502/503/504/khong co status) moi tu noi lai.
  return status === null || status === 500 || status === 502 || status === 503 || status === 504;
}

/**
 * Ack BFF gửi thông báo (dot-2459): {ok:true,data:{recipientCount}}.
 * Trước đây form chỉ kiểm r.ok + json.ok rồi echo mã người nhận và
 * báo "đã gửi tới <mã>" — trong khi HOSP.API FindUser không thấy/
 * người nhận không kết nối vẫn SUCCESS và không lưu hộp tin, nên
 * đó là báo giao tận tay giả; ack hỏng/thiếu count cũng thành
 * công giả. Nay ack phải đúng dạng mới báo, và text nói rõ chỉ
 * phiên đang kết nối mới nhận, không echo mã/nội dung.
 */
export function parseNoticeSendAck(json: unknown): number | null {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  const record = json as Record<string, unknown>;
  if (record.ok !== true) return null;
  const data = record.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const count = (data as Record<string, unknown>).recipientCount;
  // dot-2514: trần 500 người nhận của BFF (NOTICE_MAX_RECIPIENTS
  // ở lib/notice-send; không import để tránh kéo zod vào bundle
  // NoticeCenter/Realtime) — count vượt trần là ack lệch spec.
  return typeof count === 'number' && Number.isInteger(count) && count >= 1 && count <= 500
    ? count
    : null;
}

export function noticeSendSuccessText(recipientCount: number): string {
  return (
    `Đã đẩy thông báo qua API gốc tới ${recipientCount} mã người nhận. ` +
    'Chỉ phiên đang kết nối của người nhận mới nhận được ngay; hệ thống không lưu hộp tin cho phiên ngoại tuyến.'
  );
}

/**
 * dot-2816 (review147 X-16): tran doc response BFF phía client
 * trước JSON.parse cho negotiate/ack gui (spec nho: negotiate
 * hubUrl<=2048 + token<=4096 + identity<=256x3, ack chi
 * recipientCount/loi generic) — trước đây r.json() parse khong
 * tran roi validator moi kiem field. Hop tin NoticeCenter
 * khong ap tran nay: 500 dong x noi dung 20000 ky tu la hop le
 * theo spec BFF, tran nho se cat oan du lieu that.
 * Timeout fetch center/send dong bo negotiate dot-2686 (15s):
 * trước đây BFF/upstream treo giu loading/busy vo han, khong
 * co nut thu lai (nut chi hien o trang thai loi).
 */
export const NOTICE_CLIENT_TIMEOUT_MS = 15_000;
export const NOTICE_NEGOTIATE_RESPONSE_MAX_LENGTH = 16_384;
export const NOTICE_SEND_RESPONSE_MAX_LENGTH = 16_384;

export function parseNoticeJsonText(text: unknown, maxLength: number): unknown {
  if (
    typeof text !== 'string' ||
    !Number.isInteger(maxLength) ||
    maxLength <= 0 ||
    text.length > maxLength
  ) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

/**
 * dot-2816: text loi gui thong bao — trước đây NoticeSendForm
 * render detail/error nguyên van khong tran/bidi/dieu khien
 * (duong realtime dot-2681 va center dot-2798 da sanitize,
 * form gui con sot). Sanitize + cat 500 nhu loi hub; sai
 * kieu/trang thi thong bao chung theo HTTP status, khong echo
 * payload la.
 */
export function noticeSendErrorText(json: unknown, status: number): string {
  if (json && typeof json === 'object' && !Array.isArray(json)) {
    const record = json as Record<string, unknown>;
    for (const candidate of [record.detail, record.error]) {
      const cleaned = sanitizeHubErrorText(candidate);
      if (cleaned) return cleaned;
    }
  }
  return Number.isInteger(status) && status >= 100 && status <= 599
    ? `Gửi thất bại (HTTP ${status})`
    : 'Gửi thất bại';
}

/**
 * dot-2821 (review148 X-16/A081/A114/A115): doi chieu danh tinh
 * echo tu BFF (GET user, negotiate user, ack sender) voi tai
 * khoan trang dang hien thi (server render) nhu menu dot-2803.
 * Doi tai khoan o tab khác thi phien cookie da la người moi:
 * hop tin/socket/ack cua người moi khong được hien duoi header
 * người cu. Expected rong (trang render khong co userCode) thi
 * khong kiem được — BFF se 403 NO_USER trước khi echo; actual
 * thieu/sai kieu khi expected co gia tri la lệch fail-closed.
 * So sanh trim + NFC de cung mot ma khác dang chuan hoa khong
 * bi coi la doi tai khoan.
 */
export function noticeIdentityMismatch(expected: unknown, actual: unknown): boolean {
  if (typeof expected !== 'string' || !expected.trim()) return false;
  if (typeof actual !== 'string' || !actual.trim()) return true;
  return expected.trim().normalize('NFC') !== actual.trim().normalize('NFC');
}

/**
 * dot-2821: reload trang khi danh tinh lệch de server render
 * lai dung tai khoan phien hien tai, kem guard 10s chong vong
 * lap neu lệch van con sau reload (luc do component hien loi
 * trung thuc thay vi reload mai).
 */
export function noticeIdentityReloadAllowed(lastReloadMs: unknown, nowMs: unknown): boolean {
  if (typeof nowMs !== 'number' || !Number.isFinite(nowMs)) return false;
  if (typeof lastReloadMs !== 'number' || !Number.isFinite(lastReloadMs)) return true;
  return nowMs - lastReloadMs >= 10_000;
}

const NOTICE_IDENTITY_RELOAD_KEY = 'notice-identity-reload-at';

export function reloadForNoticeIdentityMismatch(): boolean {
  try {
    const last = Number(window.sessionStorage.getItem(NOTICE_IDENTITY_RELOAD_KEY));
    const now = Date.now();
    if (!noticeIdentityReloadAllowed(last > 0 ? last : null, now)) return false;
    window.sessionStorage.setItem(NOTICE_IDENTITY_RELOAD_KEY, String(now));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

/**
 * dot-2821: sender echo trong ack gui — phai la danh tinh
 * canonical nguyên van nhu BFF cap (dot-2816/2821); thieu/sai
 * kieu/chua ':'/trang la ack lệch spec, khong gan thanh cong
 * cho tai khoan dang hien thi.
 */
export function noticeSendAckSender(json: unknown): string | null {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  const record = json as Record<string, unknown>;
  if (record.ok !== true) return null;
  const data = record.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const sender = (data as Record<string, unknown>).sender;
  return typeof sender === 'string' && canonicalNoticeHubKeyPart(sender) === sender
    ? sender
    : null;
}

/**
 * dot-2826 (review149 A115): validate form gui phía client
 * guong dung spec BFF parseNoticeSendBody (lib/notice-send,
 * khong import de tranh keo zod vao bundle nhu tran 500
 * dot-2514) — trước đây form chi kiem trang nen ma nhan chua
 * ':'/ky tu an/segment rong/trên 500, message chi ky tu an/
 * deceptive/dieu khien deu POST chac chan 400 roi bao loi
 * chung o banner thay loi inline canh o + focus (GOV.UK/NHS
 * dot-2623), va probe invalid khong invalid-that o client.
 * Nay chan trước POST (0 POST), loi dung o, khong echo gia
 * tri người dung nhap. Tran dong bo notice-send: 500 segment
 * tho, ma 128, message 8000 (sau trim nhu BFF).
 */
export interface NoticeSendFieldError {
  field: 'recipients' | 'message';
  message: string;
}

export function noticeSendFieldError(
  user: unknown,
  message: unknown,
): NoticeSendFieldError | null {
  if (typeof user !== 'string' || !user.trim()) {
    return { field: 'recipients', message: 'Vui lòng nhập mã người nhận.' };
  }
  const segments = user.split(',').map((segment) => segment.trim().normalize('NFC'));
  if (segments.length > 500) {
    return { field: 'recipients', message: 'Mỗi lần chỉ gửi tối đa 500 mã người nhận.' };
  }
  if (
    segments.some(
      (segment) =>
        segment === '' ||
        // eslint-disable-next-line no-control-regex
        /[\s\u0000-\u001f\u007f]/.test(segment) ||
        hasInvisibleNoticeChars(segment) ||
        hasBadNoticeIdentityChars(segment) ||
        segment.includes(':'),
    )
  ) {
    return {
      field: 'recipients',
      message:
        'Danh sách người nhận không hợp lệ: không để mã trống, mã không chứa khoảng trắng, dấu hai chấm hoặc ký tự ẩn.',
    };
  }
  if (segments.some((segment) => segment.length > 128)) {
    return { field: 'recipients', message: 'Mã người nhận tối đa 128 ký tự.' };
  }
  if (typeof message !== 'string' || !message.trim()) {
    return { field: 'message', message: 'Vui lòng nhập nội dung thông báo.' };
  }
  const trimmed = message.trim();
  if (trimmed.length > 8000) {
    return { field: 'message', message: 'Nội dung thông báo tối đa 8000 ký tự.' };
  }
  if (
    !stripInvisibleNoticeChars(trimmed).trim() ||
    hasLoneSurrogate(trimmed) ||
    hasDeceptiveInvisibleNoticeChars(trimmed) ||
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u061c\u200e\u200f\u202a-\u202e\u2066-\u206f\ufff9-\ufffb\u{e0000}-\u{e007f}]/u.test(
      trimmed,
    )
  ) {
    return { field: 'message', message: 'Nội dung thông báo chứa ký tự không hợp lệ.' };
  }
  return null;
}
