import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 43 S1 (session/token, residual vòng 42): vòng 42 đã
 * khóa cache JWT user/dịch vụ theo host AuthCenter, nhưng
 * singleton trong manage-api.ts/mrqc-api.ts thì chưa —
 * ApiClient `??=` giữ baseUrl lần đầu nên đổi
 * AUTHCENTER_URL/MANAGE_API_URL/MRQC_API_URL trong lúc tiến
 * trình còn chạy vẫn gửi token/dữ liệu sang host cũ, cache
 * app-token Manage không khóa host cấp token nên đổi
 * AuthCenter vẫn trả JWT host cũ, cache token MRQC.API khóa
 * theo tài khoản/mật khẩu (vòng 37) nhưng chưa gồm host nên
 * đổi MRQC_API_URL vẫn trả GUID token của host cũ; gỡ env
 * cũng không fail-closed vì cache-hit/client cũ không đọc
 * env. Nay khóa cache/inflight token theo host + tài khoản
 * cấp token (mẫu vòng 37–38, 42), ApiClient khóa theo host
 * hiện tại, thiếu cấu hình thì ném lỗi trước khi chạm
 * cache/upstream. Token/mật khẩu giả ghép mảnh, upstream
 * giả qua mock ApiClient.
 */
const upstream = vi.hoisted(() => ({
  calls: [] as Array<{
    baseUrl: string;
    path: string;
    authorization: string;
    tokenInBody: string;
  }>,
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
      constructor(private readonly opts: { baseUrl: string }) {}

      async post(
        path: string,
        body: { Token?: string },
        _schema: unknown,
        opts?: { headers?: Record<string, string> },
      ): Promise<unknown> {
        upstream.calls.push({
          baseUrl: this.opts.baseUrl,
          path,
          authorization: opts?.headers?.Authorization ?? '',
          tokenInBody: body?.Token ?? '',
        });
        const seq = upstream.calls.length;
        if (path === '/api/Auth/GetAppToken') {
          const payload = Buffer.from(
            JSON.stringify({
              exp: Math.floor(Date.now() / 1000) + 3600,
              host: this.opts.baseUrl,
              seq,
            }),
          ).toString('base64url');
          // Token giả ghép mảnh — không phải credential thật.
          const token = [['hea', 'der'].join(''), payload, ['si', 'g'].join('')].join('.');
          return { Token: token };
        }
        if (path === '/api/Auth/GetToken') {
          // GUID giả ghép mảnh, mang dấu host cấp token để đối chiếu.
          return {
            token: ['mrqc', 'guid', this.opts.baseUrl.replace(/[^0-9]/g, ''), String(seq)].join('-'),
          };
        }
        return [];
      }
    },
  };
});

import { getAppToken, getHisDoctors } from '@/lib/manage-api';
import { getMrqcToken, getZkxmList } from '@/lib/mrqc-api';

const AUTH_A = 'http://127.0.0.1:8015';
const AUTH_B = 'http://127.0.0.1:18015';
const MANAGE_A = 'http://127.0.0.1:8016';
const MANAGE_B = 'http://127.0.0.1:18016';
const MRQC_A = 'http://127.0.0.1:5320';
const MRQC_B = 'http://127.0.0.1:15320';
const ORG = 'org-r43';

function appTokenHost(token: string): string {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).host;
}

describe('mrqc-r43-s1 cache token Manage/MRQC khóa theo host + tài khoản', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', AUTH_A);
    vi.stubEnv('MANAGE_API_URL', MANAGE_A);
    vi.stubEnv('MRQC_API_URL', MRQC_A);
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r43');
    // Mật khẩu giả ghép mảnh — không phải credential thật.
    vi.stubEnv('SVC_NEXTJS_PASSWORD', ['mat', 'khau', 'gia', 'r43'].join('-'));
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('đổi AUTHCENTER_URL thì xin app-token Manage mới ở host mới, không trả token host cũ', async () => {
    const before = upstream.calls.length;
    const first = await getAppToken();
    expect(appTokenHost(first)).toBe(AUTH_A);
    // Cùng host còn hạn: trúng cache, không xin lại thừa.
    expect(await getAppToken()).toBe(first);
    expect(upstream.calls.length).toBe(before + 1);

    vi.stubEnv('AUTHCENTER_URL', AUTH_B);
    const second = await getAppToken();
    expect(second).not.toBe(first);
    expect(appTokenHost(second)).toBe(AUTH_B);
    expect(upstream.calls.length).toBe(before + 2);
    expect(upstream.calls.at(-1)).toMatchObject({
      baseUrl: AUTH_B,
      path: '/api/Auth/GetAppToken',
    });
  });

  it('đổi MANAGE_API_URL thì gọi Manage ở host mới; gỡ env thì fail-closed, không gửi host cũ', async () => {
    vi.stubEnv('AUTHCENTER_URL', AUTH_B);
    vi.stubEnv('MANAGE_API_URL', MANAGE_A);
    await getHisDoctors(ORG);
    expect(upstream.calls.at(-1)).toMatchObject({
      baseUrl: MANAGE_A,
      path: '/api/lis/HisDoctorQuery',
    });

    vi.stubEnv('MANAGE_API_URL', MANAGE_B);
    await getHisDoctors(ORG);
    expect(upstream.calls.at(-1)).toMatchObject({
      baseUrl: MANAGE_B,
      path: '/api/lis/HisDoctorQuery',
    });

    const before = upstream.calls.length;
    vi.stubEnv('MANAGE_API_URL', '');
    await expect(getHisDoctors(ORG)).rejects.toThrow(/MANAGE_API_URL/);
    expect(upstream.calls.length).toBe(before);
    vi.stubEnv('MANAGE_API_URL', MANAGE_B);
  });

  it('gỡ AUTHCENTER_URL: fail-closed trước cache app-token, không trả JWT cũ', async () => {
    vi.stubEnv('AUTHCENTER_URL', AUTH_B);
    const cached = await getAppToken();
    expect(appTokenHost(cached)).toBe(AUTH_B);
    const before = upstream.calls.length;

    vi.stubEnv('AUTHCENTER_URL', '');
    await expect(getAppToken()).rejects.toThrow(/AUTHCENTER_URL/);
    expect(upstream.calls.length).toBe(before);

    // Cấu hình lại host cũ thì cache cũ còn hạn dùng tiếp bình thường.
    vi.stubEnv('AUTHCENTER_URL', AUTH_B);
    expect(await getAppToken()).toBe(cached);
    expect(upstream.calls.length).toBe(before);
  });

  it('đổi MRQC_API_URL cùng tài khoản thì xin token mới ở host mới và gọi QC ở host mới', async () => {
    vi.stubEnv('MRQC_API_URL', MRQC_A);
    const before = upstream.calls.length;
    const first = await getMrqcToken();
    expect(first).toContain('5320');
    // Cùng host + tài khoản còn hạn: trúng cache.
    expect(await getMrqcToken()).toBe(first);
    expect(upstream.calls.length).toBe(before + 1);
    expect(upstream.calls.at(-1)).toMatchObject({
      baseUrl: MRQC_A,
      path: '/api/Auth/GetToken',
    });

    vi.stubEnv('MRQC_API_URL', MRQC_B);
    const second = await getMrqcToken();
    expect(second).not.toBe(first);
    expect(second).toContain('15320');
    expect(upstream.calls.length).toBe(before + 2);
    expect(upstream.calls.at(-1)).toMatchObject({
      baseUrl: MRQC_B,
      path: '/api/Auth/GetToken',
    });

    // Gọi QC sau đổi host: tới host mới, mang token của host mới.
    await getZkxmList('', ORG);
    expect(upstream.calls.at(-1)).toMatchObject({
      baseUrl: MRQC_B,
      path: '/api/Qc/GetZkxmList',
      tokenInBody: second,
    });
  });

  it('gỡ MRQC_API_URL: fail-closed trước cache token MRQC, không trả GUID cũ', async () => {
    vi.stubEnv('MRQC_API_URL', MRQC_B);
    const cached = await getMrqcToken();
    const before = upstream.calls.length;

    vi.stubEnv('MRQC_API_URL', '');
    await expect(getMrqcToken()).rejects.toThrow(/MRQC_API_URL/);
    await expect(getZkxmList('', ORG)).rejects.toThrow(/MRQC_API_URL/);
    expect(upstream.calls.length).toBe(before);

    // Cấu hình lại host cũ thì cache cũ còn hạn dùng tiếp bình thường.
    vi.stubEnv('MRQC_API_URL', MRQC_B);
    expect(await getMrqcToken()).toBe(cached);
    expect(upstream.calls.length).toBe(before);
  });
});
