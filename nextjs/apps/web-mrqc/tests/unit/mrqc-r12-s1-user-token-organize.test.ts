import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 12 S1 (session/auth): residual vòng 11 — đường dịch vụ
 * (svcOrganizeId/getServiceToken) đã chuẩn hóa mã tổ chức
 * trắng/vô hình/trim, nhưng đường user-token còn thô:
 * getUserToken lấy thẳng `topOrganizeId ?? ''` (mã trắng/vô
 * hình/padded vào JWT + khóa cache, mã cấp trên trắng chặn mất
 * organizeId thật cấp dưới), envelope getMenuListbyAppId cũng
 * gửi topOrganizeId thô, ssoAdminIdentity/resolveUserOrganizeId
 * (envelope của hai caller user-token còn lại) cùng bệnh.
 * Nay một luật duy nhất như vòng 11 (isBlankIdentityText +
 * trim): top thật -> organize thật -> '' (không lùi demo cho
 * JWT user — token không được mang tổ chức không phải của
 * user), envelope và JWT luôn cùng một mã, cache gộp các dạng
 * trắng/padded của cùng tổ chức. Hành vi thật giữ nguyên:
 * menu rỗng vẫn []; thiếu tổ chức ở getUserToken trần vẫn
 * org '' (đường cứu chọn cơ sở), riêng getMenuListbyAppId
 * từ vòng 65 S1 ném fail-closed trước upstream như guard
 * route vòng 61/chốt dịch vụ vòng 64.
 */
const calls = vi.hoisted(() => ({
  auth: [] as Array<{ envelopeOrg: unknown; dataOrg: unknown; account: string }>,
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
        calls.auth.push({
          envelopeOrg: body.OrganizeId,
          dataOrg: data.TopOrganizeId,
          account: data.Account,
        });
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

import { getMenuListbyAppId } from '@/lib/baseapi';
import { ssoAdminIdentity } from '@/lib/sso-admin';
import { getUserToken } from '@/lib/user-token';
import { resolveUserOrganizeId } from '@/lib/users';

function operator(partial: Partial<OperatorModel>): OperatorModel {
  return partial as OperatorModel;
}

describe('mrqc-r12-s1 mã tổ chức đường user-token chuẩn hóa khớp envelope/JWT', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
  });

  it('topOrganizeId trắng/vô hình không chặn organizeId thật; JWT mang mã cấp dưới đã trim', async () => {
    const before = calls.auth.length;
    await getUserToken(
      operator({
        userCode: 'acc-r12-a',
        topOrganizeId: ' \u200b\ufeff ',
        organizeId: '  org-r12-duoi  ',
      }),
    );
    expect(calls.auth.at(-1)).toEqual({
      envelopeOrg: 'org-r12-duoi',
      dataOrg: 'org-r12-duoi',
      account: 'acc-r12-a',
    });
    // Cùng tổ chức viết dạng sạch trúng cache, không xin token lệch mã.
    await getUserToken(
      operator({ userCode: 'acc-r12-a', topOrganizeId: 'org-r12-duoi' }),
    );
    expect(calls.auth.length).toBe(before + 1);
  });

  it('topOrganizeId thật có khoảng trắng bao quanh được trim và vẫn ưu tiên cấp trên', async () => {
    const before = calls.auth.length;
    await getUserToken(
      operator({
        userCode: 'acc-r12-b',
        topOrganizeId: '  org-r12-tren  ',
        organizeId: 'org-r12-khac',
      }),
    );
    expect(calls.auth.at(-1)?.dataOrg).toBe('org-r12-tren');
    expect(calls.auth.at(-1)?.envelopeOrg).toBe('org-r12-tren');
    await getUserToken(
      operator({ userCode: 'acc-r12-b', topOrganizeId: 'org-r12-tren' }),
    );
    expect(calls.auth.length).toBe(before + 1);
  });

  it('cả hai cấp trắng/vô hình/thiếu thì org rỗng như cũ, không gửi mã trắng, không bịa demo', async () => {
    const before = calls.auth.length;
    await getUserToken(
      operator({ userCode: 'acc-r12-c', topOrganizeId: '   ', organizeId: '\u200b' }),
    );
    expect(calls.auth.at(-1)?.dataOrg).toBe('');
    expect(calls.auth.at(-1)?.envelopeOrg).toBe('');
    await getUserToken(operator({ userCode: 'acc-r12-c', topOrganizeId: null }));
    expect(calls.auth.length).toBe(before + 1);
  });

  it('getMenuListbyAppId: envelope khớp JWT khi top trắng, organize thật; menu rỗng giữ []', async () => {
    const menu = await getMenuListbyAppId(
      operator({
        userId: 'u-r12-menu',
        userCode: 'acc-r12-menu',
        topOrganizeId: '\u200b',
        organizeId: '  org-r12-menu  ',
      }),
    );
    expect(menu).toEqual([]);
    expect(calls.base.at(-1)).toEqual({
      path: '/api/system/GetMenuListbyAppId',
      organizeId: 'org-r12-menu',
    });
    expect(calls.auth.at(-1)?.dataOrg).toBe('org-r12-menu');
  });

  // Vòng 65 S1: cả hai cấp trắng không còn envelope bỏ mã +
  // JWT org rỗng nữa — ném fail-closed trước mint token/
  // upstream (chi tiết mrqc-r65-s1-menu-by-app-org-identity).
  it('getMenuListbyAppId: cả hai cấp trắng thì ném thiếu mã tổ chức trước upstream (vòng 65)', async () => {
    const authBefore = calls.auth.length;
    const baseBefore = calls.base.length;
    await expect(
      getMenuListbyAppId(
        operator({
          userId: 'u-r12-menu-trang',
          userCode: 'acc-r12-menu-trang',
          topOrganizeId: '   ',
          organizeId: null,
        }),
      ),
    ).rejects.toThrow('Phiên đăng nhập thiếu mã tổ chức');
    expect(calls.auth).toHaveLength(authBefore);
    expect(calls.base).toHaveLength(baseBefore);
  });

  it('envelope hai caller user-token còn lại (sso-admin, users) cùng một luật', () => {
    const op = operator({
      topOrganizeId: ' \u200b ',
      organizeId: '  org-r12-caller  ',
    });
    expect(ssoAdminIdentity(op).topOrganizeId).toBe('org-r12-caller');
    expect(resolveUserOrganizeId(op)).toBe('org-r12-caller');
    const blank = operator({ topOrganizeId: '   ', organizeId: '\u200b' });
    expect(ssoAdminIdentity(blank).topOrganizeId).toBe('');
    expect(resolveUserOrganizeId(blank)).toBe('');
  });
});
