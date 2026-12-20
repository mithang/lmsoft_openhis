import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hasDuplicateJsonKeys, parseJsonBody } from '@/lib/json-body';

/**
 * dot-1744 MRQC residual (stacked dot-1738; verify dot-1729 PASS
 * tĩnh không fix-forward, chưa có dot-1738-verify-report lúc mở
 * vòng): 7 route POST body JSON parse bằng req.json() nên khóa
 * trùng trong cùng object bị lấy giá trị cuối, bỏ giá trị đầu im
 * lặng (kể cả khóa escape) — song song khóa query trùng dot-1681:
 * login username trùng đăng nhập tài khoản thứ hai, cai-dat ghi
 * mã thứ hai, phe-duyet duyệt danh sách thứ hai, hang-muc item.Id
 * trùng update hạng mục thứ hai, tin-nhan zyysgh trùng gửi bác sĩ
 * thứ hai. Nay parseJsonBody (lib/json-body) trả null khi có khóa
 * trùng ở bất kỳ tầng object nào để schema strict cũ trả 400
 * wording cũ trước mọi gọi gốc/ghi; client thật JSON.stringify từ
 * object không bao giờ trùng khóa nên payload hợp lệ giữ nguyên.
 * Không đụng health/sso-adopt/drug-usage/logout/DELETE (không body
 * JSON), Sfzh/HealthCardNo, ManageBrowse wording, yzlx default,
 * Shell/HO71.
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

describe('dot-1744: khóa JSON trùng trong body POST bị chặn 400', () => {
  it('cả 7 route dùng parseJsonBody sau Content-Type guard, không còn req.json()', () => {
    for (const p of JSON_POST_ROUTES) {
      const route = read(p);
      expect(route, p).toContain("import { parseJsonBody } from '@/lib/json-body';");
      expect(route.split('await parseJsonBody(req)').length - 1, p).toBe(1);
      expect(route, p).not.toContain('req.json()');
      expect(route.indexOf('if (!hasJsonContentType(req))'), p).toBeLessThan(
        route.indexOf('await parseJsonBody(req)'),
      );
    }
    // Route không body JSON không bị kéo vào.
    for (const p of [
      'app/api/health/route.ts',
      'app/api/auth/logout/route.ts',
      'app/api/auth/sso-adopt/route.ts',
      'app/api/drug-usage/route.ts',
    ]) {
      expect(read(p), p).not.toContain('parseJsonBody');
    }
  });

  it('client thật cả 7 route JSON.stringify từ object nên không trùng khóa', () => {
    for (const [p, literal] of [
      ['components/LoginForm.tsx', 'body: JSON.stringify({ username, password }),'],
      ['components/SysConfigClient.tsx', 'body: JSON.stringify({ code, value }),'],
      ['components/ChamDiemClient.tsx', 'body: JSON.stringify({ entity, bllx: saveBllx, blmc, zyh: saveZyh }),'],
      ['components/DonXinClient.tsx', 'body: JSON.stringify({ shbhlist }),'],
      ['components/HangMucClient.tsx', 'body: JSON.stringify({ item }),'],
      ['components/TinNhanClient.tsx', 'body: JSON.stringify({ sendvo: form, zyysgh }),'],
      ['components/SsoAdminGrids.tsx', 'body: JSON.stringify({ action, keyword: applied, page, rows: PAGE_ROWS }),'],
    ] as const) {
      expect(read(p), p).toContain(literal);
    }
  });

  it('hành vi thật: trùng khóa (kể cả escape/lồng/mảng) null, hợp lệ giữ nguyên', async () => {
    // dot-1760: parseJsonBody đọc arrayBuffer + giải mã UTF-8 fatal.
    const req = (body: string) => ({
      arrayBuffer: async () => new TextEncoder().encode(body).buffer as ArrayBuffer,
    });
    // Trùng cấp ngoài + escape + lồng + trong mảng entity.
    await expect(parseJsonBody(req('{"username":"a","username":"b","password":"x"}'))).resolves.toBeNull();
    await expect(parseJsonBody(req('{"code":"A","\\u0063ode":"B","value":"1"}'))).resolves.toBeNull();
    await expect(parseJsonBody(req('{"item":{"Id":9,"Id":100}}'))).resolves.toBeNull();
    await expect(
      parseJsonBody(req('{"entity":[{"Code":"A","qxs":1,"qxs":2}],"bllx":"1","zyh":"2"}')),
    ).resolves.toBeNull();
    await expect(parseJsonBody(req('{"sendvo":{"zyys":"a","zyys":"b"},"zyysgh":"BS1"}'))).resolves.toBeNull();
    // Hợp lệ: cùng tên khóa ở object khác nhau, chuỗi chứa ngoặc/
    // quote/khóa giả, số mũ, true/null, khoảng trắng quanh body.
    await expect(parseJsonBody(req('{"a":{"code":1},"b":{"code":2}}'))).resolves.toEqual({
      a: { code: 1 },
      b: { code: 2 },
    });
    await expect(
      parseJsonBody(req(' {"value":"{\\"code\\":1,\\"code\\":2} } ]","code":"A"} ')),
    ).resolves.toEqual({ value: '{"code":1,"code":2} } ]', code: 'A' });
    await expect(parseJsonBody(req('{"n":1e2,"t":true,"f":false,"z":null,"arr":[1,{"x":1}]}'))).resolves.toEqual({
      n: 100,
      t: true,
      f: false,
      z: null,
      arr: [1, { x: 1 }],
    });
    // Hỏng/rỗng/đọc lỗi như req.json() cũ: null để schema trả 400.
    await expect(parseJsonBody(req(''))).resolves.toBeNull();
    await expect(parseJsonBody(req('{"code":'))).resolves.toBeNull();
    await expect(parseJsonBody(req('{"code":"A",}'))).resolves.toBeNull();
    await expect(
      parseJsonBody({
        arrayBuffer: async () => {
          throw new Error('body hỏng');
        },
      }),
    ).resolves.toBeNull();
    expect(hasDuplicateJsonKeys('{"a":1,"a":2}')).toBe(true);
    expect(hasDuplicateJsonKeys('{"a":1}')).toBe(false);
  });
});
