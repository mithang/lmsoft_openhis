import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 63 S1 (residual vòng 62): envelope dịch vụ lib/baseapi
 * (svcOrganizeId) là đường fallback tổ chức demo cuối cùng —
 * phiên thiếu/trắng/bẩn cả hai cấp vẫn gọi BaseAPI dưới tổ
 * chức demo (trang chủ probe, connection-status, chon-co-so,
 * thong-tin-ca-nhan, clients-data qua getItemDetailsList).
 * Menu/qc route đã 401 fail-closed vòng 61/62 nên envelope
 * demo chỉ còn che phiên hỏng thành dữ liệu tổ chức khác.
 * Nay svcOrganizeId dùng chung normalizedUserOrganizeId: top
 * thật thắng, trắng/vô hình/bẩn lùi organizeId sạch, cả hai
 * thiếu -> '' ở cả envelope lẫn khóa/token dịch vụ (upstream
 * từ chối tường minh, không dữ liệu demo); getItemDetailsList
 * (clients-data) giữ ném lỗi thiếu tổ chức trước upstream và
 * envelope mang đúng mã đã chuẩn hóa.
 */
const calls = vi.hoisted(() => ({
  auth: [] as Array<{ account: string; org: string }>,
  base: [] as Array<{ path: string; organizeId: unknown }>,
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
      calls.base.push({ path, organizeId: body.OrganizeId });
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

import { getItemDetailsList, getOrgList } from '@/lib/baseapi';

describe('mrqc-r63-s1 envelope dịch vụ: không fallback tổ chức demo', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
  });

  it('cả hai cấp thiếu/trắng/vô hình/bẩn: envelope và token cùng rỗng, không tổ chức demo', async () => {
    const cases: Array<{ topOrganizeId?: string | null; organizeId?: string | null } | null> = [
      { topOrganizeId: '   ', organizeId: '\u200b' },
      { topOrganizeId: 'org\u200btop', organizeId: 'org\u200bcon' },
      { topOrganizeId: null, organizeId: null },
      null,
    ];
    for (const [i, operator] of cases.entries()) {
      vi.stubEnv('SVC_NEXTJS_ACCOUNT', `svc-r63-${i}`);
      await getOrgList(operator);
      expect(calls.base.at(-1)?.organizeId, `case ${i}`).toBe('');
      expect(calls.auth.at(-1), `case ${i}`).toEqual({ account: `svc-r63-${i}`, org: '' });
    }
  });

  it('top trắng/bẩn không chặn organizeId sạch; top thật thắng và chuẩn hóa hai đầu', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r63-duoi');
    await getOrgList({ topOrganizeId: 'org\u200btop', organizeId: '  org-r63  ' });
    expect(calls.base.at(-1)?.organizeId).toBe('org-r63');
    expect(calls.auth.at(-1)).toEqual({ account: 'svc-r63-duoi', org: 'org-r63' });

    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r63-tren');
    await getOrgList({ topOrganizeId: '  org-top-r63  ', organizeId: 'org-r63' });
    expect(calls.base.at(-1)?.organizeId).toBe('org-top-r63');
    expect(calls.auth.at(-1)).toEqual({ account: 'svc-r63-tren', org: 'org-top-r63' });
  });

  it('clients-data getItemDetailsList: top bẩn lùi organizeId sạch vào envelope; cả hai thiếu ném trước upstream', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r63-clients');
    await getItemDetailsList({ topOrganizeId: '   ', organizeId: '  org-r63  ' });
    expect(calls.base.at(-1)).toEqual({
      path: '/api/system/GetItemDetailsList',
      organizeId: 'org-r63',
    });

    const baseBefore = calls.base.length;
    const authBefore = calls.auth.length;
    await expect(
      getItemDetailsList({ topOrganizeId: 'org\u200btop', organizeId: '' }),
    ).rejects.toThrow('Phiên đăng nhập thiếu mã tổ chức');
    expect(calls.base).toHaveLength(baseBefore);
    expect(calls.auth).toHaveLength(authBefore);
  });
});
