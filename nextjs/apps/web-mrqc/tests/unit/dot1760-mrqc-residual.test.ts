import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasJsonContentType } from '@/lib/content-type';
import { MAX_JSON_DEPTH, parseJsonBody } from '@/lib/json-body';

/**
 * dot-1760 MRQC residual (stacked dot-1751 tip a741cb4c3, verify
 * dot-1751 PASS tĩnh không fix-forward; base V2.2 544f734ca): mặt
 * encoding còn lại của dot-1715/1744/1751. hasJsonContentType bỏ
 * qua mọi tham số sau ';' nên charset=windows-1258/utf-16, charset
 * trùng, profile=... hay ';' rỗng vẫn qua trong khi body luôn giải
 * mã UTF-8; và req.text() thay byte UTF-8 hỏng trong chuỗi bằng
 * U+FFFD rồi vẫn qua schema strict ghi/đăng nhập giá trị đã hỏng.
 * Nay chỉ application/json + tùy chọn một charset=utf-8 duy nhất
 * (còn lại 415 cũ trước parse/ghi/hủy phiên), và parseJsonBody đọc
 * arrayBuffer giải mã TextDecoder fatal (UTF-8 hỏng -> null -> 400
 * wording cũ). Client thật cả 8 POST gửi 'application/json' trần,
 * JSON.stringify mã hóa UTF-8 nên payload hợp lệ giữ nguyên; guard
 * khóa trùng dot-1744 + độ sâu dot-1751 giữ nguyên. Không đụng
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

const bytesReq = (bytes: Uint8Array) => ({
  arrayBuffer: async () => bytes.slice().buffer as ArrayBuffer,
});
const bodyWithRaw = (before: string, raw: number[], after: string) =>
  bytesReq(
    new Uint8Array([
      ...new TextEncoder().encode(before),
      ...raw,
      ...new TextEncoder().encode(after),
    ]),
  );

describe('dot-1760: charset lạ + UTF-8 hỏng bị chặn, không giải mã sai im lặng', () => {
  it('8 route giữ đúng 1 guard Content-Type trước parse/hủy phiên, loại trừ không bị kéo vào', () => {
    for (const p of JSON_POST_ROUTES) {
      const route = read(p);
      expect(route.split('if (!hasJsonContentType(req))').length - 1, p).toBe(1);
      expect(route.indexOf('if (!hasJsonContentType(req))'), p).toBeLessThan(
        route.indexOf('await parseJsonBody(req)'),
      );
    }
    const logout = read('app/api/auth/logout/route.ts');
    expect(logout.split('if (!hasJsonContentType(req))').length - 1).toBe(1);
    expect(logout.indexOf('if (!hasJsonContentType(req))')).toBeLessThan(
      logout.indexOf('destroySession(req.cookies'),
    );
    for (const p of [
      'app/api/health/route.ts',
      'app/api/auth/sso-adopt/route.ts',
      'app/api/drug-usage/route.ts',
    ]) {
      expect(read(p), p).not.toContain('hasJsonContentType');
      expect(read(p), p).not.toContain('parseJsonBody');
    }
    // Helper khóa cơ chế mới + guard cũ không rơi.
    const ct = read('lib/content-type.ts');
    expect(ct).toContain('if (parts.length !== 2) return false;');
    expect(ct).toContain('charset\\s*=\\s*(?:utf-?8|"utf-?8")');
    const lib = read('lib/json-body.ts');
    expect(lib).toContain("new TextDecoder('utf-8', { fatal: true })");
    expect(lib).toContain('await req.arrayBuffer()');
    expect(lib).not.toContain('await req.text()');
    expect(lib).toContain('export const MAX_JSON_DEPTH = 100;');
    expect(lib).toContain('if (depth > MAX_JSON_DEPTH) return true;');
    // Client thật cả 8 POST gửi application/json trần.
    for (const p of [
      'components/LoginForm.tsx',
      'components/LogoutButton.tsx',
      'components/SysConfigClient.tsx',
      'components/ChamDiemClient.tsx',
      'components/DonXinClient.tsx',
      'components/HangMucClient.tsx',
      'components/TinNhanClient.tsx',
      'components/SsoAdminGrids.tsx',
    ]) {
      expect(read(p), p).toContain("headers: { 'Content-Type': 'application/json' }");
    }
  });

  it('hành vi Content-Type: json/charset utf-8 qua, charset lạ/trùng/tham số lạ chặn', () => {
    const req = (ct?: string) => ({
      headers: new Headers(ct === undefined ? {} : { 'content-type': ct }),
    });
    for (const ok of [
      'application/json',
      'Application/JSON',
      'application/json; charset=utf-8',
      'application/json;charset=UTF-8',
      'application/json; charset=utf8',
      'application/json; charset="utf-8"',
      'application/json ; charset = utf-8 ',
    ]) {
      expect(hasJsonContentType(req(ok)), ok).toBe(true);
    }
    for (const bad of [
      'application/json; charset=windows-1258',
      'application/json; charset=utf-16',
      'application/json; charset=iso-8859-1',
      'application/json; charset=utf-8; charset=windows-1258',
      'application/json; charset=utf-8; charset=utf-8',
      'application/json; profile=https://example.invalid/schema',
      'application/json; boundary=x',
      'application/json;',
      'application/json; charset=',
      'application/json; charset',
      'application/json; charset="utf-8',
      'application/json; charset=utf-8"',
      'text/plain;charset=UTF-8',
      'application/jsonx; charset=utf-8',
    ]) {
      expect(hasJsonContentType(req(bad)), bad).toBe(false);
    }
    expect(hasJsonContentType(req())).toBe(false);
  });

  it('hành vi body: UTF-8 hỏng null, UTF-8 hợp lệ/BOM/U+FFFD thật giữ nguyên', async () => {
    // Trước sửa các ca này thành U+FFFD rồi qua schema (vd code A�).
    await expect(
      parseJsonBody(bodyWithRaw('{"code":"A', [0xff], '","value":"1"}')),
    ).resolves.toBeNull();
    await expect(
      parseJsonBody(bodyWithRaw('{"username":"a","password":"', [0xc0, 0xaf], '"}')),
    ).resolves.toBeNull();
    await expect(
      parseJsonBody(bodyWithRaw('{"sendvo":{"fknr":"', [0xed, 0xa0, 0x80], '"},"zyysgh":"BS1"}')),
    ).resolves.toBeNull();
    await expect(
      parseJsonBody(bodyWithRaw('{"code":"', [0xe2, 0x82], '","value":"1"}')),
    ).resolves.toBeNull();
    await expect(
      parseJsonBody(bodyWithRaw('{"', [0xff], '":1}')),
    ).resolves.toBeNull();
    // Hợp lệ giữ nguyên từng giá trị: tiếng Việt, U+FFFD mã hóa đúng,
    // BOM đầu body như req.text() cũ, payload thật.
    const enc = (s: string) => bytesReq(new TextEncoder().encode(s));
    await expect(
      parseJsonBody(enc('{"code":"Cấu hình","value":"giá trị � thật"}')),
    ).resolves.toEqual({ code: 'Cấu hình', value: 'giá trị � thật' });
    await expect(
      parseJsonBody(bodyWithRaw('', [0xef, 0xbb, 0xbf], '{"username":"a","password":"x"}')),
    ).resolves.toEqual({ username: 'a', password: 'x' });
    await expect(
      parseJsonBody(enc('{"entity":[{"Code":"A","qxs":1}],"bllx":"1","zyh":"2"}')),
    ).resolves.toEqual({ entity: [{ Code: 'A', qxs: 1 }], bllx: '1', zyh: '2' });
    // Guard cũ giữ nguyên: khóa trùng + lồng quá sâu + đọc lỗi null.
    await expect(parseJsonBody(enc('{"code":"A","code":"B","value":"1"}'))).resolves.toBeNull();
    await expect(
      parseJsonBody(enc('['.repeat(MAX_JSON_DEPTH + 1) + '1' + ']'.repeat(MAX_JSON_DEPTH + 1))),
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
