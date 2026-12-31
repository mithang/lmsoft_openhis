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
 */

export const AUTH_JSON_MAX_BYTES = 16 * 1024;
export const BASE_JSON_MAX_BYTES = 1024 * 1024;

export type JsonBodyResult =
  | { ok: true; value: unknown }
  | { ok: false; reason: 'too-large' | 'invalid' };

export async function readJsonBody(
  req: { headers: Headers; body: ReadableStream<Uint8Array> | null },
  maxBytes: number,
): Promise<JsonBodyResult> {
  const declared = req.headers.get('content-length');
  if (declared !== null) {
    const text = declared.trim();
    if (!/^\d+$/.test(text)) return { ok: false, reason: 'invalid' };
    if (Number(text) > maxBytes) return { ok: false, reason: 'too-large' };
  }
  if (!req.body) return { ok: false, reason: 'invalid' };

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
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
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}
