import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 53 S1 (session/token, residual vòng 40/51): cache token
 * MRQC.API (vòng 51), app-token Manage (vòng 40) và token EMR
 * (vòng 19 S2) đã tự hủy + xin lại 1 lần khi backend báo token
 * chết phía máy chủ, nhưng JWT user/dịch vụ BaseAPI trong
 * user-token.ts thì chưa có đường hủy nào — token bị thu hồi/
 * tài khoản bị khóa/khóa ký AuthCenter xoay trước hạn cache
 * (tối đa 1 giờ) thì mọi gọi BaseAPI bằng JWT đó hỏng 401/
 * INVALIDTOKEN lặp lại tới khi cache tự hết hạn, caller không
 * có cách nào đá token hỏng ra khỏi cache.
 *
 * Nay user-token xuất invalidateUserToken/invalidateServiceToken
 * (hủy đúng token hỏng, không đá token mới của gọi song song đã
 * xin lại) và callWithUserToken/callWithServiceToken bọc gọi
 * BaseAPI: gặp 401 hoặc envelope INVALIDTOKEN (code 40000 /
 * sub_code TOKEN_IS_EXPIRED — từ chối xác thực, action chưa
 * chạy) thì hủy cache, xin lại 1 lần (gộp inflight sẵn có) và
 * thử lại đúng 1 lần; thử lại vẫn bị từ chối thì hủy luôn token
 * mới hỏng và ném lỗi tường minh. Lỗi khác giữ nguyên: không
 * thử lại, không hủy cache. Caller hiện tại (baseapi/sso-admin/
 * users) nối wrapper ở vòng sau — phạm vi vòng này chỉ lib
 * token/session/auth.
 */
const auth = vi.hoisted(() => ({
  calls: [] as Array<{ path: string; account: string }>,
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
        body: { Data?: { Account?: string } },
      ): Promise<{ Token: string }> {
        const account = body.Data?.Account ?? '';
        auth.calls.push({ path, account });
        const payload = Buffer.from(
          JSON.stringify({
            exp: Math.floor(Date.now() / 1000) + 3600,
            account,
            seq: auth.calls.length,
          }),
        ).toString('base64url');
        // Token giả ghép mảnh — không phải credential thật.
        const token = [['hea', 'der'].join(''), payload, ['si', 'g'].join('')].join('.');
        return { Token: token };
      }
    },
  };
});

import { ApiError } from '@his-next/api-client';
import {
  callWithServiceToken,
  callWithUserToken,
  getServiceToken,
  getUserToken,
  invalidateServiceToken,
  invalidateUserToken,
} from '@/lib/user-token';

function operator(userCode: string): OperatorModel {
  return {
    userId: `u-${userCode}`,
    userCode,
    userName: 'Người dùng vòng 53',
    topOrganizeId: 'org-r53',
  } as OperatorModel;
}

function authCallsFor(account: string): number {
  return auth.calls.filter((c) => c.account === account).length;
}

describe('mrqc-r53-s1 cache JWT BaseAPI tự hủy + xin lại 1 lần khi 401/INVALIDTOKEN', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r53');
  });
  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it('JWT user bị BaseAPI từ chối 401: hủy cache, xin token mới, thử lại đúng 1 lần', async () => {
    const op = operator('acc-r53-a');
    const stale = await getUserToken(op);
    expect(authCallsFor('acc-r53-a')).toBe(1);

    const seen: string[] = [];
    const result = await callWithUserToken(op, async (token) => {
      seen.push(token);
      if (token === stale) {
        throw new ApiError('Xác thực token thất bại', { code: 401, status: 401 });
      }
      return 'ok';
    });
    expect(result).toBe('ok');
    expect(seen).toHaveLength(2);
    expect(seen[0]).toBe(stale);
    expect(seen[1]).not.toBe(stale);
    expect(authCallsFor('acc-r53-a')).toBe(2);

    // Token mới nằm cache: gọi tiếp không xin lại thừa.
    expect(await getUserToken(op)).toBe(seen[1]);
    expect(authCallsFor('acc-r53-a')).toBe(2);
  });

  it('thử lại vẫn INVALIDTOKEN: ném lỗi, chỉ xin lại 1 lần, cache không giữ token hỏng', async () => {
    const op = operator('acc-r53-b');
    await getUserToken(op);
    expect(authCallsFor('acc-r53-b')).toBe(1);

    let attempts = 0;
    await expect(
      callWithUserToken(op, async () => {
        attempts += 1;
        throw new ApiError('Phiên đăng nhập không hợp lệ', {
          code: 40000,
          status: 200,
          subCode: 'TOKEN_IS_EXPIRED',
        });
      }),
    ).rejects.toMatchObject({ code: 40000, subCode: 'TOKEN_IS_EXPIRED' });
    expect(attempts).toBe(2);
    expect(authCallsFor('acc-r53-b')).toBe(2);

    // Cache đã hủy token hỏng: lần xin sau phải qua AuthCenter.
    await getUserToken(op);
    expect(authCallsFor('acc-r53-b')).toBe(3);
  });

  it('lỗi khác 401/INVALIDTOKEN: không thử lại, không xin lại, cache còn nguyên', async () => {
    const op = operator('acc-r53-c');
    const cached = await getUserToken(op);
    expect(authCallsFor('acc-r53-c')).toBe(1);

    let attempts = 0;
    await expect(
      callWithUserToken(op, async () => {
        attempts += 1;
        throw new ApiError('Lỗi hệ thống, vui lòng thử lại sau', {
          code: 20000,
          status: 500,
        });
      }),
    ).rejects.toMatchObject({ status: 500 });
    expect(attempts).toBe(1);
    expect(authCallsFor('acc-r53-c')).toBe(1);
    expect(await getUserToken(op)).toBe(cached);
  });

  it('invalidate chỉ hủy đúng token hỏng, không đá token mới của gọi song song', async () => {
    const op = operator('acc-r53-d');
    const first = await getUserToken(op);
    // Token không khớp ô cache hiện tại: không hủy.
    expect(invalidateUserToken(op, `${first}x`)).toBe(false);
    expect(await getUserToken(op)).toBe(first);
    expect(authCallsFor('acc-r53-d')).toBe(1);
    // Đúng token hỏng: hủy, lần xin sau qua AuthCenter lấy token mới.
    expect(invalidateUserToken(op, first)).toBe(true);
    const second = await getUserToken(op);
    expect(second).not.toBe(first);
    expect(authCallsFor('acc-r53-d')).toBe(2);
    // Danh tính trắng: không ném, không chạm cache.
    expect(
      invalidateUserToken(
        { userCode: ' ', userName: ' ' } as OperatorModel,
        second,
      ),
    ).toBe(false);
  });

  it('JWT dịch vụ bị từ chối 401: hủy cache theo tổ chức, xin lại và thử lại 1 lần', async () => {
    const stale = await getServiceToken('org-r53-svc');
    const before = authCallsFor('svc-r53');

    const seen: string[] = [];
    const result = await callWithServiceToken('org-r53-svc', async (token) => {
      seen.push(token);
      if (token === stale) {
        throw new ApiError('Xác thực token thất bại', { code: 401, status: 401 });
      }
      return 'ok';
    });
    expect(result).toBe('ok');
    expect(seen).toHaveLength(2);
    expect(seen[1]).not.toBe(stale);
    expect(authCallsFor('svc-r53')).toBe(before + 1);
    expect(await getServiceToken('org-r53-svc')).toBe(seen[1]);

    // invalidateServiceToken đúng token mới thì hủy được ô cache.
    expect(invalidateServiceToken('org-r53-svc', seen[1])).toBe(true);
    const fresh = await getServiceToken('org-r53-svc');
    expect(fresh).not.toBe(seen[1]);
    expect(authCallsFor('svc-r53')).toBe(before + 2);
  });
});
