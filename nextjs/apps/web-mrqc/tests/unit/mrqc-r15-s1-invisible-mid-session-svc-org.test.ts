import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 15 S1 (session/auth): đóng residual vòng 14 — luật
 * ký tự vô hình/điều khiển GIỮA chuỗi (normalizedIdentityText
 * trong user-token.ts: coi là không hợp lệ, lùi ứng viên
 * sạch hoặc fail-closed, KHÔNG strip-gộp lookalike) chưa
 * phủ hai chốt còn lại:
 * (1) svcOrganizeId trong baseapi.ts còn isBlankIdentityText
 *     + trim: mã tổ chức 'org<ZWSP>1' không trắng nên vào
 *     thẳng envelope, trong khi getServiceToken chuẩn hóa
 *     mã đó thành '' — envelope lệch tổ chức với JWT, và mã
 *     cấp trên bẩn chặn mất organizeId sạch cấp dưới. Nay
 *     dùng chung normalizedIdentityText như đường user-token
 *     vòng 14: cấp trên sạch -> cấp dưới sạch -> demo
 *     (demo đã bỏ vòng 63, cả hai cấp bẩn nay ném
 *     fail-closed vòng 64 — assertion cập nhật theo).
 * (2) Chốt mint phiên trong session.ts còn chỉ chặn trắng
 *     toàn bộ (vòng 7–8): operator userId/userCode chứa ký
 *     tự vô hình/điều khiển giữa chuỗi vẫn mint được phiên
 *     mang danh tính lookalike không khớp tài khoản thật.
 *     Nay danh tính bẩn giữa chuỗi fail-closed tại mint
 *     (kể cả khi trường còn lại sạch — phiên không được
 *     mang một trường danh tính lookalike), trắng toàn bộ
 *     giữ nguyên hành vi vòng 7–8.
 * Lành tính giữ nguyên: một trường thật là đủ (hợp đồng
 * UALogin), dấu tiếng Việt dạng kết hợp (Mn) là nội dung
 * thật, []/false thật giữ nguyên.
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
}));

import { getOrgList } from '@/lib/baseapi';
import { createSession, getSession, hasOperatorIdentity } from '@/lib/session';

function operator(partial: Partial<OperatorModel>): OperatorModel {
  return partial as OperatorModel;
}

describe('mrqc-r15-s1 ký tự vô hình giữa chuỗi: svcOrganizeId + chốt mint phiên', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
  });

  it('svc: topOrganizeId bẩn giữa chuỗi lùi organizeId sạch; envelope = token = mã sạch', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r15-a');
    await getOrgList({
      topOrganizeId: 'org\u200br15-tren',
      organizeId: '  org-r15-duoi  ',
    });
    expect(calls.base.at(-1)).toEqual({
      path: '/api/organize/OrgList',
      organizeId: 'org-r15-duoi',
    });
    expect(calls.auth.at(-1)).toEqual({ account: 'svc-r15-a', org: 'org-r15-duoi' });
  });

  it('svc: cả hai cấp bẩn giữa chuỗi thì ném fail-closed trước upstream, không demo/strip-gộp (vòng 63–64)', async () => {
    const authBefore = calls.auth.length;
    const baseBefore = calls.base.length;
    await expect(
      getOrgList({
        topOrganizeId: 'org\u202er15',
        organizeId: 'org\u0007r15',
      }),
    ).rejects.toThrow('Phiên đăng nhập thiếu mã tổ chức');
    expect(calls.auth).toHaveLength(authBefore);
    expect(calls.base).toHaveLength(baseBefore);
  });

  it('svc: mã sạch kẹp ký tự vô hình hai đầu được chuẩn hóa như đường token vòng 14', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r15-c');
    await getOrgList({
      topOrganizeId: ' \u200b org-r15-tren \ufeff ',
      organizeId: 'org-r15-khac',
    });
    expect(calls.base.at(-1)?.organizeId).toBe('org-r15-tren');
    expect(calls.auth.at(-1)).toEqual({ account: 'svc-r15-c', org: 'org-r15-tren' });
  });

  it('mint: userId bẩn giữa chuỗi không mint được phiên dù userCode sạch', () => {
    expect(
      hasOperatorIdentity(operator({ userId: 'uid\u200br15', userCode: 'acc-r15' })),
    ).toBe(false);
    expect(() =>
      createSession(operator({ userId: 'uid\u200br15', userCode: 'acc-r15' })),
    ).toThrow('không hợp lệ');
  });

  it('mint: userCode bẩn giữa chuỗi (bidi/điều khiển/variation selector) không mint được phiên dù userId sạch', () => {
    for (const userCode of ['acc\u202er15', 'acc\u0007r15', 'acc\ufe0fr15']) {
      expect(
        hasOperatorIdentity(operator({ userId: 'uid-r15', userCode })),
      ).toBe(false);
      expect(() =>
        createSession(operator({ userId: 'uid-r15', userCode })),
      ).toThrow('không hợp lệ');
    }
  });

  it('mint: chỉ một trường danh tính và trường đó bẩn giữa chuỗi thì fail-closed', () => {
    expect(() => createSession(operator({ userCode: 'acc\u200br15' }))).toThrow(
      'không hợp lệ',
    );
    expect(() =>
      createSession(operator({ userId: 'uid\ufeffr15', userCode: null })),
    ).toThrow('không hợp lệ');
  });

  it('mint: trắng toàn bộ giữ nguyên hành vi vòng 7–8 (fail-closed)', () => {
    expect(() => createSession(operator({}))).toThrow('không hợp lệ');
    expect(() =>
      createSession(operator({ userId: ' \u200b\ufeff ', userCode: null })),
    ).toThrow('không hợp lệ');
  });

  it('mint lành tính: một trường thật, dấu kết hợp, []/false thật vẫn mint và đọc lại nguyên vẹn', () => {
    const one = createSession(operator({ userCode: 'acc-r15-ok' }));
    expect(getSession(one.id)?.userCode).toBe('acc-r15-ok');

    const s = createSession(
      operator({
        userId: 'uid-r15-ok',
        // Dấu tiếng Việt dạng kết hợp (e + mũ + nặng) là nội dung thật.
        userCode: 'Nguye\u0302\u0323n-r15',
        roleIdList: [],
        isRoot: false,
      }),
    );
    const read = getSession(s.id);
    expect(read?.userId).toBe('uid-r15-ok');
    expect(read?.userCode).toBe('Nguye\u0302\u0323n-r15');
    expect(read?.roleIdList).toEqual([]);
    expect(read?.isRoot).toBe(false);
  });
});
