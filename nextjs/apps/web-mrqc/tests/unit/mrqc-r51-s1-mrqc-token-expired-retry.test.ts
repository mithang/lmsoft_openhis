import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 51 S1 (session/auth/token): cache token MRQC.API chưa tự
 * hủy khi backend báo token đã hết hạn/không hợp lệ — residual
 * của vòng 40 S1 (cache app-token Manage đã hủy + xin lại khi
 * 401) và vòng 19 S2 (token EMR.API đã bỏ cache + retry 1 lần),
 * chưa áp cho đường callQc của MRQC.API.
 *
 * Token GUID cache tối đa ~19 phút (vòng 30) nhưng có thể chết
 * trước hạn phía máy chủ (Redis bị xóa/flush, MRQC.API chuyển
 * Redis khác, token bị thu hồi): MRQC.API Authorize chạy trước
 * action và trả envelope FAIL sub_code TOKEN_IS_EXPIRED (HTTP
 * 200, code 40004) nên action chưa chạy. Trước đây callQc ném
 * lỗi đó thẳng lên và giữ nguyên token hỏng trong cache, mọi
 * gọi QC đọc/ghi tiếp theo hỏng lặp lại tới khi cache tự hết
 * hạn dù Auth/GetToken vẫn cấp token mới dùng được. Nay gặp
 * đúng TOKEN_IS_EXPIRED: hủy đúng token hỏng trong cache (không
 * đá token mới của gọi song song), xin lại 1 lần qua
 * getMrqcToken (đã gộp inflight vòng 30) và thử lại đúng 1 lần;
 * thử lại vẫn hết hạn thì hủy luôn token mới hỏng và ném lỗi
 * tường minh. Lỗi khác giữ nguyên: không thử lại, không hủy
 * cache.
 */
const upstream = vi.hoisted(() => ({
  tokenCalls: 0,
  qcCalls: 0,
  qcTokens: [] as string[],
  // Token bị MRQC.API từ chối TOKEN_IS_EXPIRED (chết phía máy chủ).
  rejectedTokens: new Set<string>(),
  // Bật để mọi token đều hết hạn (ca thử lại vẫn hỏng).
  rejectAllExpired: false,
  // Lỗi phi-token kế tiếp MRQC.API sẽ ném (null = không ném).
  nextQcError: null as { code: number; subCode: string } | null,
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
        body: { Token?: string },
      ): Promise<unknown> {
        if (path === '/api/Auth/GetToken') {
          upstream.tokenCalls += 1;
          return { token: `mrqc-token-r51-${upstream.tokenCalls}` };
        }
        upstream.qcCalls += 1;
        const token = body.Token ?? '';
        upstream.qcTokens.push(token);
        if (upstream.nextQcError) {
          const e = upstream.nextQcError;
          upstream.nextQcError = null;
          throw new ApiError('Lỗi hệ thống, vui lòng thử lại sau', {
            code: e.code,
            status: 200,
            subCode: e.subCode,
          });
        }
        if (upstream.rejectAllExpired || upstream.rejectedTokens.has(token)) {
          throw new ApiError('Token truy cập đã hết hạn hoặc không hợp lệ', {
            code: 40004,
            status: 200,
            subCode: 'TOKEN_IS_EXPIRED',
          });
        }
        return { rows: [], total: 0, page: 1, records: 0 };
      }
    },
  };
});

import { getBlApplyList, getMrqcToken } from '@/lib/mrqc-api';

const ORG = 'org-r51';
const QUERY = { ksrq: '2027-01-01', jsrq: '2027-01-01' };

describe('mrqc-r51-s1 cache token MRQC tự hủy + xin lại 1 lần khi TOKEN_IS_EXPIRED', () => {
  beforeAll(() => {
    vi.stubEnv('MRQC_API_URL', 'http://127.0.0.1:5320');
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r51');
    // Fixture ghép mảnh, không phải credential thật.
    vi.stubEnv('SVC_NEXTJS_PASSWORD', ['mat', 'khau', 'r51'].join('-'));
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('token cache chết phía máy chủ: hủy cache, xin token mới, thử lại đúng 1 lần rồi thành công', async () => {
    // Nạp cache bằng token đầu tiên, rồi giả lập token đó chết
    // phía MRQC.API trước hạn cache (Redis bị xóa/thu hồi).
    const stale = await getMrqcToken();
    expect(upstream.tokenCalls).toBe(1);
    upstream.rejectedTokens.add(stale);

    const list = await getBlApplyList(QUERY, ORG);
    expect(list.rows).toEqual([]);
    // Đúng 1 lần xin lại + đúng 2 lần gọi QC (hỏng + thử lại),
    // lần thử lại mang token mới khác token hỏng.
    expect(upstream.tokenCalls).toBe(2);
    expect(upstream.qcCalls).toBe(2);
    expect(upstream.qcTokens[0]).toBe(stale);
    expect(upstream.qcTokens[1]).not.toBe(stale);

    // Token mới nằm cache: gọi tiếp không xin lại thừa.
    await getBlApplyList(QUERY, ORG);
    expect(upstream.tokenCalls).toBe(2);
    expect(upstream.qcCalls).toBe(3);
    expect(upstream.qcTokens.at(-1)).toBe(upstream.qcTokens.at(-2));
  });

  it('thử lại vẫn TOKEN_IS_EXPIRED: ném lỗi, chỉ xin lại 1 lần, cache không giữ token hỏng', async () => {
    upstream.rejectAllExpired = true;
    const tokenBefore = upstream.tokenCalls;
    const qcBefore = upstream.qcCalls;
    await expect(getBlApplyList(QUERY, ORG)).rejects.toMatchObject({
      subCode: 'TOKEN_IS_EXPIRED',
    });
    // Không vòng lặp: đúng 1 lần xin lại, đúng 2 lần gọi QC.
    expect(upstream.tokenCalls).toBe(tokenBefore + 1);
    expect(upstream.qcCalls).toBe(qcBefore + 2);

    // Cache đã hủy token hỏng: gọi sau khi MRQC.API hồi phục
    // phải xin token mới (không tái dùng token vừa bị từ chối).
    upstream.rejectAllExpired = false;
    const list = await getBlApplyList(QUERY, ORG);
    expect(list.rows).toEqual([]);
    expect(upstream.tokenCalls).toBe(tokenBefore + 2);
    expect(upstream.qcCalls).toBe(qcBefore + 3);
  });

  it('lỗi khác TOKEN_IS_EXPIRED: không thử lại, không xin lại, cache còn nguyên', async () => {
    const tokenBefore = upstream.tokenCalls;
    const qcBefore = upstream.qcCalls;
    upstream.nextQcError = { code: 20000, subCode: 'INTERNAL_SERVER_ERROR' };
    await expect(getBlApplyList(QUERY, ORG)).rejects.toMatchObject({
      subCode: 'INTERNAL_SERVER_ERROR',
    });
    expect(upstream.tokenCalls).toBe(tokenBefore);
    expect(upstream.qcCalls).toBe(qcBefore + 1);

    // Gọi sau thành công bằng đúng token cache cũ, không xin lại.
    const list = await getBlApplyList(QUERY, ORG);
    expect(list.rows).toEqual([]);
    expect(upstream.tokenCalls).toBe(tokenBefore);
    expect(upstream.qcCalls).toBe(qcBefore + 2);
    expect(upstream.qcTokens.at(-1)).toBe(upstream.qcTokens.at(-2));
  });
});
