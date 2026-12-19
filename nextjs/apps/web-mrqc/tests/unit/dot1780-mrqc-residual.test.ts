import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MAX_JSON_BODY_BYTES,
  MAX_JSON_DEPTH,
  parseJsonBody,
} from '@/lib/json-body';

/**
 * dot-1780 MRQC residual (stacked dot-1772 tip 2de13db12, verify
 * PASS tĩnh không fix-forward; base V2.2 544f734ca): body JSON
 * không có trần kích thước — 7 route POST đọc toàn bộ body vào bộ
 * nhớ rồi giải mã/quét khóa trùng/JSON.parse/quét surrogate khuếch
 * đại sao chép, login chưa đăng nhập cũng gửi được body hàng chục
 * MB (password/entity cham-diem không trần độ dài ở schema) trước
 * khi schema kịp từ chối. Nay parseJsonBody trả null (schema cũ 400
 * wording cũ trước mọi gọi gốc/ghi/băm) khi body quá
 * MAX_JSON_BODY_BYTES: đọc stream và hủy reader ngay khi vượt trần,
 * mock chỉ có arrayBuffer thì kiểm tra byteLength. Payload thật
 * lớn nhất entity cham-diem vài nghìn dòng vẫn dưới trần, cai-dat
 * value tối đa 4000 ký tự, client thật JSON.stringify từ object
 * form nên không chạm. Guard charset/UTF-8 fatal dot-1760, khóa
 * trùng dot-1744, độ sâu dot-1751, surrogate lẻ dot-1772 giữ
 * nguyên. Không đụng health/sso-adopt/drug-usage,
 * Sfzh/HealthCardNo, ManageBrowse wording, yzlx default, Shell/HO71.
 */
const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

const JSON_POST_ROUTES = [
  'app/api/auth/login/route.ts',
  'app/api/qc/cai-dat/route.ts',
  'app/api/qc/cham-diem/route.ts',
  'app/api/qc/don-xin/phe-duyet/route.ts',
  'app/api/qc/hang-muc/route.ts',
  'app/api/qc/tin-nhan/gui/route.ts',
  'app/api/sso-admin/route.ts',
];

const enc = (s: string) => ({
  arrayBuffer: async () => new TextEncoder().encode(s).buffer as ArrayBuffer,
});

const streamReq = (chunks: Uint8Array[]) => ({
  arrayBuffer: async (): Promise<ArrayBuffer> => {
    throw new Error('stream có mặt thì không đọc arrayBuffer');
  },
  body: new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  }),
});

describe('dot-1780: body JSON quá trần kích thước bị chặn trước parse/ghi', () => {
  it('7 route giữ guard chain Content-Type -> parseJsonBody, loại trừ không bị kéo vào', () => {
    for (const p of JSON_POST_ROUTES) {
      const route = read(p);
      expect(route.split('if (!hasJsonContentType(req))').length - 1, p).toBe(1);
      expect(route.split('await parseJsonBody(req)').length - 1, p).toBe(1);
      expect(route.indexOf('if (!hasJsonContentType(req))'), p).toBeLessThan(
        route.indexOf('await parseJsonBody(req)'),
      );
    }
    for (const p of [
      'app/api/health/route.ts',
      'app/api/auth/sso-adopt/route.ts',
      'app/api/drug-usage/route.ts',
    ]) {
      expect(read(p), p).not.toContain('parseJsonBody');
      expect(read(p), p).not.toContain('hasJsonContentType');
    }
    // Helper khóa cơ chế mới + toàn bộ guard cũ không rơi.
    const lib = read('lib/json-body.ts');
    expect(lib).toContain('export const MAX_JSON_BODY_BYTES = 1024 * 1024;');
    expect(lib).toContain('if (total > MAX_JSON_BODY_BYTES)');
    expect(lib).toContain('await reader.cancel()');
    expect(lib).toContain('buffer.byteLength > MAX_JSON_BODY_BYTES');
    expect(lib).toContain("new TextDecoder('utf-8', { fatal: true })");
    expect(lib).toContain('await req.arrayBuffer()');
    expect(lib).not.toContain('await req.text()');
    expect(lib).toContain('if (hasDuplicateJsonKeys(raw)) return null;');
    expect(lib).toContain('export const MAX_JSON_DEPTH = 100;');
    expect(lib).toContain('if (depth > MAX_JSON_DEPTH) return true;');
    expect(lib.split('scanValue(depth + 1)').length - 1).toBe(2);
    expect(lib).toContain('containsLoneSurrogate(parsed) ? null : parsed');
  });

  it('hành vi: body quá trần null, đúng trần qua, stream hủy khi vượt', async () => {
    // Trước sửa login 2MiB qua parse nguyên vẹn tới schema/băm.
    await expect(
      parseJsonBody(
        enc(JSON.stringify({ username: 'a', password: 'x'.repeat(2 * 1024 * 1024) })),
      ),
    ).resolves.toBeNull();
    const pad = MAX_JSON_BODY_BYTES - 8;
    const exact = `{"v":"${'x'.repeat(pad)}"}`;
    await expect(parseJsonBody(enc(exact))).resolves.toEqual({
      v: 'x'.repeat(pad),
    });
    await expect(
      parseJsonBody(enc(`{"v":"${'x'.repeat(pad + 1)}"}`)),
    ).resolves.toBeNull();
    // Stream không bao giờ đóng: vượt trần phải hủy và resolve null
    // thay vì đệm vô hạn.
    let cancelled = false;
    const infinite = {
      arrayBuffer: async (): Promise<ArrayBuffer> => {
        throw new Error('stream có mặt thì không đọc arrayBuffer');
      },
      body: new ReadableStream<Uint8Array>({
        pull(controller) {
          controller.enqueue(new Uint8Array(256 * 1024).fill(0x78));
        },
        cancel() {
          cancelled = true;
        },
      }),
    };
    await expect(parseJsonBody(infinite)).resolves.toBeNull();
    expect(cancelled).toBe(true);
    // Stream đúng trần theo chunk vẫn qua.
    const exactBytes = new TextEncoder().encode(exact);
    await expect(
      parseJsonBody(streamReq([exactBytes.slice(0, 1000), exactBytes.slice(1000)])),
    ).resolves.toEqual({ v: 'x'.repeat(pad) });
  });

  it('hành vi: payload thật/guard cũ giữ nguyên', async () => {
    const bytes = new TextEncoder().encode(
      '{"code":"Cấu hình","value":"giá trị"}',
    );
    await expect(
      parseJsonBody(streamReq([bytes.slice(0, 5), bytes.slice(5)])),
    ).resolves.toEqual({ code: 'Cấu hình', value: 'giá trị' });
    await expect(
      parseJsonBody(enc('{"username":"a","password":"x"}')),
    ).resolves.toEqual({ username: 'a', password: 'x' });
    await expect(parseJsonBody(streamReq([]))).resolves.toBeNull();
    await expect(parseJsonBody(enc(''))).resolves.toBeNull();
    // Guard cũ: khóa trùng + lồng quá sâu + surrogate lẻ + UTF-8
    // hỏng + đọc lỗi.
    await expect(
      parseJsonBody(enc('{"code":"A","code":"B","value":"1"}')),
    ).resolves.toBeNull();
    await expect(
      parseJsonBody(
        enc('['.repeat(MAX_JSON_DEPTH + 1) + '1' + ']'.repeat(MAX_JSON_DEPTH + 1)),
      ),
    ).resolves.toBeNull();
    await expect(
      parseJsonBody(enc(String.raw`{"code":"A\ud800","value":"1"}`)),
    ).resolves.toBeNull();
    await expect(
      parseJsonBody({
        arrayBuffer: async () =>
          new Uint8Array([
            ...new TextEncoder().encode('{"code":"A'),
            0xff,
            ...new TextEncoder().encode('","value":"1"}'),
          ]).buffer as ArrayBuffer,
      }),
    ).resolves.toBeNull();
    await expect(
      parseJsonBody({
        arrayBuffer: async () => {
          throw new Error('body hỏng');
        },
      }),
    ).resolves.toBeNull();
  });
});
