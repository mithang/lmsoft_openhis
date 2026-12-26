import { sanitizeHubErrorText } from './notice-realtime';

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

export function isRetryableNoticeStatus(status: number | null): boolean {
  // dot-2582: truoc day moi status tru 401/403 deu retry — 400/
  // 404/405/429 (terminal, thu lai khong doi ket qua) cung hammer
  // negotiate toi 12 lan, trai spec o tren. Chi loi upstream/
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
 * dot-2816 (review147 X-16): tran doc response BFF phia client
 * truoc JSON.parse cho negotiate/ack gui (spec nho: negotiate
 * hubUrl<=2048 + token<=4096 + identity<=256x3, ack chi
 * recipientCount/loi generic) — truoc day r.json() parse khong
 * tran roi validator moi kiem field. Hop tin NoticeCenter
 * khong ap tran nay: 500 dong x noi dung 20000 ky tu la hop le
 * theo spec BFF, tran nho se cat oan du lieu that.
 * Timeout fetch center/send dong bo negotiate dot-2686 (15s):
 * truoc day BFF/upstream treo giu loading/busy vo han, khong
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
 * dot-2816: text loi gui thong bao — truoc day NoticeSendForm
 * render detail/error nguyen van khong tran/bidi/dieu khien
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
