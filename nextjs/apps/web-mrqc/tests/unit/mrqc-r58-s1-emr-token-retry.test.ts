import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 58 S1 (session/token, residual vòng 19 S2 + 40/51/53):
 * cache token EMR đọc toàn văn là đường token duy nhất còn
 * phân loại lỗi token chết bằng regex trên message và không
 * hủy token mới khi lần thử lại cũng bị từ chối.
 * - Envelope EMR.API báo token chết bằng sub_code máy đọc
 *   TOKEN_IS_EXPIRED (ApiControllerBase) kèm message tiếng
 *   Việt; message đổi wording/không còn chữ token thì regex
 *   cũ trượt, token chết nằm cache tới 100 phút và mọi lần
 *   đọc toàn văn hỏng lặp lại. Các wrapper token Manage
 *   (vòng 40), MRQC.API (vòng 51) và JWT BaseAPI (vòng 53)
 *   đều chốt theo mã máy (401/sub_code/code), không theo
 *   message. Nay isEmrRecordTokenInvalidError nhận
 *   ApiError subCode TOKEN_IS_EXPIRED bất kể message, vẫn
 *   giữ regex message cũ cho backend chỉ trả message.
 * - Thử lại bằng token mới mà vẫn bị từ chối token chết thì
 *   hủy luôn token mới khỏi cache như ba wrapper trên;
 *   trước đây token mới hỏng còn nằm cache nên lần đọc sau
 *   lại gửi token chết đó trước, tốn một vòng từ chối nữa
 *   mới xin token khác.
 * Mock toàn bộ EMR.API, credential/token giả ghép mảnh.
 */
const state = vi.hoisted(() => ({
  calls: [] as Array<{ path: string; body: Record<string, unknown> }>,
  handler: null as
    | ((path: string, body: Record<string, unknown>) => Promise<unknown>)
    | null,
}));

vi.mock('@his-next/api-client', () => {
  class ApiError extends Error {
    readonly code: number | string;
    readonly status?: number;
    readonly subCode?: string;
    constructor(
      message: string,
      opts: { code: number | string; status?: number; subCode?: string },
    ) {
      super(message);
      this.name = 'ApiError';
      this.code = opts.code;
      this.status = opts.status;
      this.subCode = opts.subCode;
    }
  }
  return {
    ApiError,
    ApiClient: class {
      async post(
        path: string,
        body: Record<string, unknown>,
        schema: { parse: (v: unknown) => unknown },
      ): Promise<unknown> {
        state.calls.push({ path, body });
        if (!state.handler) throw new Error('chưa dựng handler giả');
        return schema.parse(await state.handler(path, body));
      }
    },
  };
});

import { ApiError } from '@his-next/api-client';

const QUERY = { blid: 'bl-r58', bllx: '101', zyh: '01000' };
const IDENTITY = { userCode: '000000', rygh: '000000' };
const ORG = 'org-r58';
const TOK = (n: number) => ['tok', 'r58', String(n)].join('-');

async function freshModule() {
  vi.resetModules();
  const g = globalThis as Record<symbol, unknown>;
  delete g[Symbol.for('his-next.mrqc-emr-record-token-store')];
  return import('@/lib/emr-record-content');
}

function callsTo(path: string) {
  return state.calls.filter((c) => c.path === path);
}

beforeAll(() => {
  vi.stubEnv('EMR_API_URL', 'http://127.0.0.1:5335');
  vi.stubEnv('SVC_NEXTJS_ACCOUNT', ['svc', 'r58'].join('-'));
  vi.stubEnv('SVC_NEXTJS_PASSWORD', ['svc', 'r58', 'pass'].join('-'));
});
afterAll(() => {
  vi.unstubAllEnvs();
});
beforeEach(() => {
  state.calls.length = 0;
  state.handler = null;
});

describe('mrqc r58 s1 — token EMR chết chốt theo sub_code và hủy token mới hỏng', () => {
  it('sub_code TOKEN_IS_EXPIRED với message không chứa chữ token -> xin token mới, thử lại 1 lần', async () => {
    const mod = await freshModule();
    let tokenSeq = 0;
    state.handler = async (path, body) => {
      if (path === '/api/Auth/GetToken') {
        tokenSeq += 1;
        return { token: TOK(tokenSeq) };
      }
      if (body.Token === TOK(1)) {
        throw new ApiError('Phiên truy cập đã kết thúc, vui lòng thử lại', {
          code: 40001,
          subCode: 'TOKEN_IS_EXPIRED',
        });
      }
      return { html: '<p>Toàn văn hồ sơ</p>', meta: { blid: QUERY.blid } };
    };
    const data = await mod.getRecordContent(QUERY, IDENTITY, ORG);
    expect(data.html).toContain('Toàn văn hồ sơ');
    expect(callsTo('/api/Auth/GetToken')).toHaveLength(2);
    const content = callsTo('/api/Emr/GetRecordContent');
    expect(content).toHaveLength(2);
    expect(content[1].body.Token).toBe(TOK(2));
  });

  it('phân loại: sub_code TOKEN_IS_EXPIRED là token chết, sub_code khác/message nghiệp vụ thì không', async () => {
    const mod = await freshModule();
    expect(
      mod.isEmrRecordTokenInvalidError(
        new ApiError('Phiên truy cập đã kết thúc', {
          code: 40001,
          subCode: 'TOKEN_IS_EXPIRED',
        }),
      ),
    ).toBe(true);
    expect(
      mod.isEmrRecordTokenInvalidError(
        new ApiError('Hệ thống bệnh án điện tử đang bận', {
          code: 20000,
          subCode: 'INTERNAL_SERVER_ERROR',
        }),
      ),
    ).toBe(false);
    // Backend cũ chỉ trả message token như vòng 19 S2 vẫn nhận.
    expect(
      mod.isEmrRecordTokenInvalidError(
        new Error('Token không hợp lệ hoặc đã hết hạn'),
      ),
    ).toBe(true);
    expect(mod.isEmrRecordTokenInvalidError(new Error('Không tìm thấy bệnh án.'))).toBe(
      false,
    );
  });

  it('thử lại vẫn token chết -> hủy token mới khỏi cache, lần đọc sau xin thẳng token khác', async () => {
    const mod = await freshModule();
    let tokenSeq = 0;
    state.handler = async (path, body) => {
      if (path === '/api/Auth/GetToken') {
        tokenSeq += 1;
        return { token: TOK(tokenSeq) };
      }
      if (body.Token === TOK(1) || body.Token === TOK(2)) {
        throw new ApiError('Token không hợp lệ hoặc đã hết hạn', {
          code: 40001,
          subCode: 'TOKEN_IS_EXPIRED',
        });
      }
      return { html: '<p>Toàn văn hồ sơ</p>', meta: { blid: QUERY.blid } };
    };
    await expect(mod.getRecordContent(QUERY, IDENTITY, ORG)).rejects.toThrow(
      'Token không hợp lệ',
    );
    expect(callsTo('/api/Auth/GetToken')).toHaveLength(2);
    expect(callsTo('/api/Emr/GetRecordContent')).toHaveLength(2);

    const data = await mod.getRecordContent(QUERY, IDENTITY, ORG);
    expect(data.html).toContain('Toàn văn hồ sơ');
    // Token mới hỏng đã bị hủy: lần đọc sau xin token thứ ba
    // ngay, không gửi lại token thứ hai đã bị từ chối.
    expect(callsTo('/api/Auth/GetToken')).toHaveLength(3);
    const content = callsTo('/api/Emr/GetRecordContent');
    expect(content).toHaveLength(3);
    expect(content[2].body.Token).toBe(TOK(3));
  });

  it('lỗi khác token chết: không thử lại, không xin lại, cache token còn nguyên', async () => {
    const mod = await freshModule();
    let tokenSeq = 0;
    let failFirst = true;
    state.handler = async (path) => {
      if (path === '/api/Auth/GetToken') {
        tokenSeq += 1;
        return { token: TOK(tokenSeq) };
      }
      if (failFirst) {
        failFirst = false;
        throw new ApiError('Không tìm thấy tệp bệnh án.', {
          code: 40004,
          subCode: 'RECORD_NOT_FOUND',
        });
      }
      return { html: '<p>Toàn văn hồ sơ</p>', meta: { blid: QUERY.blid } };
    };
    await expect(mod.getRecordContent(QUERY, IDENTITY, ORG)).rejects.toThrow(
      'Không tìm thấy tệp bệnh án.',
    );
    const data = await mod.getRecordContent(QUERY, IDENTITY, ORG);
    expect(data.html).toContain('Toàn văn hồ sơ');
    expect(callsTo('/api/Auth/GetToken')).toHaveLength(1);
    const content = callsTo('/api/Emr/GetRecordContent');
    expect(content).toHaveLength(2);
    expect(content[1].body.Token).toBe(TOK(1));
  });
});
