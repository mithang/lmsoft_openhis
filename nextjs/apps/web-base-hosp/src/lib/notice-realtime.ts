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
  // dot-2681: so khung da quet (ca hong/rỗng) de component đếm
  // rate-cap xuyên chunk, không chi trần từng chunk.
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
  // dot-2826: giữ ZWJ/ZWNJ của text that (emoji ghep/script,
  // đường gửi dot-2681/2703 da chap nhận) — go lang làm lỗi
  // hiển thị lệch nguyên van. Chi-ZWJ/ZWNJ van không phải text.
  const cleaned = stripNoticeDisplayChars(text).trim();
  if (!stripInvisibleNoticeChars(cleaned).trim()) return null;
  if (cleaned.length <= MAX_HUB_ERROR_LENGTH) return cleaned;
  // dot-2681: cắt không chẻ đôi cap surrogate như tin nhắn
  // (dot-2669 mới sửa đường tin, đường lỗi con sót).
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
  // dot-2686: khung handshake SignalR Core chi có dạng {} /
  // {error} (ping {type:6} có the den trước). Trước đây mọi
  // khung không type — kể cả invocation {target,arguments}
  // thiếu type hay {foo:1} — đều là "ok" -> connected gia.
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
 * dot-2681 (review125, residual dot-2669): reconnect delay cố
 * định 5s làm mọi terminal cung hẹn một lúc khi hub restart
 * (thundering herd vào negotiate). Exponential backoff 2s ->
 * trần 30s + equal jitter (nua dưới cố định, nua trên ngau
 * nhien) theo pattern SignalR Core client; attempt sai kiểu
 * về bac trần, random sai kiểu kep về [0,1] — không bao giờ
 * retry tuc thì. randomValue tiêm được de test xác định.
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
 * dot-2681: giam sat half-open. Hub AddSignalR() mặc định
 * (HOSP.API Program.cs không cấu hình riêng) gửi ping
 * keep-alive mỗi 15s; qua 45s (3 ping) không khung nào thì
 * socket coi như chet nua — component dong de nối lại thay
 * vi bao "connected" gia tới khi TCP tu dong. Timestamp hong
 * thì stale (dong/nối lại), dong ho lui không dong oan.
 */
export const NOTICE_REALTIME_STALE_MS = 45000;

// dot-2686: trần cho negotiate fetch + handshake WebSocket.
// Trước đây BFF/hub treo (socket mở nhưng không gửi khung
// handshake) giữ status "connecting" vo hạn — watchdog ping
// chi chay sau handshake. 15s = 1 chu kỳ ping keep-alive.
export const NOTICE_NEGOTIATE_TIMEOUT_MS = 15000;
export const NOTICE_HANDSHAKE_TIMEOUT_MS = 15000;

export function isNoticeRealtimeStale(lastFrameAtMs: number, nowMs: number): boolean {
  if (!Number.isFinite(lastFrameAtMs) || !Number.isFinite(nowMs)) return true;
  if (nowMs < lastFrameAtMs) return false;
  return nowMs - lastFrameAtMs > NOTICE_REALTIME_STALE_MS;
}

/**
 * dot-2681: rate-cap khung xuyên chunk. Trần 256 khung/chunk
 * (dot-2611/2669) không chan flood nhiều chunk nho lien tuc
 * (hub không auth broadcast được) bắt browser parse/setState
 * không trần theo thời gian. 1024 khung/10s là du cho burst
 * thông bao that + ping 15s; vượt -> component dong terminal
 * như overflow. Count sai kiểu/am kep về 0, không am bộ đếm.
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
  // dot-2826: state hong (count NaN/am/lẻ, windowStart NaN)
  // từng làm phep so sanh exceeded thanh false — rate-cap
  // fail-open. State do component giữ nên hong là lỗi nội bộ,
  // dong terminal như overflow thay vi tiếp tuc nhận flood.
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
 * dot-2791 (X-16): chi "sendToUser" là đường có auth — server
 * NoticeController.SendNoticeToUser ([DefaultAuthorize], token
 * dịch vu) gửi Clients.Client(connectionId). Cac target con
 * lai (showMessage tu GET getmsg không auth; addNewMessage-
 * ToPage/addContosoChatMessageToPage/broadcastMessage/
 * addChatMessage tu hub method SendToAll/SendToOtherUsers/...
 * mà bất kỳ client nào nối hub không auth cung gọi được) là
 * broadcast gia mạo được: UI danh dấu "chưa xác thực nguon",
 * không trinh bay như thông bao hệ thống da xác thực. Dong
 * hoan toàn cần backend auth hub (residual X-16, ngoài Next).
 */
export function isVerifiedNoticeTarget(target: string): boolean {
  return target === 'sendToUser';
}

/**
 * dot-2845 review152 (A114/A115): backend da dong hết đường
 * broadcast không auth — GET getmsg tra 410 (dot-2833), mỗi
 * method hub client-goi-duoc luôn HubException, hub bắt
 * ticket rang identity (X-16 promote r151). Target duy nhất
 * con hợp lệ là "sendToUser" tu SendNoticeToUser có auth.
 * Client chi render tin qua ham nay: showMessage/add* con
 * sót (hub cu/khác host/gia mạo) bi bo hẳn thay vi hiện kèm
 * nhận "chưa xác thực" như trước dot-2833. Parser
 * toNoticeRealtimeMessage giữ nguyên cho khoa lich su/chan
 * doan, đường hiển thị không dung truc tiếp nua.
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
// dot-2686: lone surrogate (JSON "\ud800" không cap) là ký
// tự hỏng — phía nhận render thay the, .NET có the thay bằng
// U+FFFD làm ack lệch message. Go o đường nhận, chan o đường
// gửi qua hasInvisibleNoticeChars/hasLoneSurrogate.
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
      // eslint-disable-next-line no-misleading-character-class -- cố y go combining/format an
      /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff9-\ufffb\u{e0000}-\u{e007f}\u{e0100}-\u{e01ef}]/gu,
      '',
    );
}

export function hasInvisibleNoticeChars(text: string): boolean {
  return stripInvisibleNoticeChars(text) !== text;
}

/**
 * dot-2826 (review149 X-16): bản sanitize cho TEXT HIỂN THI —
 * như stripInvisibleNoticeChars nhưng giữ ZWJ U+200D/ZWNJ
 * U+200C, thanh phần text that (emoji ghep, script) mà đường
 * gửi (dot-2681/2703) va field tùy chọn hộp tin da chap nhận.
 * Trước đây tin realtime/lỗi hub bi go hai ký tự nay nên nối
 * dung hiển thị lệch ack nguyên van. Định danh/token van dung
 * stripInvisibleNoticeChars/hasInvisibleNoticeChars strict;
 * variation selector van bi go o đường nhận như dot-2681.
 * Caller phải tu chan text chi gom ZWJ/ZWNJ (stripInvisible
 * con lai trang) de không thanh dong trong gia.
 */
export function stripNoticeDisplayChars(text: string): string {
  return stripLoneSurrogates(text)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g, '')
    .replace(
      // eslint-disable-next-line no-misleading-character-class -- cố y go combining/format an, giữ ZWJ/ZWNJ
      /[\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b\u200e-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff9-\ufffb\u{e0000}-\u{e007f}\u{e0100}-\u{e01ef}]/gu,
      '',
    );
}

// dot-2729 (review133, respawn kế hoạch dot-2725): định danh
// notice chứa ký tự giả mạo/hong dong bo tap isBadKeyText
// (alias-guard dot-2706/2713, không import de notice lib tu
// chứa như trần 500 dot-2611): fullwidth FF01-FF65/FFE0-FFEF
// (kể cả phẩy fullwidth FF0C không bi split csv), U+FFFD,
// noncharacter FDD0-FDEF/FFFE/FFFF/cuối mặt phang, phẩy
// trong mã don, placeholder '&nbsp;' nguyên van. Mã như vay
// nhin như that nhưng FindUser/SQL CI khớp nguyên van không
// trung đích nào: ack SUCCESS đếm phantom, khoa hub
// orgid|user không khớp mà UI bao connected gia (invalid
// phải invalid-that sau dedupe). Chi ap định danh/token/
// hubUrl — text hiển thị/message fullwidth/FFFD là nội dung
// that; dấu tieng Viet/CJK/'*'/'-_.' legacy giữ hợp lệ.
const BAD_NOTICE_IDENTITY_CHARS =
  /[,\uff01-\uff65\uffe0-\uffef\ufffd\ufdd0-\ufdef\ufffe\uffff\u{1fffe}\u{1ffff}\u{2fffe}\u{2ffff}\u{3fffe}\u{3ffff}\u{4fffe}\u{4ffff}\u{5fffe}\u{5ffff}\u{6fffe}\u{6ffff}\u{7fffe}\u{7ffff}\u{8fffe}\u{8ffff}\u{9fffe}\u{9ffff}\u{afffe}\u{affff}\u{bfffe}\u{bffff}\u{cfffe}\u{cffff}\u{dfffe}\u{dffff}\u{efffe}\u{effff}\u{ffffe}\u{fffff}\u{10fffe}\u{10ffff}]/u;

export function hasBadNoticeIdentityChars(text: string): boolean {
  return text.toLowerCase() === '&nbsp;' || BAD_NOTICE_IDENTITY_CHARS.test(text);
}

/**
 * dot-2761 (review138): thanh phần khoa hub orgId:usercode
 * lấy tu SESSION phía BFF (negotiate /api/thong-bao + org
 * đường gửi /api/hosp/notice). dot-2755 da chuẩn hoa NFC +
 * chan ":" o segment người nhận va identity phía client,
 * nhưng identity session con nguyên van: org NFD đường gửi
 * FindUser khoa "orgNFD:recipientNFC" không khớp phiên nối
 * NFC (phantom ack SUCCESS), org/user chứa ":" trung khoa
 * cap danh tính khác (a:b/c == a/b:c), negotiate van tra
 * ok:true rồi client mới tu chối. Nay BFF dung chung một
 * canonical: NFC, fail-closed (null) khi rỗng/vượt trần
 * 256 như validator client/chứa trang/ký tự ẩn/gia mạo/":".
 * Caller tu trim gia tri session trước (sessionOrganizeId/
 * userCode) — ham không trim lang de dong bo
 * parseNoticeNegotiateState. Không fallback sang danh tính/
 * cơ so khác o caller: đổi pham vi am tham nguy hiem hon
 * bao lỗi ro.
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

// dot-2737 (review134): định danh ENDPOINT hub. Hub that duy
// nhất là MapHub<NoticeHub>("/signalr") (HOSP.API Program.cs)
// va BFF chi cap hubUrl = {HOSP_API_URL}/signalr (prefix path
// của HOSP_API_URL nếu có). Trước đây validator chi kiểm
// http(s)/credential/query/fragment/fullwidth nên path khác
// (/admin, /signalr/, /SignalR, //signalr, /%73ignalr,
// \signalr, /foo/../signalr — URL parser rut gon/giai mã
// lang) van qua: browser mở WebSocket kèm connectionToken +
// user/orgid/appid tới endpoint không phải NoticeHub, ro
// identity/token sang đích lạ hoặc "connected" gia vào hub
// khác. Nay path phải dung segment cuối "/signalr" nguyên
// van canonical: không %/backslash/dot-segment/double-slash
// trong chuỗi tho (BFF không bao giờ cap dạng mã hoa).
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

// dot-2703 (review129): ký tự ẩn gia mạo trong text that —
// phía nhận sanitize (stripInvisibleNoticeChars) go chung nên
// nội dung hiển thị lệch ack/message da gửi (ZWSP, soft
// hyphen, CGJ, hangul/Khmer filler, word joiner + invisible
// operators, deprecated format, BOM, Mongolian vowel
// separator). ZWJ/ZWNJ/variation selector giữ hợp lệ: emoji
// sequence + script that cần chung (dot-2681/2686), residual
// ghi report.
const DECEPTIVE_INVISIBLE_NOTICE_CHARS =
  // eslint-disable-next-line no-misleading-character-class -- cố y kiểm format an
  /[\u00ad\u034f\u115f\u1160\u17b4\u17b5\u180e\u200b\u2060-\u2064\u206a-\u206f\u3164\ufeff\uffa0]/u;

export function hasDeceptiveInvisibleNoticeChars(text: string): boolean {
  return DECEPTIVE_INVISIBLE_NOTICE_CHARS.test(text);
}

function sanitizeNoticeText(text: string): string | null {
  // dot-2826: giữ ZWJ/ZWNJ text that (xem stripNoticeDisplay-
  // Chars); tin chi gom ký tự ẩn/ZWJ/ZWNJ không phải tin.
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
      // dot-2686: nick/body/at chi ký tự ẩn từng qua trim rồi
      // sanitize thanh dong gia "nick:  (time)" — chốt phần
      // hiển thị that trước khi ghep, body an = không phải tin.
      // dot-2826: display strip giữ ZWJ/ZWNJ; nick/at chi ký
      // tự ẩn thì bo, body chi ký tự ẩn thì không phải tin.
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
      // dot-2686: message/name chi ký tự ẩn -> dong gia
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
  // dot-2737: BFF xin negotiateVersion=1 truc tiếp tới hub
  // local, client không ho tro dạng redirect {url,
  // accessToken} (Azure SignalR). Trước đây hai field nay bi
  // bo qua lang: token cap cho đích redirect bi dung nối
  // thang hub local kèm identity session. Version có mặt mà
  // khác 1 cung lệch phiên da xin — fail-closed ca hai;
  // version vắng mặt (fixture cu) giữ hợp lệ.
  // dot-2743: negotiate thanh công không có field error;
  // {error, connectionToken,...} là phản hoi lỗi kèm token
  // lệch spec — trước đây van nối thang hub như thanh công.
  if (
    'url' in obj ||
    'accessToken' in obj ||
    'error' in obj ||
    ('negotiateVersion' in obj && obj.negotiateVersion !== 1)
  ) {
    throw new Error('Phản hồi negotiate SignalR không hợp lệ');
  }
  const token = obj.connectionToken;
  // dot-2681: dong bo trần token 4096 phía client (dot-2669)
  // ngay o BFF + token chứa trang/ký tự ẩn không bao giờ khớp
  // phiên hub; transports flood cung fail-closed.
  // dot-2703: token bao quanh khoảng trang không trim lang —
  // hub cap token nguyên van, bản da trim không khớp phiên
  // negotiate mà UI van bao connected gia khi WS mở được.
  if (
    typeof token !== 'string' ||
    !token ||
    token.length > 4096 ||
    /\s/.test(token) ||
    hasInvisibleNoticeChars(token) ||
    // dot-2729: token fullwidth/hong/phẩy không khớp phiên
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
        // dot-2826: transferFormats flood (hub chi có Text/
        // Binary) fail-closed như transports trần 16 o trên.
        transport.transferFormats.length <= 16 &&
        transport.transferFormats.includes('Text')
      );
    });
  if (!hasWebSockets) {
    throw new Error('Hub SignalR không hỗ trợ WebSockets');
  }
  return { connectionToken: token };
}

// dot-2810 (review146): trần body negotiate trước JSON.parse.
// Response hợp lệ chi gom connectionToken (trần 4096) +
// availableTransports (trần 16) nên 64K là du; trước đây BFF
// upstream.json() doc/parse không trần rồi parseNegotiate-
// Response mới kiểm token — hub hong/doc tra JSON không lộ
// tốn RAM BFF trước khi bi tu chối. JSON hong cung fail-closed
// cung một lỗi generic, không echo body upstream.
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
 * dot-2816 (review147 X-16): rate-limit BFF theo danh tính
 * session org:user cho negotiate (mint connectionToken
 * upstream) va gửi thông bao (token dịch vu, tới 500 người
 * nhận/lần). Trước đây ca hai không trần theo thời gian: phiên
 * da đăng nhập hammer negotiate/spam sendToUser không gioi hạn
 * (hub không auth, không có lop chan nào phía backend). Trần
 * rộng rãi cho người that: negotiate 60/phut (reconnect tối da
 * 12 lần backoff + nhiều tab), gửi 20/phut (form người dung).
 * Cửa sổ cố định trong process BFF; nhiều instance thì trần
 * nhận theo so instance (residual, cần store chung khi scale
 * ngang). Map có trần khoa + don hết hạn de không phinh RAM;
 * đầy khoa mới thì fail-closed. Key/now hong, dong ho lui:
 * không mở khoa sớm.
 */
export const NOTICE_RATE_WINDOW_MS = 60_000;
export const NOTICE_NEGOTIATE_RATE_MAX = 60;
export const NOTICE_SEND_RATE_MAX = 20;
// dot-2821 (review148 X-16): đường doc nhóm/hộp tin cung có
// trần như negotiate/gửi — mỗi GET là 2 upstream MsgQueue,
// trước đây phiên da đăng nhập hammer doc không trần trong
// khi hai đường kia da bi chan dot-2816. 60/phut du cho tải
// trang + thu lai thu công + nhiều tab.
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
  // null = staged chưa cấu hình secret ngoài production.
  hubTicket: string | null;
}

/**
 * dot-2833: định dạng ticket v1.<expSec>.<nonce22>.<sig43>
 * base64url — client chi chốt định dạng (verify chữ ký o
 * backend NoticeHub), ticket hong là BFF lệch spec thì
 * fail-closed thay vi nối hub se bi tu chối/connected gia.
 */
const NOTICE_HUB_TICKET_RE = /^v1\.(\d{10})\.([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/;

export function isValidNoticeHubTicketFormat(value: unknown): value is string {
  return typeof value === 'string' && NOTICE_HUB_TICKET_RE.test(value);
}

/**
 * dot-2838 (review151 X-16): cửa sổ tuổi ticket phía client —
 * exp phải o (now, now+150s] (TTL BFF 120s + lệch dong ho
 * 30s, cung trần verify phía hub). Ticket hết hạn (response
 * cu bi cap lai) hay exp xa tương lai (BFF lệch spec cap
 * ticket song dài, pha TTL) đều fail-closed ngay tại
 * validator thay vi nối hub bi tu chối rồi hẹn nối lại 12 lần
 * cung lỗi deterministic. Mỗi connect/reconnect negotiate
 * lai nên ticket chính thức luôn tươi trong cửa sổ nay.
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
    // dot-2681: token/identity chứa trang ben trong/ký tự ẩn
    // tao khoa hub orgid|user không khớp đích FindUser mà UI
    // bao connected gia. dot-2703: không trim lang bất kỳ
    // field nào (kể hubUrl — URL parser tu go tab/newline
    // trong chuỗi, che giau dia chi hub that); BFF cap gia
    // tri nguyên van tu session/config nên bao quanh khoảng
    // trang là lệch spec.
    if (
      /\s/.test(value) ||
      hasInvisibleNoticeChars(value) ||
      // dot-2729: identity/token/hubUrl gia mạo (hubUrl
      // fullwidth con bi URL parser chuẩn hoa lang thanh
      // host that) -> khoa hub không khớp đích/connected gia.
      hasBadNoticeIdentityChars(value) ||
      // dot-2743: khoa hub gốc là orgId + ":" + usercode
      // (NoticeHub.Key) nên ":" trong user/orgId làm trung
      // khoa giữa hai danh tính (a:b/c == a/b:c) — phiên nay
      // nhận thông bao của danh tính kia. hubUrl/token/appId
      // không nam trong khoa nên ":" o do giữ hợp lệ.
      ((field === 'user' || field === 'orgId') && value.includes(':'))
    ) {
      return null;
    }
    // dot-2755: chuẩn hoa NFC riêng user/orgId (thanh phần
    // khoa hub ordinal orgId:usercode) — identity đang phần
    // ra NFD nhin như mã NFC nhưng không khớp FindUser của
    // người gửi go NFC, UI bao connected gia. token/appId/
    // hubUrl ngoài khoa hub giữ nguyên van.
    values[field] =
      field === 'user' || field === 'orgId' ? value.normalize('NFC') : value;
  }
  // dot-2669: fragment trong hubUrl làm new WebSocket ném
  // SyntaxError deterministic — fail-closed ngay tại validator.
  // dot-2703: query lạ cung fail-closed — BFF cap hubUrl
  // {HOSP_API_URL}/signalr không query; query san (id/admin/
  // access_token...) là lệch spec, buildHubWebSocketUrl se
  // giữ lai kéo theo WS nếu không chan o đây.
  // dot-2737: + path dung segment cuối /signalr canonical
  // (isCanonicalNoticeHubUrl) — endpoint khác không phải
  // NoticeHub mà van nhận token + identity session.
  if (!isCanonicalNoticeHubUrl(values.hubUrl)) {
    return null;
  }
  // dot-2833: hubTicket vắng/null = staged chưa secret;
  // có mặt mà sai định dạng/kiểu là lệch spec -> null state.
  // dot-2838: thêm cửa sổ tuổi exp (hết hạn/xa tương lai
  // cung null state fail-closed, không nối hub chac chan bi
  // tu chối rồi retry deterministic).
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
  // dot-2703: fail-closed như parseNoticeNegotiateState —
  // trước đây ham nay trim lang token/identity, xóa fragment
  // lang, giữ query lạ/credential san trong hubUrl va không
  // trần/whitespace/ký tự ẩn, nên đường gọi thang (không qua
  // validator) van tao WS lệch spec/connected gia. Trần dong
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
  // dot-2737: đường gọi thang cung chốt endpoint canonical
  // như parseNoticeNegotiateState (path /signalr nguyên van,
  // không %/backslash/dot-segment/double-slash/query/
  // fragment/credential) trước khi gán token + identity.
  if (!isCanonicalNoticeHubUrl(hubHttpUrl)) {
    throw new Error('Địa chỉ hub thông báo không hợp lệ');
  }
  const url = new URL(hubHttpUrl);
  // dot-2743: isHubKeyPart (user/orgId) chan thêm ":" —
  // dấu phân cach khoa hub orgId:usercode (xem
  // parseNoticeNegotiateState); token/appId không chan.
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
    // dot-2755: đường gọi thang cung chuẩn hoa NFC thanh
    // phần khoa hub như parseNoticeNegotiateState (xem trên);
    // token/appId nguyên van.
    return isHubKeyPart ? value.normalize('NFC') : value;
  };
  // dot-2826: identity null/sai kiểu o đường gọi thang từng
  // nem TypeError thay lỗi generic fail-closed như field khác.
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
  // dot-2833: ticket có mặt mà hong định dạng thì nem lỗi
  // generic fail-closed như identity hong, không gửi ticket
  // rác len hub rồi bao connected gia.
  if (identity.hubTicket !== undefined && identity.hubTicket !== null) {
    if (!isValidNoticeHubTicketFormat(identity.hubTicket)) {
      throw new Error('Thiếu thông tin kết nối hub thông báo');
    }
    url.searchParams.set('hubticket', identity.hubTicket);
  }
  return url.toString();
}
