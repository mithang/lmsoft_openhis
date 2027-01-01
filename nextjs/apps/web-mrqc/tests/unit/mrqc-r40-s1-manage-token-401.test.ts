import { beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 40 S1 (session/auth/BFF) — residual vòng 39 S1: cache
 * app-token WebAPI.Manage (manage-api) chưa tự hủy khi 401.
 *
 * App-token bị thu hồi/đá phía Manage (hoặc lệch giờ AuthCenter)
 * trước hạn `exp` trong cache thì mọi gọi central API hỏng 401
 * liên tục tới khi cache tự hết hạn (tối đa 1 giờ theo trần vòng
 * 30), dù AuthCenter vẫn cấp token mới dùng được. Nay callManage
 * gặp đúng 401: hủy token cache đang hỏng (chỉ khi cache còn
 * đúng token đó — không đá token mới của gọi song song), xin lại
 * đúng 1 lần qua getAppToken (đã gộp inflight vòng 30) và thử
 * lại đúng 1 lần. Lần thử lại vẫn 401 thì ném lỗi tường minh và
 * hủy luôn token mới hỏng — không vòng lặp xin/thử, cache không
 * giữ token đã biết hỏng. Lỗi khác 401 giữ nguyên hành vi cũ:
 * không thử lại, không hủy cache.
 */
const upstream = vi.hoisted(() => ({
  appCalls: 0,
  manageCalls: 0,
  authHeaders: [] as string[],
  // Token bị Manage từ chối 401 (thu hồi phía máy chủ).
  rejectedTokens: new Set<string>(),
  // Bật để mọi token đều 401 (ca thử lại vẫn hỏng).
  rejectAll401: false,
  // Lỗi phi-401 kế tiếp Manage sẽ ném (null = không ném).
  nextManageError: null as { status: number; code: string } | null,
}));

vi.mock('@his-next/api-client', () => {
  class ApiError extends Error {
    readonly code: number | string;
    readonly status?: number;
    constructor(message: string, opts: { code: number | string; status?: number }) {
      super(message);
      this.name = 'ApiError';
      this.code = opts.code;
      this.status = opts.status;
    }
  }
  return {
    ApiError,
    ApiClient: class {
      async post(
        path: string,
        _body: unknown,
        _schema: unknown,
        opts?: { headers?: Record<string, string> },
      ): Promise<unknown> {
        if (path === '/api/Auth/GetAppToken') {
          upstream.appCalls += 1;
          const exp = Math.floor(Date.now() / 1000) + 3600;
          const payload = Buffer.from(
            JSON.stringify({ exp, seq: upstream.appCalls }),
          ).toString('base64url');
          return { Token: `header.${payload}.sig${upstream.appCalls}` };
        }
        upstream.manageCalls += 1;
        const auth = opts?.headers?.Authorization ?? '';
        upstream.authHeaders.push(auth);
        if (upstream.nextManageError) {
          const e = upstream.nextManageError;
          upstream.nextManageError = null;
          throw new ApiError(`HTTP ${e.status}`, e);
        }
        const token = auth.replace(/^Bearer /, '');
        if (upstream.rejectAll401 || upstream.rejectedTokens.has(token)) {
          throw new ApiError('Xác thực token thất bại', { code: 'HTTP_401', status: 401 });
        }
        return [];
      }
    },
  };
});

import { getAppToken, getHisDoctors } from '@/lib/manage-api';

const ORG = 'org-r40';

describe('mrqc-r40-s1 cache app-token Manage tự hủy + xin lại 1 lần khi 401', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('MANAGE_API_URL', 'http://127.0.0.1:8016');
  });

  it('401 với token cache: hủy cache, xin token mới, thử lại đúng 1 lần rồi thành công', async () => {
    // Nạp cache bằng token đầu tiên, rồi giả lập token đó bị
    // thu hồi phía Manage trước hạn exp trong cache.
    const stale = await getAppToken();
    expect(upstream.appCalls).toBe(1);
    upstream.rejectedTokens.add(stale);

    const rows = await getHisDoctors(ORG);
    expect(rows).toEqual([]);
    // Đúng 1 lần xin lại + đúng 2 lần gọi Manage (hỏng + thử lại),
    // lần thử lại mang token mới khác token hỏng.
    expect(upstream.appCalls).toBe(2);
    expect(upstream.manageCalls).toBe(2);
    expect(upstream.authHeaders[0]).toBe(`Bearer ${stale}`);
    expect(upstream.authHeaders[1]).not.toBe(`Bearer ${stale}`);

    // Token mới nằm cache: gọi tiếp không xin lại thừa.
    await getHisDoctors(ORG);
    expect(upstream.appCalls).toBe(2);
    expect(upstream.manageCalls).toBe(3);
  });

  it('thử lại vẫn 401: ném lỗi, chỉ xin lại 1 lần, cache không giữ token hỏng', async () => {
    upstream.rejectAll401 = true;
    const appBefore = upstream.appCalls;
    const manageBefore = upstream.manageCalls;
    await expect(getHisDoctors(ORG)).rejects.toMatchObject({ status: 401 });
    // Không vòng lặp: đúng 1 lần xin lại, đúng 2 lần gọi Manage.
    expect(upstream.appCalls).toBe(appBefore + 1);
    expect(upstream.manageCalls).toBe(manageBefore + 2);

    // Cache đã hủy token hỏng: gọi sau khi Manage hồi phục phải
    // xin token mới (không tái dùng token vừa bị 401).
    upstream.rejectAll401 = false;
    const rows = await getHisDoctors(ORG);
    expect(rows).toEqual([]);
    expect(upstream.appCalls).toBe(appBefore + 2);
    expect(upstream.manageCalls).toBe(manageBefore + 3);
  });

  it('lỗi khác 401: không thử lại, không xin lại, cache còn nguyên', async () => {
    const appBefore = upstream.appCalls;
    const manageBefore = upstream.manageCalls;
    upstream.nextManageError = { status: 500, code: 'HTTP_500' };
    await expect(getHisDoctors(ORG)).rejects.toMatchObject({ status: 500 });
    expect(upstream.appCalls).toBe(appBefore);
    expect(upstream.manageCalls).toBe(manageBefore + 1);

    // Gọi sau thành công bằng đúng token cache cũ, không xin lại.
    const rows = await getHisDoctors(ORG);
    expect(rows).toEqual([]);
    expect(upstream.appCalls).toBe(appBefore);
    expect(upstream.manageCalls).toBe(manageBefore + 2);
    expect(upstream.authHeaders.at(-1)).toBe(upstream.authHeaders.at(-2));
  });
});
