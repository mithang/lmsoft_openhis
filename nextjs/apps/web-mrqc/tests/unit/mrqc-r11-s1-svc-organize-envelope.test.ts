import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 11 S1 (session/auth): residual vòng 10 — svcOrganizeId
 * trong baseapi.ts dùng `topOrganizeId || organizeId || demo`
 * nên mã tổ chức toàn khoảng trắng/ký tự vô hình (truthy) lọt
 * thẳng vào envelope BaseAPI, trong khi getServiceToken (vòng
 * 10) chuẩn hóa mã trắng thành '' và trim mã có khoảng trắng
 * bao quanh. Envelope và JWT vì thế lệch tổ chức: envelope
 * mang mã trắng/padded, token cấp cho ''/mã đã trim — backend
 * nhận OrganizeId trắng (GetsysDepartList trắng -> FAIL) hoặc
 * tổ chức không khớp danh tính token. Mã cấp trên trắng còn
 * chặn mất organizeId thật ở cấp dưới. Nay một luật chuẩn hóa
 * duy nhất (isBlankIdentityText + trim) cho cả hai đường:
 * top thật -> organize thật -> demo, envelope khớp token.
 * Vòng 63–64 S1: fallback demo đã bỏ, cả hai cấp thiếu thì
 * svcPostParsed ném fail-closed trước upstream — assertion
 * demo cũ cập nhật theo sự thật mới ở vòng 64.
 */
const calls = vi.hoisted(() => ({
  auth: [] as Array<{ account: string; org: string }>,
  base: [] as Array<{ path: string; organizeId: unknown }>,
}));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    async post(
      path: string,
      body: {
        OrganizeId?: unknown;
        Data?: unknown;
      },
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
}));

import { getOrgList } from '@/lib/baseapi';

describe('mrqc-r11-s1 svcOrganizeId envelope khớp token dịch vụ', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
  });

  it('topOrganizeId trắng/vô hình không chặn organizeId thật; envelope = token = mã thật đã trim', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r11-a');
    await getOrgList({
      topOrganizeId: ' \u200b\ufeff ',
      organizeId: '  org-r11-duoi  ',
    });
    expect(calls.base.at(-1)).toEqual({
      path: '/api/organize/OrgList',
      organizeId: 'org-r11-duoi',
    });
    expect(calls.auth.at(-1)).toEqual({ account: 'svc-r11-a', org: 'org-r11-duoi' });
  });

  it('topOrganizeId thật có khoảng trắng bao quanh được trim ở cả envelope lẫn token, vẫn ưu tiên cấp trên', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r11-b');
    await getOrgList({
      topOrganizeId: '  org-r11-tren  ',
      organizeId: 'org-r11-khac',
    });
    expect(calls.base.at(-1)?.organizeId).toBe('org-r11-tren');
    expect(calls.auth.at(-1)).toEqual({ account: 'svc-r11-b', org: 'org-r11-tren' });
  });

  it('cả hai cấp trắng/vô hình/rỗng thì ném fail-closed trước upstream, không demo (vòng 63–64)', async () => {
    const authBefore = calls.auth.length;
    const baseBefore = calls.base.length;
    await expect(
      getOrgList({ topOrganizeId: '   ', organizeId: '\u200b' }),
    ).rejects.toThrow('Phiên đăng nhập thiếu mã tổ chức');
    await expect(getOrgList(null)).rejects.toThrow('Phiên đăng nhập thiếu mã tổ chức');
    expect(calls.auth).toHaveLength(authBefore);
    expect(calls.base).toHaveLength(baseBefore);
  });
});
