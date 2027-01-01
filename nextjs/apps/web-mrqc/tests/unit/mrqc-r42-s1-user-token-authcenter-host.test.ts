import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 42 S1 (session/token-cache, residual vòng 37–38): cache
 * JWT user/dịch vụ trong user-token.ts khóa theo danh tính/tổ
 * chức (vòng 9–10) và credential env của cache MRQC/EMR đã khóa
 * theo host (vòng 37–38), nhưng đường AuthCenter thì chưa —
 * đổi AUTHCENTER_URL (chuyển máy AuthCenter/khóa ký khác) trong
 * lúc tiến trình còn chạy thì cache-hit vẫn trả JWT do
 * AuthCenter cũ cấp tới hết tuổi cache 1 giờ, cache-miss cũng
 * vẫn gọi host cũ vì ApiClient singleton giữ baseUrl lần đầu;
 * gỡ AUTHCENTER_URL cũng không fail-closed vì cache-hit không
 * đọc env. Nay host AuthCenter hiện tại là một phần khóa
 * cache/inflight, ApiClient khóa theo host hiện tại (mẫu EMR
 * vòng 38), thiếu cấu hình thì ném lỗi trước khi chạm cache.
 * Token giả ghép mảnh, AuthCenter giả qua mock ApiClient.
 */
const auth = vi.hoisted(() => ({
  calls: [] as Array<{ baseUrl: string; path: string }>,
}));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    constructor(private readonly opts: { baseUrl: string }) {}

    async post(path: string): Promise<{ Token: string }> {
      auth.calls.push({ baseUrl: this.opts.baseUrl, path });
      const payload = Buffer.from(
        JSON.stringify({
          exp: Math.floor(Date.now() / 1000) + 3600,
          host: this.opts.baseUrl,
          path,
          seq: auth.calls.length,
        }),
      ).toString('base64url');
      // Token giả ghép mảnh — không phải credential thật.
      const token = [['hea', 'der'].join(''), payload, ['si', 'g'].join('')].join('.');
      return { Token: token };
    }
  },
}));

import { getServiceToken, getUserToken } from '@/lib/user-token';

const HOST_A = 'http://127.0.0.1:8015';
const HOST_B = 'http://127.0.0.1:18015';

function tokenHost(token: string): string {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).host;
}

function operator(): OperatorModel {
  return {
    userId: 'u-r42',
    userCode: 'acc-r42',
    userName: 'Người dùng vòng 42',
    topOrganizeId: 'org-r42',
  } as OperatorModel;
}

describe('mrqc-r42-s1 cache JWT khóa theo host AuthCenter', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', HOST_A);
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', '');
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('đổi AUTHCENTER_URL thì xin JWT user mới ở host mới, không trả token host cũ', async () => {
    const before = auth.calls.length;
    const first = await getUserToken(operator());
    expect(tokenHost(first)).toBe(HOST_A);
    // Cùng host còn hạn: trúng cache, không xin lại thừa.
    expect(await getUserToken(operator())).toBe(first);
    expect(auth.calls.length).toBe(before + 1);

    vi.stubEnv('AUTHCENTER_URL', HOST_B);
    const second = await getUserToken(operator());
    expect(second).not.toBe(first);
    expect(tokenHost(second)).toBe(HOST_B);
    expect(auth.calls.length).toBe(before + 2);
    expect(auth.calls.at(-1)).toEqual({
      baseUrl: HOST_B,
      path: '/api/Auth/GetUserToken',
    });

    // Quay lại host cũ: token của host cũ còn hạn vẫn dùng được,
    // không lẫn token host mới.
    vi.stubEnv('AUTHCENTER_URL', HOST_A);
    expect(await getUserToken(operator())).toBe(first);
    expect(auth.calls.length).toBe(before + 2);
  });

  it('đổi AUTHCENTER_URL thì token dịch vụ/app-token cũng xin lại ở host mới', async () => {
    vi.stubEnv('AUTHCENTER_URL', HOST_A);
    const before = auth.calls.length;
    const first = await getServiceToken('org-r42-svc');
    expect(tokenHost(first)).toBe(HOST_A);
    expect(await getServiceToken('org-r42-svc')).toBe(first);
    expect(auth.calls.length).toBe(before + 1);

    vi.stubEnv('AUTHCENTER_URL', HOST_B);
    const second = await getServiceToken('org-r42-svc');
    expect(second).not.toBe(first);
    expect(tokenHost(second)).toBe(HOST_B);
    expect(auth.calls.length).toBe(before + 2);
    expect(auth.calls.at(-1)?.baseUrl).toBe(HOST_B);
  });

  it('gỡ AUTHCENTER_URL: fail-closed trước cache, không trả JWT cũ', async () => {
    vi.stubEnv('AUTHCENTER_URL', HOST_A);
    const cached = await getUserToken(operator());
    expect(tokenHost(cached)).toBe(HOST_A);
    const before = auth.calls.length;

    vi.stubEnv('AUTHCENTER_URL', '');
    await expect(getUserToken(operator())).rejects.toThrow(/AUTHCENTER_URL/);
    await expect(getServiceToken('org-r42-svc')).rejects.toThrow(/AUTHCENTER_URL/);
    expect(auth.calls.length).toBe(before);

    // Cấu hình lại host cũ thì cache cũ còn hạn dùng tiếp bình thường.
    vi.stubEnv('AUTHCENTER_URL', HOST_A);
    expect(await getUserToken(operator())).toBe(cached);
    expect(auth.calls.length).toBe(before);
  });
});
