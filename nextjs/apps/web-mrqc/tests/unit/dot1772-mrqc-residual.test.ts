import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MAX_JSON_DEPTH, parseJsonBody } from '@/lib/json-body';

/**
 * dot-1772 MRQC residual (stacked dot-1760 tip 2bcaa8117; base V2.2
 * 544f734ca): mặt encoding còn lại của dot-1760. Escape surrogate lẻ
 * trong chuỗi JSON ({"code":"A\ud800"}, password login "x\udc00y")
 * là byte ASCII hợp lệ nên qua cả TextDecoder fatal lẫn schema
 * strict, nhưng mọi mã hóa UTF-8 phía sau thay surrogate lẻ bằng
 * U+FFFD im lặng: checkPwd băm md5 password theo UTF-8 nên các
 * password chỉ khác nhau ở code unit surrogate lẻ gộp cùng hash,
 * giá trị ghi cai-dat/tin-nhan/hang-muc hỏng khác giá trị đã gửi.
 * Nay parseJsonBody trả null (schema cũ 400 wording cũ trước mọi
 * gọi gốc/ghi/băm) khi khóa hay giá trị ở bất kỳ tầng nào chứa
 * surrogate lẻ; cặp surrogate hợp lệ/tiếng Việt/U+FFFD thật giữ
 * nguyên, guard khóa trùng dot-1744 + độ sâu dot-1751 + charset
 * dot-1760 + UTF-8 fatal giữ nguyên. Client thật lấy chuỗi từ ô
 * nhập trình duyệt rồi JSON.stringify nên không chạm. Không đụng
 * health/sso-adopt/drug-usage, Sfzh/HealthCardNo, ManageBrowse
 * wording, yzlx default, Shell/HO71.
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

describe('dot-1772: surrogate lẻ trong JSON bị chặn, không hỏng im lặng thành U+FFFD', () => {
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
    // Helper khóa cơ chế mới + toàn bộ guard cũ không rơi: charset
    // dot-1760, UTF-8 fatal dot-1760, khóa trùng dot-1744, độ sâu
    // dot-1751.
    const ct = read('lib/content-type.ts');
    expect(ct).toContain('if (parts.length !== 2) return false;');
    expect(ct).toContain('charset\\s*=\\s*(?:utf-?8|"utf-?8")');
    const lib = read('lib/json-body.ts');
    expect(lib).toContain('containsLoneSurrogate(parsed) ? null : parsed');
    expect(lib).toContain('code >= 0xd800 && code <= 0xdbff');
    expect(lib).toContain('code >= 0xdc00 && code <= 0xdfff');
    expect(lib).toContain("new TextDecoder('utf-8', { fatal: true })");
    expect(lib).toContain('await req.arrayBuffer()');
    expect(lib).not.toContain('await req.text()');
    expect(lib).toContain('if (hasDuplicateJsonKeys(raw)) return null;');
    expect(lib).toContain('export const MAX_JSON_DEPTH = 100;');
    expect(lib).toContain('if (depth > MAX_JSON_DEPTH) return true;');
    expect(lib.split('scanValue(depth + 1)').length - 1).toBe(2);
  });

  it('hành vi: surrogate lẻ ở giá trị/khóa/mọi tầng đều null', async () => {
    // Trước sửa các ca này qua schema rồi thành U+FFFD khi mã hóa
    // UTF-8 phía sau (md5 password/ghi gốc).
    for (const body of [
      String.raw`{"code":"A\ud800","value":"1"}`,
      String.raw`{"username":"a","password":"x\udc00y"}`,
      String.raw`{"sendvo":{"fknr":"hi \ud83dX"},"zyysgh":"BS1"}`,
      String.raw`{"entity":[{"Code":"A\udfff"}],"bllx":"1","zyh":"2"}`,
      String.raw`{"item":{"Name":"\udc00\ud800"}}`,
      String.raw`{"co\ud800de":"A","value":"1"}`,
      String.raw`{"code":"A\ud800\ud800\udc00","value":"1"}`,
      String.raw`{"code":"\udbff","value":"1"}`,
    ]) {
      await expect(parseJsonBody(enc(body)), body).resolves.toBeNull();
    }
  });

  it('hành vi: cặp hợp lệ/tiếng Việt/U+FFFD thật giữ nguyên, guard cũ giữ nguyên', async () => {
    await expect(
      parseJsonBody(enc(String.raw`{"code":"A\ud83d\ude00","value":"1"}`)),
    ).resolves.toEqual({ code: 'A😀', value: '1' });
    await expect(
      parseJsonBody(enc('{"code":"Cấu hình","value":"giá trị � thật"}')),
    ).resolves.toEqual({ code: 'Cấu hình', value: 'giá trị � thật' });
    // Escape U+FFFD thật và chuỗi literal chứa text escape không bị
    // nhận nhầm là surrogate lẻ.
    await expect(
      parseJsonBody(enc(String.raw`{"code":"A\ufffd","value":"\\ud800"}`)),
    ).resolves.toEqual({ code: 'A�', value: '\\ud800' });
    await expect(
      parseJsonBody(enc('{"username":"a","password":"x"}')),
    ).resolves.toEqual({ username: 'a', password: 'x' });
    // Guard cũ: khóa trùng + lồng quá sâu + UTF-8 hỏng + đọc lỗi.
    await expect(
      parseJsonBody(enc('{"code":"A","code":"B","value":"1"}')),
    ).resolves.toBeNull();
    await expect(
      parseJsonBody(
        enc('['.repeat(MAX_JSON_DEPTH + 1) + '1' + ']'.repeat(MAX_JSON_DEPTH + 1)),
      ),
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
