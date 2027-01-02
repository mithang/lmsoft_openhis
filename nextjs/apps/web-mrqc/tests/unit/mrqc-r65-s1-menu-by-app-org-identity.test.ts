import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 65 S1 (residual vòng 63/64): chốt fail-closed tổ chức
 * rỗng vòng 64 mới phủ đường JWT dịch vụ (svcPostParsed), còn
 * getMenuListbyAppId — caller JWT user duy nhất chưa guard ở
 * tầng lib (sso-admin/users đã guard tổ chức từ trước, route
 * /api/menu guard 401 vòng 61) — vẫn mint JWT user tổ chức ''
 * và gọi GetMenuListbyAppId với envelope bỏ OrganizeId khi
 * phiên thiếu/trắng/bẩn cả hai cấp tổ chức (hành vi vòng 12
 * giữ lại từ trước khi có guard vòng 61/64); endpoint này trả
 * toàn bộ Sys_Module không lọc vai trò nên tổ chức rỗng ở tầng
 * lib là menu toàn hệ thống dưới danh tính không tổ chức.
 * Đồng thời userId lấy thô (`operator.userId ?? undefined`):
 * userId toàn khoảng trắng/vô hình (phiên vẫn mint được nhờ
 * userCode thật, hợp đồng một trường thật vòng 7) lọt qua chốt
 * `if (!userId)` và gửi nguyên văn làm UserId upstream, mã
 * kẹp khoảng trắng hai đầu cũng gửi nguyên văn lệch danh tính
 * đã chuẩn hóa của JWT. Nay chuẩn hóa userId bằng
 * normalizedIdentityText và tổ chức bằng
 * normalizedUserOrganizeId như mọi đường còn lại: thiếu một
 * trong hai thì ném trước khi mint token/gọi upstream, không
 * fallback demo/rỗng; tổ chức thật giữ nguyên (top thắng,
 * top bẩn lùi organizeId sạch, envelope = JWT).
 */
const calls = vi.hoisted(() => ({
  auth: [] as Array<{ account: string; org: string }>,
  base: [] as Array<{ path: string; organizeId: unknown; data: unknown }>,
}));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    async post(
      path: string,
      body: { OrganizeId?: unknown; Data?: unknown },
    ): Promise<unknown> {
      if (path === '/api/Auth/GetUserToken') {
        const data = body.Data as { Account: string; TopOrganizeId: string };
        calls.auth.push({ account: data.Account, org: data.TopOrganizeId });
        const exp = Math.floor(Date.now() / 1000) + 3600;
        const payload = Buffer.from(
          JSON.stringify({ exp, org: data.TopOrganizeId }),
        ).toString('base64url');
        return { Token: `header.${payload}.sig` };
      }
      calls.base.push({ path, organizeId: body.OrganizeId, data: body.Data });
      return [];
    }
  },
  ApiError: class ApiError extends Error {
    code: unknown;
    status: unknown;
    constructor(message: string, opts?: { code?: unknown; status?: unknown }) {
      super(message);
      this.code = opts?.code;
      this.status = opts?.status;
    }
  },
}));

import { getMenuListbyAppId } from '@/lib/baseapi';

function operator(partial: Partial<OperatorModel>): OperatorModel {
  return partial as OperatorModel;
}

describe('mrqc-r65-s1 getMenuListbyAppId fail-closed tổ chức/danh tính tại lib', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
  });

  it('cả hai cấp tổ chức thiếu/trắng/vô hình/bẩn: ném trước mint token/upstream, không JWT org rỗng', async () => {
    const orgLess = [
      { topOrganizeId: '   ', organizeId: '\u200b' },
      { topOrganizeId: 'org\u200btop', organizeId: 'org\u200bcon' },
      { topOrganizeId: null, organizeId: null },
    ];
    for (const [i, org] of orgLess.entries()) {
      const authBefore = calls.auth.length;
      const baseBefore = calls.base.length;
      await expect(
        getMenuListbyAppId(
          operator({ userId: `u-r65-thieu-to-chuc-${i}`, userCode: `acc-r65-${i}`, ...org }),
        ),
      ).rejects.toThrow('Phiên đăng nhập thiếu mã tổ chức');
      expect(calls.auth).toHaveLength(authBefore);
      expect(calls.base).toHaveLength(baseBefore);
    }
  });

  it('userId trắng/vô hình/bẩn giữa chuỗi: ném thiếu mã người dùng trước upstream dù userCode thật', async () => {
    for (const [i, userId] of ['   ', '\u200b', 'u\u200b65'].entries()) {
      const authBefore = calls.auth.length;
      const baseBefore = calls.base.length;
      await expect(
        getMenuListbyAppId(
          operator({
            userId,
            userCode: `acc-r65-user-${i}`,
            topOrganizeId: 'org-top-r65',
            organizeId: 'org-r65',
          }),
        ),
      ).rejects.toThrow('Phiên đăng nhập thiếu mã người dùng');
      expect(calls.auth).toHaveLength(authBefore);
      expect(calls.base).toHaveLength(baseBefore);
    }
  });

  it('userId kẹp khoảng trắng chuẩn hóa; top bẩn lùi organizeId sạch, envelope = JWT', async () => {
    const menu = await getMenuListbyAppId(
      operator({
        userId: '  u-r65-sach  ',
        userCode: 'acc-r65-sach',
        topOrganizeId: 'org\u200btop',
        organizeId: '  org-r65  ',
      }),
    );
    expect(menu).toEqual([]);
    expect(calls.base.at(-1)?.path).toBe('/api/system/GetMenuListbyAppId');
    expect(calls.base.at(-1)?.organizeId).toBe('org-r65');
    expect((calls.base.at(-1)?.data as { UserId?: unknown }).UserId).toBe('u-r65-sach');
    expect(calls.auth.at(-1)).toEqual({ account: 'acc-r65-sach', org: 'org-r65' });
  });

  it('tổ chức thật: top thắng organizeId và chuẩn hóa hai đầu như vòng 12', async () => {
    await getMenuListbyAppId(
      operator({
        userId: 'u-r65-tren',
        userCode: 'acc-r65-tren',
        topOrganizeId: '  org-top-r65  ',
        organizeId: 'org-r65',
      }),
    );
    expect(calls.base.at(-1)?.organizeId).toBe('org-top-r65');
    expect(calls.auth.at(-1)).toEqual({ account: 'acc-r65-tren', org: 'org-top-r65' });
  });
});
