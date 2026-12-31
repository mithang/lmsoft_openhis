/**
 * Vòng 47 S4: đọc body JSON có trần byte cho mọi đường POST
 * của cổng (login, đổi mật khẩu, /api/base).
 *
 * Trước đây cả ba đường đều `await req.json()` không trần:
 * Next route handler không tự kẹp kích thước body như server
 * action (mặc định 1MB), nên một request JSON hàng trăm MB bị
 * đệm + parse nguyên khối trong tiến trình cổng — VM vận hành
 * 8GB dùng chung SQL/Redis/API, một request chưa xác thực tới
 * /api/auth/login đủ ép bộ nhớ của mọi dịch vụ. Chuỗi username/
 * mật khẩu khổng lồ còn đi thẳng lên CheckPwd upstream vì
 * schema login không có max. Kiểm Origin CSRF ở middleware
 * không chặn đường này: client không phải browser tự khai
 * Origin khớp Host là qua cổng CSRF, và login vốn không cần
 * phiên — trần byte là chốt duy nhất ở lớp này.
 *
 * Trần chọn theo payload thật của giao diện:
 * - AUTH 16KiB: login/đổi mật khẩu chỉ hai chuỗi ngắn; 16KiB
 *   vẫn dư hàng nghìn ký tự cho mật khẩu dài bất thường.
 * - BASE 1MiB: biểu mẫu danh mục vài KB, danh sách ủy quyền/
 *   vai trò bị sanitize kẹp mảng 1000 phần tử (base-actions)
 *   nên payload hợp lệ lớn nhất cũng chỉ vài chục KB; 1MiB
 *   khớp mặc định server action của Next, dư một bậc độ lớn.
 *
 * Hợp đồng fail-closed:
 * - Content-Length khai vượt trần -> too-large ngay, không đọc
 *   stream; Content-Length có mặt mà không phải số nguyên thập
 *   phân -> invalid (header hỏng, không đoán).
 * - Content-Length khai nhỏ hơn thật/chunked không khai: đếm
 *   byte theo stream, vượt trần giữa chừng là hủy nguồn
 *   (reader.cancel) và trả too-large — bộ nhớ đệm không bao
 *   giờ vượt trần + một chunk.
 * - Body vắng/rỗng, UTF-8 hỏng (TextDecoder fatal), JSON hỏng
 *   -> invalid, caller giữ nguyên thông điệp 400 cũ.
 * Caller trả 413 tường minh cho too-large, không echo kích
 * thước client khai vào response.
 *
 * Vòng 69 S4: trần NaN/Infinity làm mọi so sánh vượt trần
 * thành false — mất trần hoàn toàn (fail-open); Content-Length
 * khai lệch số byte thật vẫn qua khi dưới trần; JSON.parse
 * nuốt khóa trùng lặng (khóa sau thắng, kể cả dạng escape
 * \u0054oken trùng Token), số 1e999 thành Infinity rồi
 * serialize tiếp thành null giả, nguyên vượt safe-integer
 * mất chính xác thành mã giả, lồng hàng nghìn cấp và
 * surrogate lẻ đi nguyên văn, chunk không phải Uint8Array
 * làm tổng byte NaN rồi ném RangeError khó hiểu, chunk rỗng
 * vô hạn quay vòng không bao giờ chạm trần. Nay trần phải
 * là nguyên dương hữu hạn (sai là lỗi lập trình, ném
 * TypeError), Content-Length phải khớp đúng số byte đọc
 * được, và văn bản JSON qua bộ quét fail-closed: khóa trùng
 * sau giải escape, số không hữu hạn/nguyên vượt
 * safe-integer, lồng quá 64 cấp, surrogate lẻ đều invalid;
 * chunk sai kiểu hoặc quá 1024 chunk rỗng liên tiếp cũng
 * invalid và hủy nguồn. []/0/null thật, khóa giống nhau ở
 * object anh em và cặp surrogate thật giữ nguyên.
 */

export const AUTH_JSON_MAX_BYTES = 16 * 1024;
export const BASE_JSON_MAX_BYTES = 1024 * 1024;

export type JsonBodyResult =
  | { ok: true; value: unknown }
  | { ok: false; reason: 'too-large' | 'invalid' };

const MAX_JSON_DEPTH = 64;
const MAX_EMPTY_CHUNKS = 1024;

/**
 * Quét văn bản JSON đã parse được để chốt các dạng JSON.parse
 * nuốt lặng: khóa trùng trong cùng object (sau giải escape),
 * số không hữu hạn/nguyên vượt safe-integer, lồng quá sâu,
 * surrogate lẻ. Trả false là invalid.
 */
function scanJsonText(text: string): boolean {
  let i = 0;
  const skipWs = () => {
    while (i < text.length && ' \t\n\r'.includes(text[i])) i += 1;
  };
  const parseString = (): string | null => {
    // text[i] === '"'
    i += 1;
    let out = '';
    while (i < text.length) {
      const ch = text[i];
      if (ch === '"') {
        i += 1;
        return out;
      }
      if (ch === '\\') {
        const esc = text[i + 1];
        if (esc === 'u') {
          const hex = text.slice(i + 2, i + 6);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) return null;
          const code = parseInt(hex, 16);
          i += 6;
          if (code >= 0xd800 && code <= 0xdbff) {
            // Surrogate cao phải đi cặp escape surrogate thấp ngay sau.
            if (text[i] !== '\\' || text[i + 1] !== 'u') return null;
            const hex2 = text.slice(i + 2, i + 6);
            if (!/^[0-9a-fA-F]{4}$/.test(hex2)) return null;
            const code2 = parseInt(hex2, 16);
            if (code2 < 0xdc00 || code2 > 0xdfff) return null;
            out += String.fromCharCode(code, code2);
            i += 6;
          } else if (code >= 0xdc00 && code <= 0xdfff) {
            return null;
          } else {
            out += String.fromCharCode(code);
          }
          continue;
        }
        const simple: Record<string, string> = {
          '"': '"',
          '\\': '\\',
          '/': '/',
          b: '\b',
          f: '\f',
          n: '\n',
          r: '\r',
          t: '\t',
        };
        if (!(esc in simple)) return null;
        out += simple[esc];
        i += 2;
        continue;
      }
      const code = ch.charCodeAt(0);
      if (code >= 0xd800 && code <= 0xdbff) {
        const next = text.charCodeAt(i + 1);
        if (!(next >= 0xdc00 && next <= 0xdfff)) return null;
        out += ch + text[i + 1];
        i += 2;
        continue;
      }
      if (code >= 0xdc00 && code <= 0xdfff) return null;
      out += ch;
      i += 1;
    }
    return null;
  };
  const parseValue = (depth: number): boolean => {
    skipWs();
    const ch = text[i];
    if (ch === '{') {
      if (depth > MAX_JSON_DEPTH) return false;
      i += 1;
      const keys = new Set<string>();
      skipWs();
      if (text[i] === '}') {
        i += 1;
        return true;
      }
      for (;;) {
        skipWs();
        if (text[i] !== '"') return false;
        const key = parseString();
        if (key === null || keys.has(key)) return false;
        keys.add(key);
        skipWs();
        if (text[i] !== ':') return false;
        i += 1;
        if (!parseValue(depth + 1)) return false;
        skipWs();
        if (text[i] === ',') {
          i += 1;
          continue;
        }
        if (text[i] === '}') {
          i += 1;
          return true;
        }
        return false;
      }
    }
    if (ch === '[') {
      if (depth > MAX_JSON_DEPTH) return false;
      i += 1;
      skipWs();
      if (text[i] === ']') {
        i += 1;
        return true;
      }
      for (;;) {
        if (!parseValue(depth + 1)) return false;
        skipWs();
        if (text[i] === ',') {
          i += 1;
          continue;
        }
        if (text[i] === ']') {
          i += 1;
          return true;
        }
        return false;
      }
    }
    if (ch === '"') return parseString() !== null;
    if (text.startsWith('true', i)) {
      i += 4;
      return true;
    }
    if (text.startsWith('false', i)) {
      i += 5;
      return true;
    }
    if (text.startsWith('null', i)) {
      i += 4;
      return true;
    }
    const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(i));
    if (!m) return false;
    const n = Number(m[0]);
    if (!Number.isFinite(n)) return false;
    if (Number.isInteger(n) && !Number.isSafeInteger(n)) return false;
    i += m[0].length;
    return true;
  };
  if (!parseValue(1)) return false;
  skipWs();
  return i === text.length;
}

export async function readJsonBody(
  req: { headers: Headers; body: ReadableStream<Uint8Array> | null },
  maxBytes: number,
): Promise<JsonBodyResult> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0) {
    throw new TypeError('Trần byte body JSON phải là nguyên dương hữu hạn');
  }
  const declared = req.headers.get('content-length');
  let declaredBytes: number | null = null;
  if (declared !== null) {
    const text = declared.trim();
    if (!/^\d+$/.test(text)) return { ok: false, reason: 'invalid' };
    declaredBytes = Number(text);
    if (declaredBytes > maxBytes) return { ok: false, reason: 'too-large' };
  }
  if (!req.body) return { ok: false, reason: 'invalid' };

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  let emptyChunks = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) {
        emptyChunks += 1;
        if (emptyChunks > MAX_EMPTY_CHUNKS) {
          await reader.cancel().catch(() => undefined);
          return { ok: false, reason: 'invalid' };
        }
        continue;
      }
      if (!(value instanceof Uint8Array)) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, reason: 'invalid' };
      }
      emptyChunks = 0;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, reason: 'too-large' };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, reason: 'invalid' };
  } finally {
    reader.releaseLock();
  }
  if (total === 0) return { ok: false, reason: 'invalid' };
  if (declaredBytes !== null && total !== declaredBytes) {
    return { ok: false, reason: 'invalid' };
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  let value: unknown;
  try {
    value = JSON.parse(text) as unknown;
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (!scanJsonText(text)) return { ok: false, reason: 'invalid' };
  return { ok: true, value };
}
