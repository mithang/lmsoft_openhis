import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 19 S2 — rà lại toàn văn hồ sơ (vòng 18 S5) + itemDetails
 * (vòng 18 S4) trước khi web-checker bật tạm EMR.API 5335 live.
 *
 * Defect còn lại đối chiếu mẫu web-emr (dot-145, đang chạy thật):
 * - Cache token EMR của web-mrqc là biến module, không có in-flight
 *   dedupe và KHÔNG tự phục hồi khi backend báo token không hợp lệ/
 *   hết hạn (EMR.API bật lại, Redis bị xóa, token hết hạn phía server
 *   trước mốc cache 100 phút): mọi lần bấm Thử lại đều dùng lại token
 *   chết nên toàn văn 502 tới khi cache hết hạn hoặc BFF khởi động
 *   lại. web-emr chốt: store trên globalThis + 1 GetToken in-flight
 *   + lỗi token-invalid thì bỏ cache, xin token mới, retry đúng
 *   1 lần (đọc thuần nên an toàn).
 * - GetToken thiếu AppId như web-emr (identity AppId nhất quán).
 * - Route toàn văn fallback lặng sang tổ chức demo khi phiên thiếu
 *   topOrganizeId — mẫu clients-data vòng 18 là lỗi rõ, không đọc
 *   hồ sơ của tổ chức khác.
 * - sanitizeRecordHtml chỉ gỡ href/src javascript: dạng có dấu
 *   nháy; dạng không nháy và chèn tab/newline trong scheme (trình
 *   duyệt vẫn hiểu là javascript:) còn lọt vào dangerouslySetInnerHTML.
 */

const hoisted = vi.hoisted(() => ({
  calls: [] as { path: string; body: Record<string, unknown> }[],
  handler: null as
    | ((path: string, body: Record<string, unknown>) => Promise<unknown>)
    | null,
}));

vi.mock('@his-next/api-client', () => ({
  // Vòng 58 S1: emr-record-content import thêm ApiError để
  // chốt token chết theo sub_code — mock phải có export này.
  ApiError: class extends Error {
    readonly code: number | string;
    readonly subCode?: string;
    constructor(
      message: string,
      opts: { code: number | string; subCode?: string },
    ) {
      super(message);
      this.name = 'ApiError';
      this.code = opts.code;
      this.subCode = opts.subCode;
    }
  },
  ApiClient: class {
    async post(
      path: string,
      body: Record<string, unknown>,
      schema: { parse: (v: unknown) => unknown },
    ) {
      hoisted.calls.push({ path, body });
      if (!hoisted.handler) throw new Error('chưa dựng handler giả');
      return schema.parse(await hoisted.handler(path, body));
    }
  },
}));

process.env.SVC_NEXTJS_ACCOUNT = 'svc-test';
process.env.SVC_NEXTJS_PASSWORD = 'mat-khau-test';

const SRC = join(process.cwd(), 'src');
const read = (p: string) => readFileSync(join(SRC, p), 'utf8');

async function freshModule() {
  vi.resetModules();
  // Store token nằm trên globalThis (mẫu web-emr) nên resetModules
  // chưa đủ — xóa store của vòng trước để mỗi test bắt đầu sạch.
  const g = globalThis as Record<symbol, unknown>;
  delete g[Symbol.for('his-next.mrqc-emr-record-token-store')];
  return import('@/lib/emr-record-content');
}

const QUERY = { blid: 'bl-1', bllx: '101', zyh: '01000' };
const IDENTITY = { userCode: '000000', rygh: '000000' };

beforeEach(() => {
  hoisted.calls.length = 0;
  hoisted.handler = null;
});

describe('r19-s2: token toàn văn tự phục hồi khi EMR.API bật lại', () => {
  it('backend báo token không hợp lệ -> bỏ cache, xin token mới, retry đúng 1 lần', async () => {
    const mod = await freshModule();
    let tokenSeq = 0;
    hoisted.handler = async (path, body) => {
      if (path === '/api/Auth/GetToken') {
        tokenSeq += 1;
        return { token: `tok-${tokenSeq}` };
      }
      if (body.Token === 'tok-1') {
        throw new Error('Token không hợp lệ hoặc đã hết hạn');
      }
      return { html: '<p>Toàn văn hồ sơ</p>', meta: { blid: 'bl-1', zyh: '01000' } };
    };
    const data = await mod.getRecordContent(QUERY, IDENTITY, 'org-1');
    expect(data.html).toContain('Toàn văn hồ sơ');
    const getTokenCalls = hoisted.calls.filter((c) => c.path === '/api/Auth/GetToken');
    const contentCalls = hoisted.calls.filter((c) => c.path === '/api/Emr/GetRecordContent');
    expect(getTokenCalls).toHaveLength(2);
    expect(contentCalls).toHaveLength(2);
    expect(contentCalls[1].body.Token).toBe('tok-2');
    // GetToken mang AppId như web-emr, TokenType EMR giữ nguyên.
    expect(getTokenCalls[0].body).toMatchObject({ AppId: 'His.NextJS', TokenType: 'EMR' });
  });

  it('lỗi nghiệp vụ khác không retry, không xin token thừa', async () => {
    const mod = await freshModule();
    hoisted.handler = async (path) => {
      if (path === '/api/Auth/GetToken') return { token: 'tok-1' };
      throw new Error('Không tìm thấy bệnh án.');
    };
    await expect(mod.getRecordContent(QUERY, IDENTITY, 'org-1')).rejects.toThrow(
      'Không tìm thấy bệnh án.',
    );
    expect(hoisted.calls.filter((c) => c.path === '/api/Auth/GetToken')).toHaveLength(1);
    expect(hoisted.calls.filter((c) => c.path === '/api/Emr/GetRecordContent')).toHaveLength(1);
  });

  it('hai lần đọc đồng thời lúc chưa có cache chỉ xin token 1 lần', async () => {
    const mod = await freshModule();
    hoisted.handler = async (path) => {
      if (path === '/api/Auth/GetToken') {
        await new Promise((r) => setTimeout(r, 20));
        return { token: 'tok-1' };
      }
      return { html: '<p>x</p>', meta: {} };
    };
    const [a, b] = await Promise.all([
      mod.getRecordContent(QUERY, IDENTITY, 'org-1'),
      mod.getRecordContent(QUERY, IDENTITY, 'org-1'),
    ]);
    expect(a.html).toBe('<p>x</p>');
    expect(b.html).toBe('<p>x</p>');
    expect(hoisted.calls.filter((c) => c.path === '/api/Auth/GetToken')).toHaveLength(1);
  });

  it('phân loại lỗi token-invalid chỉ nhận message thật của backend', async () => {
    const mod = await freshModule();
    expect(mod.isEmrRecordTokenInvalidError(new Error('Token không hợp lệ hoặc đã hết hạn'))).toBe(true);
    expect(mod.isEmrRecordTokenInvalidError(new Error('Không tìm thấy bệnh án.'))).toBe(false);
    expect(mod.isEmrRecordTokenInvalidError({ message: 'Token hết hạn' })).toBe(false);
    expect(mod.isEmrRecordTokenInvalidError(null)).toBe(false);
  });
});

describe('r19-s2: sanitize toàn văn chặn javascript: mọi dạng', () => {
  it('gỡ href/src javascript: không nháy và chèn tab/newline', async () => {
    const mod = await freshModule();
    const dirty =
      '<a href=javascript:alert(1)>một</a>' +
      '<a href=" java\tscript:alert(2)">hai</a>' +
      "<img src='java\nscript:alert(3)'>" +
      '<p>Hồ sơ bệnh án</p>';
    const clean = mod.sanitizeRecordHtml(dirty);
    expect(clean).toContain('Hồ sơ bệnh án');
    expect(clean.toLowerCase().replace(/[\t\n\r ]/g, '')).not.toContain('javascript:');
  });
});

describe('r19-s2: route toàn văn không fallback tổ chức demo', () => {
  it('thiếu tổ chức trong phiên là lỗi rõ, không đọc hồ sơ tổ chức khác', () => {
    const route = read('app/api/qc/toan-van-ho-so/route.ts');
    expect(route).not.toContain('DEMO_ORGANIZE_ID');
    expect(route).toContain('Phiên đăng nhập thiếu mã tổ chức');
  });
});
