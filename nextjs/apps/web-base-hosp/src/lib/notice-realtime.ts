/**
 * Client protocol SignalR Core cho NoticeHub — dot-2405 (D5/X-16).
 *
 * Gốc: Views/Home/Notice.cshtml nối hub bằng jQuery SignalR 2.4.3 tới
 * http://localhost:55144/signalr (hardcode, protocol SignalR 2) với qs
 * {user: ViewBag.UserCode, orgid: ViewBag.OrganizeId}, callback
 * hub.client.showMessage(msg) tách msg theo dấu phẩy. Hub hiện tại
 * (HOSP.Web + HOSP.API Hubs/NoticeHub.cs, MapHub "/signalr") là ASP.NET
 * Core SignalR — client SignalR 2 không nói được protocol Core (comment
 * trong NoticeHub.cs), và Next chưa có client nào nên thông báo đẩy
 * SendNoticeToUser (HOSP.API NoticeController: Clients.Client(...).
 * SendAsync("sendToUser", message)) không tới được browser.
 * dot-2558: bản API từng gửi thêm arg2 là cả req (NoticeModel :
 * RequestBase, chứa Token dịch vụ) — đã bỏ ở backend, client
 * cũng chỉ đọc arguments[0], không render arg2.
 *
 * File này là phần thuần protocol JSON của SignalR Core (không thêm
 * dependency @microsoft/signalr vì lockfile nằm ngoài phạm vi app):
 * handshake {"protocol":"json","version":1} + khung ngăn 0x1e, ping
 * {"type":6}, invocation {"type":1,"target":...,"arguments":[...]}.
 * Negotiate đi qua BFF POST /api/thong-bao (identity từ session, tránh
 * CORS vì HOSP.API không cấu hình CORS); WebSocket nối thẳng hub với
 * query id=<connectionToken>&user=&orgid=&appid= đúng khóa
 * NoticeHub.OnConnectedAsync đọc (orgid|user) để FindUser khớp đích gửi.
 *
 * Giới hạn trung thực: hub gốc không có auth — ai biết URL hub cũng tự
 * khai user/orgid được khi nối thẳng, BFF chỉ bảo đảm đường chính thức
 * lấy identity từ session. Đóng hẳn cần backend xác thực hub (ngoài
 * phạm vi Next-only của dot-2405) — residual X-09/X-16 trong report.
 */

export const SIGNALR_RECORD_SEPARATOR = '\u001e';

export function signalRHandshakeFrame(): string {
  return `${JSON.stringify({ protocol: 'json', version: 1 })}${SIGNALR_RECORD_SEPARATOR}`;
}

export function signalRPingFrame(): string {
  return `${JSON.stringify({ type: 6 })}${SIGNALR_RECORD_SEPARATOR}`;
}

export interface SignalRMessage {
  type?: unknown;
  target?: unknown;
  arguments?: unknown;
  error?: unknown;
  [key: string]: unknown;
}

/**
 * dot-2514 (review72 A114/A115): trần 1 khung/buffer dở dang.
 * Nội dung gửi qua BFF tối đa 8000 ký tự (notice-send); 256K là
 * dư cho envelope/unicode escape. Trước đây hub hỏng/độc gửi
 * chunk không có 0x1e làm buffer phía browser phình vô hạn.
 * Vượt trần -> overflow để component đóng kết nối + báo lỗi,
 * không giữ rest và không parse khung khổng lồ.
 */
export const MAX_SIGNALR_FRAME_LENGTH = 262_144;

// dot-2611 (review104 A114): trần số khung trong 1 chunk + tổng
// độ dài chunk. Trước đây chỉ trần từng khung/rest nên 1 chunk
// chứa hàng chục nghìn khung nhỏ (hub không auth, ai cũng
// broadcast được qua SendToAll/getmsg) làm component xử lý +
// setState không trần. Vượt trần -> overflow terminal như khung
// khổng lồ; tin hợp lệ qua BFF tối đa 8000 ký tự nên 256 khung/
// 1MB mỗi chunk là dư cho burst thật.
export const MAX_SIGNALR_MESSAGES_PER_CHUNK = 256;
export const MAX_SIGNALR_CHUNK_LENGTH = 1_048_576;

/**
 * Tách khung SignalR JSON khỏi chunk WebSocket: mỗi khung kết thúc 0x1e,
 * phần dở dang cuối chunk giữ lại làm `rest` cho chunk sau. Khung không
 * phải JSON object bị bỏ qua (không ném vỡ kết nối vì 1 khung lạ).
 */
export function parseSignalRFrames(chunk: string): {
  messages: SignalRMessage[];
  rest: string;
  overflow: boolean;
  // dot-2681: so khung da quet (ca hong/rong) de component dem
  // rate-cap xuyen chunk, khong chi tran tung chunk.
  examined: number;
} {
  if (chunk.length > MAX_SIGNALR_CHUNK_LENGTH) {
    return {
      messages: [],
      rest: '',
      overflow: true,
      examined: MAX_SIGNALR_MESSAGES_PER_CHUNK + 1,
    };
  }
  const parts = chunk.split(SIGNALR_RECORD_SEPARATOR);
  let rest = parts.pop() ?? '';
  let overflow = false;
  if (rest.length > MAX_SIGNALR_FRAME_LENGTH) {
    overflow = true;
    rest = '';
  }
  const messages: SignalRMessage[] = [];
  let examined = 0;
  for (const part of parts) {
    // dot-2669: trần đếm mọi khung đã quét, không chỉ khung
    // parse thành công — flood khung hỏng/rỗng (hub không
    // auth) từng vượt trần 256 và bắt browser quét không trần.
    examined += 1;
    if (examined > MAX_SIGNALR_MESSAGES_PER_CHUNK) {
      overflow = true;
      break;
    }
    if (!part.trim()) continue;
    if (part.length > MAX_SIGNALR_FRAME_LENGTH) {
      overflow = true;
      continue;
    }
    try {
      const parsed: unknown = JSON.parse(part);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        messages.push(parsed as SignalRMessage);
      }
    } catch {
      // Khung hỏng: bỏ qua, giữ kết nối cho khung hợp lệ tiếp theo.
    }
  }
  return { messages, rest, overflow, examined };
}

/**
 * dot-2514: lỗi handshake SignalR Core là {error: string};
 * khung đầu không có field error mới là thành công ({}).
 * Trước đây error sai kiểu (object/null/rỗng) bị coi là thành
 * công -> UI báo "Đã kết nối" giả trong khi hub đã từ chối.
 */
// dot-2669: text lỗi hub render thẳng vào UI — khung trần
// 256K chứa được lỗi 250K ký tự kèm bidi/điều khiển giả mạo.
// Sanitize như tin nhận + cắt 500 ký tự; còn lại trắng thì
// coi như không có text lỗi (caller thay thông báo chung).
export const MAX_HUB_ERROR_LENGTH = 500;

export function sanitizeHubErrorText(text: unknown): string | null {
  if (typeof text !== 'string') return null;
  // dot-2826: giu ZWJ/ZWNJ cua text that (emoji ghep/script,
  // duong gui dot-2681/2703 da chap nhan) — go lang lam loi
  // hien thi lệch nguyên van. Chi-ZWJ/ZWNJ van khong phai text.
  const cleaned = stripNoticeDisplayChars(text).trim();
  if (!stripInvisibleNoticeChars(cleaned).trim()) return null;
  if (cleaned.length <= MAX_HUB_ERROR_LENGTH) return cleaned;
  // dot-2681: cat khong che doi cap surrogate nhu tin nhan
  // (dot-2669 moi sua duong tin, duong loi con sot).
  let end = MAX_HUB_ERROR_LENGTH;
  const lastCode = cleaned.charCodeAt(end - 1);
  if (lastCode >= 0xd800 && lastCode <= 0xdbff) end -= 1;
  return `${cleaned.slice(0, end)}…`;
}

export function signalRHandshakeError(msg: SignalRMessage): string | null {
  if (!('error' in msg)) return null;
  return sanitizeHubErrorText(msg.error) ?? 'Hub thông báo từ chối kết nối';
}

/**
 * dot-2558 (review87 X-16): quyết định khung trước handshake.
 * Handshake response SignalR Core là {} hoặc {error} (không có
 * type); trước đây mọi khung đầu không có error — kể cả ping
 * {type:6} hay invocation {type:1} tới sớm — đều bị coi là
 * handshake thành công, UI báo "Đã kết nối" giả và khung {}
 * thật sau đó bị nuốt như invocation lạ. Nay: ping thì chờ
 * tiếp (wait), type khác/sai kiểu trước handshake là error
 * terminal fail-closed, chỉ {} mới ok.
 */
export type SignalRHandshakeDecision =
  | { kind: 'ok' }
  | { kind: 'wait' }
  | { kind: 'error'; error: string };

export function signalRHandshakeDecision(msg: SignalRMessage): SignalRHandshakeDecision {
  // dot-2686: khung handshake SignalR Core chi co dang {} /
  // {error} (ping {type:6} co the den trước). Trước đây moi
  // khung khong type — ke ca invocation {target,arguments}
  // thieu type hay {foo:1} — deu la "ok" -> connected gia.
  const keys = Object.keys(msg);
  if (keys.length === 1 && keys[0] === 'error') {
    return { kind: 'error', error: signalRHandshakeError(msg) ?? 'Hub thông báo từ chối kết nối' };
  }
  if (keys.length === 0) return { kind: 'ok' };
  if (keys.length === 1 && keys[0] === 'type' && msg.type === 6) return { kind: 'wait' };
  return { kind: 'error', error: 'Hub thông báo trả dữ liệu không hợp lệ trước khi bắt tay' };
}

/**
 * dot-2558 (review87 X-16): trần nối lại tự động + quyết định
 * thuần để component không báo "đang thử nối lại" giả khi đã
 * hết lượt (trước đây hết 12 lần vẫn hiện text đó và không có
 * nút thủ công vì nút chỉ nằm trong khối error). attempts sai
 * kiểu (âm/lẻ) là exhausted fail-closed, không retry vô hạn.
 */
export const NOTICE_MAX_RECONNECT = 12;

export type NoticeReconnectDecision =
  | { kind: 'retry'; attempt: number }
  | { kind: 'exhausted' };

export function noticeReconnectDecision(attempts: number): NoticeReconnectDecision {
  if (!Number.isInteger(attempts) || attempts < 0 || attempts >= NOTICE_MAX_RECONNECT) {
    return { kind: 'exhausted' };
  }
  return { kind: 'retry', attempt: attempts + 1 };
}

/**
 * dot-2681 (review125, residual dot-2669): reconnect delay co
 * dinh 5s lam moi terminal cung hen mot luc khi hub restart
 * (thundering herd vao negotiate). Exponential backoff 2s ->
 * tran 30s + equal jitter (nua duoi co dinh, nua trên ngau
 * nhien) theo pattern SignalR Core client; attempt sai kieu
 * ve bac tran, random sai kieu kep ve [0,1] — khong bao gio
 * retry tuc thi. randomValue tiêm duoc de test xac dinh.
 */
export const NOTICE_RECONNECT_BASE_MS = 2000;
export const NOTICE_RECONNECT_MAX_MS = 30000;

export function noticeReconnectDelayMs(
  attempt: number,
  randomValue: number = Math.random(),
): number {
  const step =
    Number.isInteger(attempt) && attempt >= 1
      ? Math.min(attempt, NOTICE_MAX_RECONNECT)
      : NOTICE_MAX_RECONNECT;
  const base = Math.min(
    NOTICE_RECONNECT_MAX_MS,
    NOTICE_RECONNECT_BASE_MS * 2 ** (step - 1),
  );
  const random = Number.isFinite(randomValue)
    ? Math.min(1, Math.max(0, randomValue))
    : 0.5;
  return Math.round(base / 2 + random * (base / 2));
}

/**
 * dot-2681: giam sat half-open. Hub AddSignalR() mac dinh
 * (HOSP.API Program.cs khong cau hinh rieng) gui ping
 * keep-alive moi 15s; qua 45s (3 ping) khong khung nao thi
 * socket coi nhu chet nua — component dong de noi lai thay
 * vi bao "connected" gia toi khi TCP tu dong. Timestamp hong
 * thi stale (dong/noi lai), dong ho lui khong dong oan.
 */
export const NOTICE_REALTIME_STALE_MS = 45000;

// dot-2686: tran cho negotiate fetch + handshake WebSocket.
// Trước đây BFF/hub treo (socket mo nhung khong gui khung
// handshake) giu status "connecting" vo han — watchdog ping
// chi chay sau handshake. 15s = 1 chu ky ping keep-alive.
export const NOTICE_NEGOTIATE_TIMEOUT_MS = 15000;
export const NOTICE_HANDSHAKE_TIMEOUT_MS = 15000;

export function isNoticeRealtimeStale(lastFrameAtMs: number, nowMs: number): boolean {
  if (!Number.isFinite(lastFrameAtMs) || !Number.isFinite(nowMs)) return true;
  if (nowMs < lastFrameAtMs) return false;
  return nowMs - lastFrameAtMs > NOTICE_REALTIME_STALE_MS;
}

/**
 * dot-2681: rate-cap khung xuyen chunk. Tran 256 khung/chunk
 * (dot-2611/2669) khong chan flood nhieu chunk nho lien tuc
 * (hub khong auth broadcast duoc) bat browser parse/setState
 * khong tran theo thoi gian. 1024 khung/10s la du cho burst
 * thong bao that + ping 15s; vuot -> component dong terminal
 * nhu overflow. Count sai kieu/am kep ve 0, khong am bo dem.
 */
export const NOTICE_FRAME_RATE_MAX = 1024;
export const NOTICE_FRAME_RATE_WINDOW_MS = 10000;

export interface NoticeFrameRateState {
  windowStartMs: number;
  count: number;
}

export function noticeFrameRateDecision(
  state: NoticeFrameRateState | null,
  examined: number,
  nowMs: number,
): { exceeded: boolean; state: NoticeFrameRateState } {
  const add =
    Number.isFinite(examined) && examined > 0 ? Math.floor(examined) : 0;
  if (!Number.isFinite(nowMs)) {
    return { exceeded: true, state: state ?? { windowStartMs: 0, count: add } };
  }
  // dot-2826: state hong (count NaN/am/le, windowStart NaN)
  // tung lam phep so sanh exceeded thanh false — rate-cap
  // fail-open. State do component giu nen hong la loi noi bo,
  // dong terminal nhu overflow thay vi tiep tuc nhan flood.
  if (
    state &&
    (!Number.isFinite(state.windowStartMs) ||
      !Number.isInteger(state.count) ||
      state.count < 0)
  ) {
    return { exceeded: true, state };
  }
  if (!state || nowMs - state.windowStartMs >= NOTICE_FRAME_RATE_WINDOW_MS) {
    const fresh = { windowStartMs: nowMs, count: add };
    return { exceeded: add > NOTICE_FRAME_RATE_MAX, state: fresh };
  }
  const next = { windowStartMs: state.windowStartMs, count: state.count + add };
  return { exceeded: next.count > NOTICE_FRAME_RATE_MAX, state: next };
}

/**
 * dot-2514: close frame {type:7, allowReconnect?, error?} của
 * SignalR Core. allowReconnect chỉ true khi đúng boolean true;
 * trước đây component bỏ qua khung này rồi tự nối lại tối đa
 * 12 lần kể cả khi hub cấm nối lại (hammer + trạng thái giả).
 */
export function signalRCloseDecision(
  msg: SignalRMessage,
): { allowReconnect: boolean; error: string | null } | null {
  if (msg.type !== 7) return null;
  return {
    allowReconnect: msg.allowReconnect === true,
    error: sanitizeHubErrorText(msg.error),
  };
}

export interface NoticeRealtimeMessage {
  target: string;
  text: string;
}

/**
 * dot-2791 (X-16): chi "sendToUser" la duong co auth — server
 * NoticeController.SendNoticeToUser ([DefaultAuthorize], token
 * dich vu) gui Clients.Client(connectionId). Cac target con
 * lai (showMessage tu GET getmsg khong auth; addNewMessage-
 * ToPage/addContosoChatMessageToPage/broadcastMessage/
 * addChatMessage tu hub method SendToAll/SendToOtherUsers/...
 * ma bat ky client nao noi hub khong auth cung goi duoc) la
 * broadcast gia mao duoc: UI danh dau "chua xac thuc nguon",
 * khong trinh bay nhu thong bao he thong da xac thuc. Dong
 * hoan toan can backend auth hub (residual X-16, ngoai Next).
 */
export function isVerifiedNoticeTarget(target: string): boolean {
  return target === 'sendToUser';
}

/**
 * dot-2845 review152 (A114/A115): backend da dong het duong
 * broadcast khong auth — GET getmsg tra 410 (dot-2833), moi
 * method hub client-goi-duoc luon HubException, hub bat
 * ticket rang identity (X-16 promote r151). Target duy nhat
 * con hop le la "sendToUser" tu SendNoticeToUser co auth.
 * Client chi render tin qua ham nay: showMessage/add* con
 * sot (hub cu/khác host/gia mao) bi bo han thay vi hien kem
 * nhan "chua xac thuc" nhu trước dot-2833. Parser
 * toNoticeRealtimeMessage giu nguyên cho khoa lich su/chan
 * doan, duong hien thi khong dung truc tiep nua.
 */
export function toVerifiedNoticeRealtimeMessage(
  msg: SignalRMessage | null | undefined,
): NoticeRealtimeMessage | null {
  const notice = toNoticeRealtimeMessage(msg);
  if (!notice || !isVerifiedNoticeTarget(notice.target)) return null;
  return notice;
}

/**
 * Chuẩn hóa invocation của hub thành tin hiển thị:
 * - "sendToUser" (SendNoticeToUser đẩy cho đúng user): arguments[0] là
 *   nội dung nguyên văn.
 * - "showMessage" (broadcast getmsg gốc "nick,id,DateTime"): hiện
 *   "nick: id (thời gian)" — id có thể chứa dấu phẩy nên chỉ tách dấu
 *   phẩy đầu và cuối, không cắt cụt như split(',')[1] của view gốc.
 * - "addNewMessageToPage"/"addContosoChatMessageToPage"/"broadcastMessage"/
 *   "addChatMessage" (method hub gốc SendToAll/SendToCaller/...):
 *   arguments (name, message) hoặc 1 chuỗi.
 * Target lạ / ping / handshake -> null.
 */
// dot-2611 (review104 A114/A115): vệ sinh tin NHẬN — đường gửi
// qua BFF đã chặn ký tự điều khiển (dot-2599) và trần 8000 ký
// tự, nhưng hub không auth nên broadcast/getmsg/SendToAll từ
// nguồn khác vẫn đẩy được khung 256K chứa NUL/BEL/bidi U+202E
// (đảo chiều text giả mạo) render nguyên văn. Gỡ ký tự điều
// khiển (giữ tab/xuống dòng) + định dạng ẩn/bidi, cắt 8000 ký
// tự kèm dấu … để biết đã cắt; còn lại trắng -> không phải tin.
export const MAX_NOTICE_REALTIME_TEXT_LENGTH = 8000;

// dot-2669: thêm U+061C (arabic letter mark), U+180E,
// interlinear annotation U+FFF9-FFFB và tag-char ẩn
// U+E0000-E007F (giấu text không nhìn thấy) vào danh sách gỡ.
// dot-2681: thêm C1 U+0080-009F (điều khiển, U+0085 là ngắt
// dòng ẩn), soft hyphen/combining grapheme joiner, hangul
// filler U+115F/1160/3164/FFA0, Khmer inherent U+17B4/17B5,
// deprecated format U+206A-206F và variation selector
// U+FE00-FE0F/U+E0100-E01EF — cùng lớp ký tự ẩn/giả mạo.
// Export để đường gửi (notice-send/notice) dùng chung một
// định nghĩa "ẩn": invalid phải invalid-thật sau dedupe.
// dot-2686: lone surrogate (JSON "\ud800" khong cap) la ky
// tu hong — phía nhan render thay the, .NET co the thay bang
// U+FFFD lam ack lệch message. Go o duong nhan, chan o duong
// gui qua hasInvisibleNoticeChars/hasLoneSurrogate.
export function hasLoneSurrogate(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      i += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return true;
    }
  }
  return false;
}

function stripLoneSurrogates(text: string): string {
  if (!hasLoneSurrogate(text)) return text;
  let out = '';
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        out += text[i] + text[i + 1];
        i += 1;
      }
    } else if (!(code >= 0xdc00 && code <= 0xdfff)) {
      out += text[i];
    }
  }
  return out;
}

export function stripInvisibleNoticeChars(text: string): string {
  return stripLoneSurrogates(text)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g, '')
    .replace(
      // eslint-disable-next-line no-misleading-character-class -- co y go combining/format an
      /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff9-\ufffb\u{e0000}-\u{e007f}\u{e0100}-\u{e01ef}]/gu,
      '',
    );
}

export function hasInvisibleNoticeChars(text: string): boolean {
  return stripInvisibleNoticeChars(text) !== text;
}

/**
 * dot-2826 (review149 X-16): ban sanitize cho TEXT HIEN THI —
 * nhu stripInvisibleNoticeChars nhung giu ZWJ U+200D/ZWNJ
 * U+200C, thanh phan text that (emoji ghep, script) ma duong
 * gui (dot-2681/2703) va field tuy chon hop tin da chap nhan.
 * Trước đây tin realtime/loi hub bi go hai ky tu nay nen noi
 * dung hien thi lệch ack nguyên van. Dinh danh/token van dung
 * stripInvisibleNoticeChars/hasInvisibleNoticeChars strict;
 * variation selector van bi go o duong nhan nhu dot-2681.
 * Caller phai tu chan text chi gom ZWJ/ZWNJ (stripInvisible
 * con lai trang) de khong thanh dong trong gia.
 */
export function stripNoticeDisplayChars(text: string): string {
  return stripLoneSurrogates(text)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g, '')
    .replace(
      // eslint-disable-next-line no-misleading-character-class -- co y go combining/format an, giu ZWJ/ZWNJ
      /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b\u200e-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff9-\ufffb\u{e0000}-\u{e007f}\u{e0100}-\u{e01ef}]/gu,
      '',
    );
}

// dot-2729 (review133, respawn ke hoach dot-2725): dinh danh
// notice chua ky tu gia mao/hong dong bo tap isBadKeyText
// (alias-guard dot-2706/2713, khong import de notice lib tu
// chua nhu tran 500 dot-2611): fullwidth FF01-FF65/FFE0-FFEF
// (ke ca phay fullwidth FF0C khong bi split csv), U+FFFD,
// noncharacter FDD0-FDEF/FFFE/FFFF/cuoi mat phang, phay
// trong ma don, placeholder '&nbsp;' nguyên van. Ma nhu vay
// nhin nhu that nhung FindUser/SQL CI khop nguyên van khong
// trung dich nao: ack SUCCESS dem phantom, khoa hub
// orgid|user khong khop ma UI bao connected gia (invalid
// phai invalid-that sau dedupe). Chi ap dinh danh/token/
// hubUrl — text hien thi/message fullwidth/FFFD la noi dung
// that; dau tieng Viet/CJK/'*'/'-_.' legacy giu hop le.
const BAD_NOTICE_IDENTITY_CHARS =
  /[,\uff01-\uff65\uffe0-\uffef\ufffd\ufdd0-\ufdef\ufffe\uffff\u{1fffe}\u{1ffff}\u{2fffe}\u{2ffff}\u{3fffe}\u{3ffff}\u{4fffe}\u{4ffff}\u{5fffe}\u{5ffff}\u{6fffe}\u{6ffff}\u{7fffe}\u{7ffff}\u{8fffe}\u{8ffff}\u{9fffe}\u{9ffff}\u{afffe}\u{affff}\u{bfffe}\u{bffff}\u{cfffe}\u{cffff}\u{dfffe}\u{dffff}\u{efffe}\u{effff}\u{ffffe}\u{fffff}\u{10fffe}\u{10ffff}]/u;

export function hasBadNoticeIdentityChars(text: string): boolean {
  return text.toLowerCase() === '&nbsp;' || BAD_NOTICE_IDENTITY_CHARS.test(text);
}

/**
 * dot-2761 (review138): thanh phan khoa hub orgId:usercode
 * lay tu SESSION phía BFF (negotiate /api/thong-bao + org
 * duong gui /api/hosp/notice). dot-2755 da chuan hoa NFC +
 * chan ":" o segment nguoi nhan va identity phía client,
 * nhung identity session con nguyên van: org NFD duong gui
 * FindUser khoa "orgNFD:recipientNFC" khong khop phien noi
 * NFC (phantom ack SUCCESS), org/user chua ":" trung khoa
 * cap danh tinh khác (a:b/c == a/b:c), negotiate van tra
 * ok:true roi client moi tu choi. Nay BFF dung chung mot
 * canonical: NFC, fail-closed (null) khi rong/vuot tran
 * 256 nhu validator client/chua trang/ky tu an/gia mao/":".
 * Caller tu trim gia tri session trước (sessionOrganizeId/
 * userCode) — ham khong trim lang de dong bo
 * parseNoticeNegotiateState. Khong fallback sang danh tinh/
 * co so khác o caller: doi pham vi am tham nguy hiem hon
 * bao loi ro.
 */
export function canonicalNoticeHubKeyPart(value: unknown): string | null {
  if (typeof value !== 'string' || !value || value.length > 256) return null;
  if (
    /\s/.test(value) ||
    hasInvisibleNoticeChars(value) ||
    hasBadNoticeIdentityChars(value) ||
    value.includes(':')
  ) {
    return null;
  }
  return value.normalize('NFC');
}

// dot-2737 (review134): dinh danh ENDPOINT hub. Hub that duy
// nhat la MapHub<NoticeHub>("/signalr") (HOSP.API Program.cs)
// va BFF chi cap hubUrl = {HOSP_API_URL}/signalr (prefix path
// cua HOSP_API_URL neu co). Trước đây validator chi kiem
// http(s)/credential/query/fragment/fullwidth nen path khác
// (/admin, /signalr/, /SignalR, //signalr, /%73ignalr,
// \signalr, /foo/../signalr — URL parser rut gon/giai ma
// lang) van qua: browser mo WebSocket kem connectionToken +
// user/orgid/appid toi endpoint khong phai NoticeHub, ro
// identity/token sang dich la hoac "connected" gia vao hub
// khác. Nay path phai dung segment cuoi "/signalr" nguyên
// van canonical: khong %/backslash/dot-segment/double-slash
// trong chuoi tho (BFF khong bao gio cap dang ma hoa).
function isCanonicalNoticeHubUrl(raw: string): boolean {
  if (raw.includes('%') || raw.includes('\\')) return false;
  if (/\/\.\.?(?:\/|$)/.test(raw)) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    !url.hostname ||
    url.username ||
    url.password ||
    url.hash ||
    url.search ||
    url.pathname.includes('//')
  ) {
    return false;
  }
  return url.pathname === '/signalr' || url.pathname.endsWith('/signalr');
}

// dot-2703 (review129): ky tu an gia mao trong text that —
// phía nhan sanitize (stripInvisibleNoticeChars) go chung nen
// noi dung hien thi lệch ack/message da gui (ZWSP, soft
// hyphen, CGJ, hangul/Khmer filler, word joiner + invisible
// operators, deprecated format, BOM, Mongolian vowel
// separator). ZWJ/ZWNJ/variation selector giu hop le: emoji
// sequence + script that can chung (dot-2681/2686), residual
// ghi report.
const DECEPTIVE_INVISIBLE_NOTICE_CHARS =
  // eslint-disable-next-line no-misleading-character-class -- co y kiem format an
  /[\u00ad\u034f\u115f\u1160\u17b4\u17b5\u180e\u200b\u2060-\u2064\u206a-\u206f\u3164\ufeff\uffa0]/u;

export function hasDeceptiveInvisibleNoticeChars(text: string): boolean {
  return DECEPTIVE_INVISIBLE_NOTICE_CHARS.test(text);
}

function sanitizeNoticeText(text: string): string | null {
  // dot-2826: giu ZWJ/ZWNJ text that (xem stripNoticeDisplay-
  // Chars); tin chi gom ky tu an/ZWJ/ZWNJ khong phai tin.
  const cleaned = stripNoticeDisplayChars(text);
  if (!stripInvisibleNoticeChars(cleaned).trim()) return null;
  if (cleaned.length <= MAX_NOTICE_REALTIME_TEXT_LENGTH) return cleaned;
  // dot-2669: cắt không chẻ đôi cặp surrogate (emoji ở đúng
  // biên 8000 từng để lại lone surrogate render hỏng).
  let end = MAX_NOTICE_REALTIME_TEXT_LENGTH;
  const lastCode = cleaned.charCodeAt(end - 1);
  if (lastCode >= 0xd800 && lastCode <= 0xdbff) end -= 1;
  return `${cleaned.slice(0, end)}…`;
}

export function toNoticeRealtimeMessage(
  msg: SignalRMessage | null | undefined,
): NoticeRealtimeMessage | null {
  const raw = toNoticeRealtimeMessageRaw(msg);
  if (!raw) return null;
  const text = sanitizeNoticeText(raw.text);
  return text ? { target: raw.target, text } : null;
}

function toNoticeRealtimeMessageRaw(
  msg: SignalRMessage | null | undefined,
): NoticeRealtimeMessage | null {
  if (!msg || msg.type !== 1 || typeof msg.target !== 'string') return null;
  const args = Array.isArray(msg.arguments) ? msg.arguments : [];
  const first = typeof args[0] === 'string' ? args[0] : '';
  switch (msg.target) {
    case 'sendToUser':
      return first.trim() ? { target: msg.target, text: first } : null;
    case 'showMessage': {
      if (!first.trim()) return null;
      const firstComma = first.indexOf(',');
      const lastComma = first.lastIndexOf(',');
      if (firstComma < 0 || lastComma <= firstComma) {
        return { target: msg.target, text: first };
      }
      // dot-2686: nick/body/at chi ky tu an tung qua trim roi
      // sanitize thanh dong gia "nick:  (time)" — chot phan
      // hien thi that trước khi ghep, body an = khong phai tin.
      // dot-2826: display strip giu ZWJ/ZWNJ; nick/at chi ky
      // tu an thi bo, body chi ky tu an thi khong phai tin.
      const nickRaw = stripNoticeDisplayChars(first.slice(0, firstComma)).trim();
      const nick = stripInvisibleNoticeChars(nickRaw).trim() ? nickRaw : '';
      const body = stripNoticeDisplayChars(
        first.slice(firstComma + 1, lastComma),
      ).trim();
      const atRaw = stripNoticeDisplayChars(first.slice(lastComma + 1)).trim();
      const at = stripInvisibleNoticeChars(atRaw).trim() ? atRaw : '';
      // dot-2514: thân tin rỗng ("nick,,time"/",,") từng thành
      // dòng trắng/"nick: (time)" giả — không có nội dung thì
      // không phải thông báo.
      if (!stripInvisibleNoticeChars(body).trim()) return null;
      return {
        target: msg.target,
        text: `${nick ? `${nick}: ` : ''}${body}${at ? ` (${at})` : ''}`,
      };
    }
    case 'addNewMessageToPage':
    case 'addContosoChatMessageToPage':
    case 'broadcastMessage': {
      // dot-2514: method hub gốc luôn SendAsync(target, name,
      // message); thiếu/sai kiểu/trắng message từng lấy name
      // làm nội dung giả. Name sai kiểu thì bỏ name, giữ tin.
      const second = typeof args[1] === 'string' ? args[1] : '';
      // dot-2686: message/name chi ky tu an -> dong gia
      // "name: " / ": message" sau sanitize.
      if (!stripInvisibleNoticeChars(second).trim()) return null;
      const nameRaw = stripNoticeDisplayChars(first).trim();
      const name = stripInvisibleNoticeChars(nameRaw).trim() ? nameRaw : '';
      return { target: msg.target, text: name ? `${name}: ${second}` : second };
    }
    case 'addChatMessage':
      return first.trim() ? { target: msg.target, text: first } : null;
    default:
      return null;
  }
}

/**
 * Kiểm response negotiate của SignalR Core fail-closed: phải có
 * connectionToken không trắng và transport WebSockets khả dụng, nếu
 * không ném lỗi để BFF trả 502 thay vì token/đường nối giả.
 */
export function parseNegotiateResponse(raw: unknown): { connectionToken: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Phản hồi negotiate SignalR không hợp lệ');
  }
  const obj = raw as Record<string, unknown>;
  // dot-2737: BFF xin negotiateVersion=1 truc tiep toi hub
  // local, client khong ho tro dang redirect {url,
  // accessToken} (Azure SignalR). Trước đây hai field nay bi
  // bo qua lang: token cap cho dich redirect bi dung noi
  // thang hub local kem identity session. Version co mat ma
  // khác 1 cung lệch phien da xin — fail-closed ca hai;
  // version vang mat (fixture cu) giu hop le.
  // dot-2743: negotiate thanh cong khong co field error;
  // {error, connectionToken,...} la phan hoi loi kem token
  // lệch spec — trước đây van noi thang hub nhu thanh cong.
  if (
    'url' in obj ||
    'accessToken' in obj ||
    'error' in obj ||
    ('negotiateVersion' in obj && obj.negotiateVersion !== 1)
  ) {
    throw new Error('Phản hồi negotiate SignalR không hợp lệ');
  }
  const token = obj.connectionToken;
  // dot-2681: dong bo tran token 4096 phía client (dot-2669)
  // ngay o BFF + token chua trang/ky tu an khong bao gio khop
  // phien hub; transports flood cung fail-closed.
  // dot-2703: token bao quanh khoang trang khong trim lang —
  // hub cap token nguyên van, ban da trim khong khop phien
  // negotiate ma UI van bao connected gia khi WS mo duoc.
  if (
    typeof token !== 'string' ||
    !token ||
    token.length > 4096 ||
    /\s/.test(token) ||
    hasInvisibleNoticeChars(token) ||
    // dot-2729: token fullwidth/hong/phay khong khop phien
    // negotiate hub cap nguyên van.
    hasBadNoticeIdentityChars(token)
  ) {
    throw new Error('Phản hồi negotiate SignalR thiếu connectionToken');
  }
  const transports = obj.availableTransports;
  if (Array.isArray(transports) && transports.length > 16) {
    throw new Error('Hub SignalR không hỗ trợ WebSockets');
  }
  // dot-2514: JSON protocol cần transferFormat Text; WebSockets
  // chỉ Binary từng qua kiểm tra rồi handshake hỏng phía browser.
  const hasWebSockets =
    Array.isArray(transports) &&
    transports.some((t) => {
      if (!t || typeof t !== 'object') return false;
      const transport = t as Record<string, unknown>;
      return (
        transport.transport === 'WebSockets' &&
        Array.isArray(transport.transferFormats) &&
        // dot-2826: transferFormats flood (hub chi co Text/
        // Binary) fail-closed nhu transports tran 16 o trên.
        transport.transferFormats.length <= 16 &&
        transport.transferFormats.includes('Text')
      );
    });
  if (!hasWebSockets) {
    throw new Error('Hub SignalR không hỗ trợ WebSockets');
  }
  return { connectionToken: token };
}

// dot-2810 (review146): tran body negotiate trước JSON.parse.
// Response hop le chi gom connectionToken (tran 4096) +
// availableTransports (tran 16) nen 64K la du; trước đây BFF
// upstream.json() doc/parse khong tran roi parseNegotiate-
// Response moi kiem token — hub hong/doc tra JSON khong lo
// ton RAM BFF trước khi bi tu choi. JSON hong cung fail-closed
// cung mot loi generic, khong echo body upstream.
export const MAX_NEGOTIATE_RESPONSE_LENGTH = 65_536;

export function parseNegotiateResponseText(text: string): { connectionToken: string } {
  if (typeof text !== 'string' || text.length > MAX_NEGOTIATE_RESPONSE_LENGTH) {
    throw new Error('Phản hồi negotiate SignalR không hợp lệ');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    throw new Error('Phản hồi negotiate SignalR không hợp lệ');
  }
  return parseNegotiateResponse(parsed);
}

/**
 * dot-2816 (review147 X-16): rate-limit BFF theo danh tinh
 * session org:user cho negotiate (mint connectionToken
 * upstream) va gui thong bao (token dich vu, toi 500 nguoi
 * nhan/lan). Trước đây ca hai khong tran theo thoi gian: phien
 * da dang nhap hammer negotiate/spam sendToUser khong gioi han
 * (hub khong auth, khong co lop chan nao phía backend). Tran
 * rong rai cho nguoi that: negotiate 60/phut (reconnect toi da
 * 12 lan backoff + nhieu tab), gui 20/phut (form nguoi dung).
 * Cua so co dinh trong process BFF; nhieu instance thi tran
 * nhan theo so instance (residual, can store chung khi scale
 * ngang). Map co tran khoa + don het han de khong phinh RAM;
 * đầy khoa moi thi fail-closed. Key/now hong, dong ho lui:
 * khong mo khoa som.
 */
export const NOTICE_RATE_WINDOW_MS = 60_000;
export const NOTICE_NEGOTIATE_RATE_MAX = 60;
export const NOTICE_SEND_RATE_MAX = 20;
// dot-2821 (review148 X-16): duong doc nhom/hop tin cung co
// tran nhu negotiate/gui — moi GET la 2 upstream MsgQueue,
// trước đây phien da dang nhap hammer doc khong tran trong
// khi hai duong kia da bi chan dot-2816. 60/phut du cho tai
// trang + thu lai thu cong + nhieu tab.
export const NOTICE_READ_RATE_MAX = 60;
const NOTICE_RATE_MAX_KEYS = 8192;

export interface NoticeRateLimiter {
  check: (key: string, nowMs: number) => { allowed: boolean; retryAfterMs: number };
}

export function createNoticeRateLimiter(options: {
  max: number;
  windowMs: number;
}): NoticeRateLimiter {
  const max = Number.isInteger(options.max) && options.max > 0 ? options.max : 0;
  const windowMs =
    Number.isFinite(options.windowMs) && options.windowMs > 0 ? options.windowMs : 0;
  const buckets = new Map<string, { windowStartMs: number; count: number }>();
  return {
    check(key, nowMs) {
      if (
        max === 0 ||
        windowMs === 0 ||
        typeof key !== 'string' ||
        !key ||
        key.length > 1024 ||
        !Number.isFinite(nowMs) ||
        nowMs < 0
      ) {
        return { allowed: false, retryAfterMs: windowMs };
      }
      const existing = buckets.get(key);
      if (!existing || nowMs - existing.windowStartMs >= windowMs) {
        if (!existing && buckets.size >= NOTICE_RATE_MAX_KEYS) {
          for (const [k, bucket] of buckets) {
            if (nowMs - bucket.windowStartMs >= windowMs) buckets.delete(k);
          }
          if (buckets.size >= NOTICE_RATE_MAX_KEYS) {
            return { allowed: false, retryAfterMs: windowMs };
          }
        }
        buckets.set(key, { windowStartMs: nowMs, count: 1 });
        return { allowed: true, retryAfterMs: 0 };
      }
      if (existing.count >= max) {
        return {
          allowed: false,
          retryAfterMs: Math.max(1, existing.windowStartMs + windowMs - nowMs),
        };
      }
      existing.count += 1;
      return { allowed: true, retryAfterMs: 0 };
    },
  };
}

export interface NoticeNegotiateState {
  hubUrl: string;
  connectionToken: string;
  user: string;
  orgId: string;
  appId: string;
  // dot-2833 (review150 X-16): hub ticket HMAC BFF cap rang
  // orgId+user+appId+exp (lib/notice-hub-ticket, server-only);
  // null = staged chua cau hinh secret ngoai production.
  hubTicket: string | null;
}

/**
 * dot-2833: dinh dang ticket v1.<expSec>.<nonce22>.<sig43>
 * base64url — client chi chot dinh dang (verify chu ky o
 * backend NoticeHub), ticket hong la BFF lệch spec thi
 * fail-closed thay vi noi hub se bi tu choi/connected gia.
 */
const NOTICE_HUB_TICKET_RE = /^v1\.(\d{10})\.([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/;

export function isValidNoticeHubTicketFormat(value: unknown): value is string {
  return typeof value === 'string' && NOTICE_HUB_TICKET_RE.test(value);
}

/**
 * dot-2838 (review151 X-16): cua so tuổi ticket phía client —
 * exp phai o (now, now+150s] (TTL BFF 120s + lệch dong ho
 * 30s, cung tran verify phía hub). Ticket het han (response
 * cu bi cap lai) hay exp xa tương lai (BFF lệch spec cap
 * ticket song dai, pha TTL) deu fail-closed ngay tai
 * validator thay vi noi hub bi tu choi roi hen noi lai 12 lan
 * cung loi deterministic. Moi connect/reconnect negotiate
 * lai nen ticket chinh thuc luon tươi trong cua so nay.
 */
export const NOTICE_HUB_TICKET_MAX_FUTURE_SEC = 150;

export function isNoticeHubTicketFresh(
  value: unknown,
  nowMs: number = Date.now(),
): value is string {
  if (!isValidNoticeHubTicketFormat(value)) return false;
  if (!Number.isFinite(nowMs) || nowMs <= 0) return false;
  const expSec = Number(value.split('.')[1]);
  const nowSec = Math.floor(nowMs / 1000);
  return expSec > nowSec && expSec <= nowSec + NOTICE_HUB_TICKET_MAX_FUTURE_SEC;
}

/**
 * dot-2514 (A081/A114): chốt response BFF POST /api/thong-bao
 * phía client fail-closed. Trước đây NoticeRealtime cast rồi
 * kiểm truthy: hubUrl/token/user/org/app non-string hoặc trắng
 * vẫn qua — new URL ném trong vòng retry, hoặc khóa hub
 * orgid|user trắng không khớp FindUser mà UI báo đã kết nối.
 * hubUrl phải http(s) không chứa credential nhúng.
 */
export function parseNoticeNegotiateState(
  json: unknown,
  nowMs: number = Date.now(),
): NoticeNegotiateState | null {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null;
  const obj = json as Record<string, unknown>;
  if (obj.ok !== true) return null;
  const fields = ['hubUrl', 'connectionToken', 'user', 'orgId', 'appId'] as const;
  const values: Record<(typeof fields)[number], string> = {
    hubUrl: '',
    connectionToken: '',
    user: '',
    orgId: '',
    appId: '',
  };
  // dot-2669: trần độ dài từng field — token/identity khổng
  // lồ từ BFF lệch spec từng tạo URL WebSocket không mở nổi
  // rồi retry 12 lần cho lỗi deterministic.
  const maxLengths: Record<(typeof fields)[number], number> = {
    hubUrl: 2048,
    connectionToken: 4096,
    user: 256,
    orgId: 256,
    appId: 256,
  };
  for (const field of fields) {
    const value = obj[field];
    if (typeof value !== 'string' || !value) return null;
    if (value.length > maxLengths[field]) return null;
    // dot-2681: token/identity chua trang ben trong/ky tu an
    // tao khoa hub orgid|user khong khop dich FindUser ma UI
    // bao connected gia. dot-2703: khong trim lang bat ky
    // field nao (ke hubUrl — URL parser tu go tab/newline
    // trong chuoi, che giau dia chi hub that); BFF cap gia
    // tri nguyên van tu session/config nen bao quanh khoang
    // trang la lệch spec.
    if (
      /\s/.test(value) ||
      hasInvisibleNoticeChars(value) ||
      // dot-2729: identity/token/hubUrl gia mao (hubUrl
      // fullwidth con bi URL parser chuan hoa lang thanh
      // host that) -> khoa hub khong khop dich/connected gia.
      hasBadNoticeIdentityChars(value) ||
      // dot-2743: khoa hub goc la orgId + ":" + usercode
      // (NoticeHub.Key) nen ":" trong user/orgId lam trung
      // khoa giua hai danh tinh (a:b/c == a/b:c) — phien nay
      // nhan thong bao cua danh tinh kia. hubUrl/token/appId
      // khong nam trong khoa nen ":" o do giu hop le.
      ((field === 'user' || field === 'orgId') && value.includes(':'))
    ) {
      return null;
    }
    // dot-2755: chuan hoa NFC rieng user/orgId (thanh phan
    // khoa hub ordinal orgId:usercode) — identity dang phan
    // ra NFD nhin nhu ma NFC nhung khong khop FindUser cua
    // nguoi gui go NFC, UI bao connected gia. token/appId/
    // hubUrl ngoai khoa hub giu nguyên van.
    values[field] =
      field === 'user' || field === 'orgId' ? value.normalize('NFC') : value;
  }
  // dot-2669: fragment trong hubUrl làm new WebSocket ném
  // SyntaxError deterministic — fail-closed ngay tại validator.
  // dot-2703: query la cung fail-closed — BFF cap hubUrl
  // {HOSP_API_URL}/signalr khong query; query san (id/admin/
  // access_token...) la lệch spec, buildHubWebSocketUrl se
  // giu lai keo theo WS neu khong chan o đây.
  // dot-2737: + path dung segment cuoi /signalr canonical
  // (isCanonicalNoticeHubUrl) — endpoint khác khong phai
  // NoticeHub ma van nhan token + identity session.
  if (!isCanonicalNoticeHubUrl(values.hubUrl)) {
    return null;
  }
  // dot-2833: hubTicket vang/null = staged chua secret;
  // co mat ma sai dinh dang/kieu la lệch spec -> null state.
  // dot-2838: them cua so tuổi exp (het han/xa tương lai
  // cung null state fail-closed, khong noi hub chac chan bi
  // tu choi roi retry deterministic).
  const hubTicket = obj.hubTicket;
  if (hubTicket !== undefined && hubTicket !== null && !isNoticeHubTicketFresh(hubTicket, nowMs)) {
    return null;
  }
  return { ...values, hubTicket: hubTicket ?? null };
}

/** URL WebSocket tới hub: http->ws, https->wss, kèm id + qs gốc. */
export function buildHubWebSocketUrl(
  hubHttpUrl: string,
  connectionToken: string,
  identity: { user: string; orgId: string; appId: string; hubTicket?: string | null },
): string {
  // dot-2514: protocol lạ từng bị ép lặng thành ws:, token/
  // identity trắng tạo khóa hub không khớp đích gửi.
  // dot-2703: fail-closed nhu parseNoticeNegotiateState —
  // trước đây ham nay trim lang token/identity, xoa fragment
  // lang, giu query la/credential san trong hubUrl va khong
  // tran/whitespace/ky tu an, nen duong goi thang (khong qua
  // validator) van tao WS lệch spec/connected gia. Tran dong
  // bo parseNoticeNegotiateState: token 4096, identity 256.
  if (
    typeof hubHttpUrl !== 'string' ||
    !hubHttpUrl ||
    hubHttpUrl.length > 2048 ||
    /\s/.test(hubHttpUrl) ||
    hasInvisibleNoticeChars(hubHttpUrl) ||
    hasBadNoticeIdentityChars(hubHttpUrl)
  ) {
    throw new Error('Địa chỉ hub thông báo không hợp lệ');
  }
  // dot-2737: duong goi thang cung chot endpoint canonical
  // nhu parseNoticeNegotiateState (path /signalr nguyên van,
  // khong %/backslash/dot-segment/double-slash/query/
  // fragment/credential) trước khi gan token + identity.
  if (!isCanonicalNoticeHubUrl(hubHttpUrl)) {
    throw new Error('Địa chỉ hub thông báo không hợp lệ');
  }
  const url = new URL(hubHttpUrl);
  // dot-2743: isHubKeyPart (user/orgId) chan them ":" —
  // dau phan cach khoa hub orgId:usercode (xem
  // parseNoticeNegotiateState); token/appId khong chan.
  const check = (
    value: string,
    maxLength: number,
    isHubKeyPart = false,
  ): string => {
    if (
      typeof value !== 'string' ||
      !value ||
      value.length > maxLength ||
      /\s/.test(value) ||
      hasInvisibleNoticeChars(value) ||
      hasBadNoticeIdentityChars(value) ||
      (isHubKeyPart && value.includes(':'))
    ) {
      throw new Error('Thiếu thông tin kết nối hub thông báo');
    }
    // dot-2755: duong goi thang cung chuan hoa NFC thanh
    // phan khoa hub nhu parseNoticeNegotiateState (xem trên);
    // token/appId nguyên van.
    return isHubKeyPart ? value.normalize('NFC') : value;
  };
  // dot-2826: identity null/sai kieu o duong goi thang tung
  // nem TypeError thay loi generic fail-closed nhu field khác.
  if (!identity || typeof identity !== 'object') {
    throw new Error('Thiếu thông tin kết nối hub thông báo');
  }
  const token = check(connectionToken, 4096);
  const user = check(identity.user, 256, true);
  const orgId = check(identity.orgId, 256, true);
  const appId = check(identity.appId, 256);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.searchParams.set('id', token);
  url.searchParams.set('user', user);
  url.searchParams.set('orgid', orgId);
  url.searchParams.set('appid', appId);
  // dot-2833: ticket co mat ma hong dinh dang thi nem loi
  // generic fail-closed nhu identity hong, khong gui ticket
  // rac len hub roi bao connected gia.
  if (identity.hubTicket !== undefined && identity.hubTicket !== null) {
    if (!isValidNoticeHubTicketFormat(identity.hubTicket)) {
      throw new Error('Thiếu thông tin kết nối hub thông báo');
    }
    url.searchParams.set('hubticket', identity.hubTicket);
  }
  return url.toString();
}
