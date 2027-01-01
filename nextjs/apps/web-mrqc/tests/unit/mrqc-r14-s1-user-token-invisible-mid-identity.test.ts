import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 14 S1 (session/auth/token): residual vòng 13 — chuẩn
 * hóa danh tính mới bỏ khoảng trắng/ký tự vô hình ở HAI ĐẦU,
 * ký tự vô hình/điều khiển nằm GIỮA chuỗi còn lọt:
 * - userCode 'acc<ZWSP>r14' gửi thẳng AuthCenter làm
 *   Account/UserCode và thành khóa cache/inflight riêng —
 *   chuỗi tài khoản đó không khớp tài khoản thật (hoặc khớp
 *   một tài khoản lookalike khác), JWT mang danh tính lệch
 *   phiên đã xác thực; cùng người dạng sạch/dạng bẩn giữa
 *   thành hai JWT cho một danh tính.
 * - Mã tổ chức đường user-token (vòng 12) và tổ chức/tài
 *   khoản dịch vụ (vòng 10) chỉ trim nên 'org<ZWSP>1' vào
 *   thẳng JWT + khóa cache, lệch tổ chức với envelope.
 * Nay một luật duy nhất: sau khi bỏ hai đầu, còn ký tự
 * điều khiển/định dạng vô hình (Cc/Cf/Cs, variation
 * selector) ở giữa thì chuỗi coi như không hợp lệ ('') —
 * KHÔNG strip giữa chuỗi, vì strip sẽ gộp hai danh tính
 * chỉ khác nhau ký tự vô hình thành một (lookalike nhận
 * token của tài khoản sạch). Caller lùi ứng viên sạch kế
 * tiếp hoặc fail-closed như trắng toàn bộ vòng 9/12.
 * Lành tính giữ nguyên: khoảng trắng giữa tên, dấu tiếng
 * Việt dạng kết hợp (Mn sau chữ gốc), []/false thật,
 * tổ chức thiếu vẫn '' không bịa.
 */
const calls = vi.hoisted(() => ({
  auth: [] as Array<{
    path: string;
    account: string;
    userCode: string;
    userName: string;
    org: string;
  }>,
}));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    async post(
      path: string,
      body: {
        Data:
          | { Account: string; UserCode: string; UserName: string; TopOrganizeId: string }
          | string;
      },
    ): Promise<{ Token: string }> {
      const data = typeof body.Data === 'string' ? null : body.Data;
      calls.auth.push({
        path,
        account: data?.Account ?? '',
        userCode: data?.UserCode ?? '',
        userName: data?.UserName ?? '',
        org: data?.TopOrganizeId ?? '',
      });
      const exp = Math.floor(Date.now() / 1000) + 3600;
      const payload = Buffer.from(
        JSON.stringify({ exp, account: data?.Account ?? 'app', org: data?.TopOrganizeId ?? '' }),
      ).toString('base64url');
      return { Token: `header.${payload}.sig` };
    }
  },
}));

import { ssoAdminIdentity } from '@/lib/sso-admin';
import {
  getServiceToken,
  getUserToken,
  normalizedIdentityText,
  normalizedUserOrganizeId,
} from '@/lib/user-token';

function operator(partial: Partial<OperatorModel>): OperatorModel {
  return partial as OperatorModel;
}

describe('mrqc-r14-s1 ký tự vô hình giữa chuỗi danh tính fail-closed', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
  });

  it('normalizedIdentityText: vô hình/điều khiển ở giữa -> rỗng, hai đầu vẫn bỏ, dấu kết hợp giữ nguyên', () => {
    expect(normalizedIdentityText('acc\u200br14')).toBe('');
    expect(normalizedIdentityText('acc\u202er14')).toBe('');
    expect(normalizedIdentityText('acc\u0007r14')).toBe('');
    expect(normalizedIdentityText('acc\ufe0fr14')).toBe('');
    expect(normalizedIdentityText(' \u200b acc-r14 \ufeff ')).toBe('acc-r14');
    // Dấu tiếng Việt dạng kết hợp (e + mũ + nặng) là nội dung thật.
    expect(normalizedIdentityText('Nguye\u0302\u0323n Văn A')).toBe('Nguye\u0302\u0323n Văn A');
    expect(normalizedIdentityText('')).toBe('');
    expect(normalizedIdentityText(null)).toBe('');
  });

  it('userCode bẩn giữa chuỗi: lùi userName sạch làm account, AuthCenter không nhận chuỗi bẩn', async () => {
    await getUserToken(
      operator({
        userCode: 'acc\u200br14-a',
        userName: 'acc-r14-a-du-phong',
        topOrganizeId: 'org-r14',
      }),
    );
    expect(calls.auth.at(-1)).toEqual({
      path: '/api/Auth/GetUserToken',
      account: 'acc-r14-a-du-phong',
      userCode: 'acc-r14-a-du-phong',
      userName: 'acc-r14-a-du-phong',
      org: 'org-r14',
    });
  });

  it('cả userCode lẫn userName bẩn giữa chuỗi: fail-closed, không chạm AuthCenter', async () => {
    const before = calls.auth.length;
    await expect(
      getUserToken(
        operator({ userCode: 'acc\u200br14-b', userName: 'Nguyễn\u202eVăn B' }),
      ),
    ).rejects.toThrow('thiếu mã người dùng');
    expect(calls.auth.length).toBe(before);
  });

  it('userCode sạch, userName bẩn giữa chuỗi: UserName lùi về account sạch', async () => {
    await getUserToken(
      operator({
        userCode: 'acc-r14-c',
        userName: 'Trần\u200bThị C',
        topOrganizeId: 'org-r14',
      }),
    );
    expect(calls.auth.at(-1)).toMatchObject({
      account: 'acc-r14-c',
      userName: 'acc-r14-c',
    });
  });

  it('mã tổ chức bẩn giữa chuỗi: cấp trên bẩn lùi cấp dưới sạch, cả hai bẩn thì rỗng không bịa', async () => {
    expect(
      normalizedUserOrganizeId(
        operator({ topOrganizeId: 'org\u200br14', organizeId: ' org-r14-du-phong ' }),
      ),
    ).toBe('org-r14-du-phong');
    expect(
      normalizedUserOrganizeId(
        operator({ topOrganizeId: 'org\u200br14', organizeId: 'org\ufeffr14' }),
      ),
    ).toBe('');
    await getUserToken(
      operator({
        userCode: 'acc-r14-d',
        userName: 'acc-r14-d',
        topOrganizeId: 'org\u200br14',
        organizeId: 'org-r14-du-phong',
      }),
    );
    expect(calls.auth.at(-1)?.org).toBe('org-r14-du-phong');
  });

  it('đường dịch vụ: tổ chức bẩn giữa chuỗi thành rỗng, tài khoản dịch vụ bẩn coi như chưa cấu hình', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r14');
    await getServiceToken('org\u200br14-svc');
    expect(calls.auth.at(-1)).toMatchObject({
      path: '/api/Auth/GetUserToken',
      account: 'svc-r14',
      org: '',
    });
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc\u200br14-ban');
    await getServiceToken('org-r14-svc');
    expect(calls.auth.at(-1)?.path).toBe('/api/Auth/GetAppToken');
  });

  it('envelope sso-admin: userId bẩn giữa chuỗi thành rỗng, []/false thật giữ nguyên', () => {
    expect(
      ssoAdminIdentity(
        operator({
          userCode: 'acc-r14-e',
          userId: 'uid\u200br14-e',
          staffId: 'staff-r14-e',
          topOrganizeId: 'org-r14',
          roleIdList: [],
          isRoot: false,
        }),
      ),
    ).toMatchObject({
      userCode: 'acc-r14-e',
      userId: '',
      staffId: 'staff-r14-e',
      roleIdList: [],
      isRoot: false,
    });
  });
});
