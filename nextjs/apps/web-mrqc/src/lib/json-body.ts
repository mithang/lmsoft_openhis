/**
 * dot-1744: 7 route POST body JSON trước đây parse bằng req.json() —
 * khóa trùng trong cùng một object bị JSON.parse lấy giá trị cuối
 * và bỏ giá trị đầu im lặng (kể cả khóa viết escape, vd
 * "code" và "\u0063ode"), song song khóa query trùng dot-1681:
 * login {"username":"a","username":"b"} đăng nhập tài khoản b,
 * cai-dat ghi mã cấu hình thứ hai, phe-duyet duyệt danh sách đơn
 * thứ hai, hang-muc item.Id trùng update hạng mục thứ hai,
 * tin-nhan zyysgh trùng gửi bác sĩ thứ hai. Client thật dựng body
 * bằng JSON.stringify từ object nên không bao giờ có khóa trùng.
 * Nay body có khóa trùng ở bất kỳ tầng object nào (kể cả lồng
 * trong item/sendvo/entity) coi như JSON hỏng: parse trả null để
 * schema strict hiện có trả 400 wording cũ từng route, trước mọi
 * gọi gốc/ghi. JSON hợp lệ không trùng giữ nguyên từng giá trị;
 * chuỗi chứa dấu ngoặc/quote/khóa giả không bị nhận nhầm vì quét
 * theo cấu trúc JSON thật, và tính hợp lệ cuối cùng vẫn do
 * JSON.parse quyết định như req.json() cũ (body hỏng/rỗng/đọc lỗi
 * đều null).
 *
 * dot-1751: quét đệ quy không giới hạn độ sâu nên body JSON lồng
 * ~10.000 tầng (chỉ ~20KB, vd login
 * {"username":[[[...]]],"password":"x"} — chưa đăng nhập cũng gửi
 * được) làm scanValue ném RangeError tràn stack ra khỏi handler
 * thành 500, trong khi req.json() cũ parse được rồi schema strict
 * trả 400. Nay quá MAX_JSON_DEPTH tầng coi như body không hợp lệ
 * (parse trả null, schema cũ trả 400 wording cũ): schema thật sâu
 * tối đa 3 tầng (entity[]/item/sendvo), client thật dựng từ object
 * form nên không bao giờ gần ngưỡng, và khóa trùng chôn sâu hơn
 * ngưỡng cũng không tới được đường ghi vì hình dạng đó đã sai
 * schema ở tầng nông.
 *
 * dot-1760: req.text() giải mã UTF-8 kiểu thay thế — byte không
 * phải UTF-8 hợp lệ trong một chuỗi (vd 0xFF trong code/value của
 * cai-dat, password login, nội dung tin-nhan) thành U+FFFD rồi vẫn
 * qua schema strict và ghi/đăng nhập với giá trị đã hỏng im lặng,
 * thay vì 400 như mọi body hỏng khác (kể cả khi Content-Type khai
 * đúng charset=utf-8, dot-1760 ở lib/content-type). Nay đọc
 * arrayBuffer và giải mã TextDecoder fatal: UTF-8 hỏng trả null để
 * schema cũ trả 400 wording cũ trước mọi gọi gốc/ghi. UTF-8 hợp lệ
 * giữ nguyên từng giá trị, kể cả U+FFFD thật được mã hóa đúng
 * (EF BF BD) và BOM đầu body (decoder bỏ BOM như req.text() cũ).
 * Client thật JSON.stringify rồi fetch mã hóa UTF-8 nên không chạm.
 *
 * dot-1772: mặt còn lại của dot-1760 — escape surrogate lẻ trong
 * chuỗi JSON (vd {"code":"A\ud800","value":"1"} của cai-dat,
 * password login "x\udc00y", nội dung tin-nhan) là byte ASCII hoàn
 * toàn hợp lệ nên qua cả TextDecoder fatal lẫn schema strict, nhưng
 * chuỗi kết quả không phải Unicode hoàn chỉnh: mọi lần mã hóa UTF-8
 * ở phía sau đều thay surrogate lẻ bằng U+FFFD im lặng — checkPwd
 * băm md5 password theo UTF-8 nên các password chỉ khác nhau ở code
 * unit surrogate lẻ gộp thành cùng một hash, còn giá trị ghi xuống
 * gốc bị hỏng khác với giá trị người gọi gửi. Nay chuỗi (khóa hay
 * giá trị, bất kỳ tầng nào) chứa surrogate lẻ coi như body hỏng:
 * parse trả null để schema cũ trả 400 wording cũ trước mọi gọi
 * gốc/ghi/băm password. Cặp surrogate hợp lệ (vd emoji
 * \ud83d\ude00), tiếng Việt và U+FFFD thật giữ nguyên; client thật
 * lấy chuỗi từ ô nhập trình duyệt (ký tự Unicode hoàn chỉnh) rồi
 * JSON.stringify nên không chạm.
 *
 * dot-1780: body JSON không có trần kích thước — cả 7 route POST
 * đọc toàn bộ body vào bộ nhớ rồi giải mã/quét khóa trùng/JSON.parse/
 * quét surrogate, mỗi bước lại sao chép khuếch đại, và login chưa
 * đăng nhập cũng gửi được body hàng chục/hàng trăm MB (password hay
 * entity cham-diem không có trần độ dài ở schema) làm áp lực bộ nhớ
 * trên máy chủ trước khi schema kịp từ chối. Nay body quá
 * MAX_JSON_BODY_BYTES coi như body hỏng (parse trả null, schema cũ
 * trả 400 wording cũ trước mọi gọi gốc/ghi/băm password): đọc theo
 * stream và hủy ngay khi vượt trần nên không đệm toàn bộ body quá
 * khổ, mock không có stream thì kiểm tra byteLength của
 * arrayBuffer. Payload thật lớn nhất là entity cham-diem (mỗi dòng
 * 7 khóa ngắn; vài nghìn dòng vẫn dưới trần), cai-dat value tối đa
 * 4000 ký tự, các route còn lại là form nhỏ — client thật
 * JSON.stringify từ object form nên không chạm trần.
 */
export const MAX_JSON_DEPTH = 100;
export const MAX_JSON_BODY_BYTES = 1024 * 1024;

export async function parseJsonBody(req: {
  arrayBuffer: () => Promise<ArrayBuffer>;
  body?: ReadableStream<Uint8Array> | null;
}): Promise<unknown> {
  const bytes = await readJsonBodyBytes(req);
  if (bytes === null) return null;
  let raw: string;
  try {
    raw = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
  // dot-1751 fix-forward verify dot-1744 FAIL tĩnh: ngoài giới hạn
  // độ sâu trong scanner, bọc luôn lời gọi quét để mọi RangeError
  // còn sót đều thành null (400 wording cũ), không thoát thành 500.
  try {
    if (hasDuplicateJsonKeys(raw)) return null;
  } catch {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
  // dot-1772: surrogate lẻ (chỉ tới được qua escape \uD800-\uDFFF,
  // vì TextDecoder fatal ở trên không bao giờ sinh ra) bị mã hóa
  // UTF-8 phía sau thay bằng U+FFFD im lặng — chặn như body hỏng.
  return containsLoneSurrogate(parsed) ? null : parsed;
}

/**
 * dot-1780: đọc body tối đa MAX_JSON_BODY_BYTES byte; quá trần hoặc
 * lỗi đọc trả null. Request thật có stream nên hủy reader ngay khi
 * vượt trần thay vì đệm toàn bộ body quá khổ vào bộ nhớ; mock chỉ
 * có arrayBuffer (test cũ) thì kiểm tra byteLength sau khi đọc.
 */
async function readJsonBodyBytes(req: {
  arrayBuffer: () => Promise<ArrayBuffer>;
  body?: ReadableStream<Uint8Array> | null;
}): Promise<Uint8Array | null> {
  try {
    const stream = req.body;
    if (stream && typeof stream.getReader === 'function') {
      const reader = stream.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!value) continue;
          total += value.byteLength;
          if (total > MAX_JSON_BODY_BYTES) {
            await reader.cancel().catch(() => undefined);
            return null;
          }
          chunks.push(value);
        }
      } finally {
        reader.releaseLock();
      }
      const bytes = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return bytes;
    }
    const buffer = await req.arrayBuffer();
    return buffer.byteLength > MAX_JSON_BODY_BYTES
      ? null
      : new Uint8Array(buffer);
  } catch {
    return null;
  }
}

/**
 * dot-1772: true nếu bất kỳ chuỗi nào trong cây JSON đã parse (khóa
 * hay giá trị) chứa surrogate lẻ. Duyệt lặp bằng stack tường minh
 * thay vì đệ quy nên không phụ thuộc độ sâu cây; cây từ JSON.parse
 * không có chu trình.
 */
function containsLoneSurrogate(root: unknown): boolean {
  const stack: unknown[] = [root];
  while (stack.length > 0) {
    const value = stack.pop();
    if (typeof value === 'string') {
      if (hasLoneSurrogate(value)) return true;
    } else if (Array.isArray(value)) {
      for (const item of value) stack.push(item);
    } else if (value !== null && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) {
        stack.push(key, item);
      }
    }
  }
  return false;
}

function hasLoneSurrogate(s: string): boolean {
  for (let i = 0; i < s.length; i += 1) {
    const code = s.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = i + 1 < s.length ? s.charCodeAt(i + 1) : 0;
      if (next < 0xdc00 || next > 0xdfff) return true;
      i += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return true;
    }
  }
  return false;
}

/**
 * Quét cấu trúc JSON để tìm khóa trùng trong cùng object. Chỉ cần
 * đủ đúng để không bỏ sót khóa trùng ở JSON hợp lệ: JSON hỏng thì
 * JSON.parse ở parseJsonBody sẽ trả null, nên quét gặp cấu trúc lạ
 * chỉ dừng và trả false thay vì tự quyết định tính hợp lệ.
 */
export function hasDuplicateJsonKeys(raw: string): boolean {
  let i = 0;
  const n = raw.length;

  const skipWs = () => {
    while (i < n && (raw[i] === ' ' || raw[i] === '\t' || raw[i] === '\n' || raw[i] === '\r')) {
      i += 1;
    }
  };

  // Đọc một chuỗi JSON tại i (raw[i] === '"'), trả giá trị đã giải
  // mã escape để "code" và "\u0063ode" so bằng nhau; null nếu hỏng.
  const readString = (): string | null => {
    const start = i;
    i += 1;
    while (i < n) {
      const c = raw[i];
      if (c === '\\') {
        i += 2;
      } else if (c === '"') {
        i += 1;
        try {
          return JSON.parse(raw.slice(start, i)) as string;
        } catch {
          return null;
        }
      } else {
        i += 1;
      }
    }
    return null;
  };

  // Quét một giá trị JSON; true = có khóa trùng hoặc lồng quá sâu
  // (dot-1751, coi như body không hợp lệ), false = không,
  // null = cấu trúc hỏng/lạ (để JSON.parse quyết định).
  const scanValue = (depth: number): boolean | null => {
    if (depth > MAX_JSON_DEPTH) return true;
    skipWs();
    if (i >= n) return null;
    const c = raw[i];
    if (c === '{') {
      i += 1;
      const seen = new Set<string>();
      skipWs();
      if (raw[i] === '}') {
        i += 1;
        return false;
      }
      for (;;) {
        skipWs();
        if (raw[i] !== '"') return null;
        const key = readString();
        if (key === null) return null;
        if (seen.has(key)) return true;
        seen.add(key);
        skipWs();
        if (raw[i] !== ':') return null;
        i += 1;
        const nested = scanValue(depth + 1);
        if (nested !== false) return nested;
        skipWs();
        if (raw[i] === ',') {
          i += 1;
        } else if (raw[i] === '}') {
          i += 1;
          return false;
        } else {
          return null;
        }
      }
    }
    if (c === '[') {
      i += 1;
      skipWs();
      if (raw[i] === ']') {
        i += 1;
        return false;
      }
      for (;;) {
        const nested = scanValue(depth + 1);
        if (nested !== false) return nested;
        skipWs();
        if (raw[i] === ',') {
          i += 1;
        } else if (raw[i] === ']') {
          i += 1;
          return false;
        } else {
          return null;
        }
      }
    }
    if (c === '"') {
      return readString() === null ? null : false;
    }
    // Số/true/false/null: tiêu thụ tới dấu phân cách; JSON.parse
    // kiểm tra tính hợp lệ thật của token này.
    const start = i;
    while (i < n && !',}] \t\n\r'.includes(raw[i])) i += 1;
    return i > start ? false : null;
  };

  return scanValue(0) === true;
}
