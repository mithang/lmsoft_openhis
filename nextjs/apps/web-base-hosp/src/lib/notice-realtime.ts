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
 * SendAsync("sendToUser", message, notice)) không tới được browser.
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
 * Tách khung SignalR JSON khỏi chunk WebSocket: mỗi khung kết thúc 0x1e,
 * phần dở dang cuối chunk giữ lại làm `rest` cho chunk sau. Khung không
 * phải JSON object bị bỏ qua (không ném vỡ kết nối vì 1 khung lạ).
 */
export function parseSignalRFrames(chunk: string): {
  messages: SignalRMessage[];
  rest: string;
} {
  const parts = chunk.split(SIGNALR_RECORD_SEPARATOR);
  const rest = parts.pop() ?? '';
  const messages: SignalRMessage[] = [];
  for (const part of parts) {
    if (!part.trim()) continue;
    try {
      const parsed: unknown = JSON.parse(part);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        messages.push(parsed as SignalRMessage);
      }
    } catch {
      // Khung hỏng: bỏ qua, giữ kết nối cho khung hợp lệ tiếp theo.
    }
  }
  return { messages, rest };
}

export interface NoticeRealtimeMessage {
  target: string;
  text: string;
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
export function toNoticeRealtimeMessage(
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
      const nick = first.slice(0, firstComma).trim();
      const body = first.slice(firstComma + 1, lastComma).trim();
      const at = first.slice(lastComma + 1).trim();
      return {
        target: msg.target,
        text: `${nick ? `${nick}: ` : ''}${body}${at ? ` (${at})` : ''}`,
      };
    }
    case 'addNewMessageToPage':
    case 'addContosoChatMessageToPage':
    case 'broadcastMessage': {
      const second = typeof args[1] === 'string' ? args[1] : '';
      const text = second ? `${first ? `${first}: ` : ''}${second}` : first;
      return text.trim() ? { target: msg.target, text } : null;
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
  const token = obj.connectionToken;
  if (typeof token !== 'string' || !token.trim()) {
    throw new Error('Phản hồi negotiate SignalR thiếu connectionToken');
  }
  const transports = obj.availableTransports;
  const hasWebSockets =
    Array.isArray(transports) &&
    transports.some(
      (t) =>
        !!t &&
        typeof t === 'object' &&
        (t as Record<string, unknown>).transport === 'WebSockets',
    );
  if (!hasWebSockets) {
    throw new Error('Hub SignalR không hỗ trợ WebSockets');
  }
  return { connectionToken: token };
}

/** URL WebSocket tới hub: http->ws, https->wss, kèm id + qs gốc. */
export function buildHubWebSocketUrl(
  hubHttpUrl: string,
  connectionToken: string,
  identity: { user: string; orgId: string; appId: string },
): string {
  const url = new URL(hubHttpUrl);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  url.searchParams.set('id', connectionToken);
  url.searchParams.set('user', identity.user);
  url.searchParams.set('orgid', identity.orgId);
  url.searchParams.set('appid', identity.appId);
  return url.toString();
}
