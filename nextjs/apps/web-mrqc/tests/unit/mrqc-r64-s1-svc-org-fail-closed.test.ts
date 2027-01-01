import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 64 S1 (residual vòng 63): vòng 63 bỏ fallback tổ chức
 * demo khỏi svcOrganizeId nhưng envelope tổ chức RỖNG vẫn được
 * gửi lên BaseAPI kèm JWT dịch vụ mint cho tổ chức '' ở các
 * caller chưa guard tổ chức (probe trang chủ, getOrgList ở
 * chon-co-so/thong-tin-ca-nhan, enrich BuildLoginStatusOpr) —
 * route menu/qc/connection-status đã 401 fail-closed vòng
 * 61–63 nhưng tầng lib vẫn gọi upstream dưới tổ chức rỗng,
 * upstream có thể trả dữ liệu không lọc tổ chức hoặc lỗi mờ
 * thay vì từ chối tường minh tại BFF.
 *
 * Nay chốt trung tâm svcPostParsed ném 'Phiên đăng nhập thiếu
 * mã tổ chức' TRƯỚC khi mint token/gọi upstream khi tổ chức
 * phiên chuẩn hóa rỗng (thiếu/trắng/vô hình/bẩn cả hai cấp),
 * không fallback demo. Hai ngoại lệ nghiệp vụ tường minh:
 * - getUserOrgList (mục 44 UserOrgChoose): danh sách cơ sở
 *   theo liên kết nhân viên của userId — chính là đường cứu
 *   phiên chưa có tổ chức để chọn cơ sở, envelope rỗng trung
 *   thực (không demo) như switch-org không guard tổ chức
 *   hiện tại.
 * - switchOrgOperator (mục 45): envelope mang cơ sở ĐÍCH đã
 *   kiểm, phiên hiện tại thiếu tổ chức vẫn chuyển được.
 * Tổ chức thật giữ nguyên: top thắng, envelope = token.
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
      if (path === '/api/organize/GetMedicalOrganizeListByUserId') {
        return [
          { organizeId: 'org-a-r64', topOrganizeId: 'org-top-r64', code: 'A', name: 'Bệnh viện A', zt: '1' },
          { organizeId: 'org-b-r64', topOrganizeId: 'org-top-r64', code: 'B', name: 'Bệnh viện B', zt: '1' },
        ];
      }
      if (path === '/api/login/SwithOrg') {
        return {
          userId: 'u-r64',
          userCode: '000000',
          userName: 'Nhân viên B',
          organizeId: 'org-b-r64',
          topOrganizeId: 'org-top-r64',
          roleIdList: ['role-b'],
          needChooseOrgFlag: true,
        };
      }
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

import {
  getDepartList,
  getMenuList,
  getOrgList,
  getRegAppList,
  getSysUserPage,
  getUserOrgList,
  switchOrgOperator,
} from '@/lib/baseapi';

const MISSING_ORG = 'Phiên đăng nhập thiếu mã tổ chức';

describe('mrqc-r64-s1 envelope dịch vụ thiếu tổ chức fail-closed tại lib', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r64');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
    vi.stubEnv('BASE_API_URL', 'http://127.0.0.1:7001');
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r64');
  });

  it('thiếu/trắng/vô hình/bẩn cả hai cấp: mọi probe svc ném trước mint token/upstream, không demo', async () => {
    const orgLess = [
      { topOrganizeId: '   ', organizeId: '\u200b' },
      { topOrganizeId: 'org\u200btop', organizeId: 'org\u200bcon' },
      { topOrganizeId: null, organizeId: null },
      null,
    ];
    for (const operator of orgLess) {
      const authBefore = calls.auth.length;
      const baseBefore = calls.base.length;
      await expect(getOrgList(operator)).rejects.toThrow(MISSING_ORG);
      await expect(getDepartList(operator)).rejects.toThrow(MISSING_ORG);
      await expect(getRegAppList(operator)).rejects.toThrow(MISSING_ORG);
      await expect(getSysUserPage(1, 1, undefined, operator)).rejects.toThrow(MISSING_ORG);
      await expect(
        getMenuList({ userId: 'u-r64', roleIdList: ['role-a'], ...operator }),
      ).rejects.toThrow(MISSING_ORG);
      expect(calls.auth).toHaveLength(authBefore);
      expect(calls.base).toHaveLength(baseBefore);
    }
  });

  it('chon-co-so: getUserOrgList phiên chưa có tổ chức vẫn tra theo userId, envelope rỗng không demo', async () => {
    const orgs = await getUserOrgList({
      userId: 'u-r64',
      userCode: '000000',
      topOrganizeId: '   ',
      organizeId: null,
    } as never);
    expect(orgs.map((o) => o.organizeId)).toEqual(['org-a-r64', 'org-b-r64']);
    expect(calls.base.at(-1)).toEqual({
      path: '/api/organize/GetMedicalOrganizeListByUserId',
      organizeId: '',
      data: 'u-r64',
    });
    expect(calls.auth.at(-1)).toEqual({ account: 'svc-r64', org: '' });
  });

  it('chon-co-so: phiên có tổ chức thật thì getUserOrgList envelope = token = tổ chức phiên', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r64-co-to-chuc');
    await getUserOrgList({
      userId: 'u-r64',
      userCode: '000000',
      topOrganizeId: '  org-top-r64  ',
      organizeId: 'org-a-r64',
    } as never);
    expect(calls.base.at(-1)?.organizeId).toBe('org-top-r64');
    expect(calls.auth.at(-1)).toEqual({ account: 'svc-r64-co-to-chuc', org: 'org-top-r64' });
  });

  it('switch-org: phiên hiện tại thiếu tổ chức vẫn chuyển theo cơ sở đích', async () => {
    const next = await switchOrgOperator(
      { userId: 'u-r64', userCode: '000000', topOrganizeId: null, organizeId: null } as never,
      'org-b-r64',
    );
    expect(next.organizeId).toBe('org-b-r64');
    expect(next.topOrganizeId).toBe('org-b-r64');
    expect(calls.base.at(-1)).toMatchObject({
      path: '/api/login/SwithOrg',
      organizeId: 'org-b-r64',
    });
  });

  it('tổ chức thật: top bẩn lùi organizeId sạch, envelope = token như vòng 63', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r64-sach');
    await getOrgList({ topOrganizeId: 'org\u200btop', organizeId: '  org-r64  ' });
    expect(calls.base.at(-1)?.organizeId).toBe('org-r64');
    expect(calls.auth.at(-1)).toEqual({ account: 'svc-r64-sach', org: 'org-r64' });
  });
});
