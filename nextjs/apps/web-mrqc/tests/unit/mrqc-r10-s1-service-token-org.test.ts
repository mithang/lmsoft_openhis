import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 10 S1 (session/auth/token): residual vòng 9 —
 * getServiceToken chỉ có MỘT ô cache + MỘT inflight dùng chung,
 * không phân theo organizeId. Token dịch vụ xin cho tổ chức A
 * (GetUserToken mang TopOrganizeId=A) bị trả tiếp cho tổ chức B
 * tới khi hết hạn, và hai lần xin song song khác tổ chức gộp
 * thành một JWT của tổ chức xin trước — trang chủ tổ chức này
 * gọi BaseAPI dưới danh tính tổ chức kia. Đổi SVC_NEXTJS_ACCOUNT
 * cũng không thoát được cache cũ. Nay khóa cache/inflight là
 * đúng đầu vào cấp token: (tài khoản dịch vụ, tổ chức) cho
 * GetUserToken; app-token (GetAppToken không mang tổ chức) vẫn
 * một ô dùng chung mọi tổ chức như đầu vào cấp thật.
 *
 * Lỗi thật thứ hai cùng file: decodeJwtExp nhận exp không hữu
 * hạn (payload JSON `1e999` parse thành Infinity) nên
 * expiresAtMs = Infinity và token malformed bị cache vĩnh
 * viễn, không bao giờ xin lại dù JWT thật đã hết hạn. Nay exp
 * không hữu hạn/không dương coi như không đọc được hạn
 * (fail-closed về cache dự phòng 60 giây, không trúng ngưỡng
 * dùng lại nên lần gọi sau xin token mới).
 */
const auth = vi.hoisted(() => ({
  calls: [] as Array<{ path: string; account: string | null; org: string | null }>,
}));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    async post(
      path: string,
      body: {
        Data:
          | string
          | { Account: string; TopOrganizeId: string };
      },
    ): Promise<{ Token: string }> {
      const isUserToken = typeof body.Data === 'object';
      const account = isUserToken ? (body.Data as { Account: string }).Account : null;
      const org = isUserToken
        ? (body.Data as { TopOrganizeId: string }).TopOrganizeId
        : null;
      auth.calls.push({ path, account, org });
      // Trễ nhỏ để hai lần xin song song thật sự chồng inflight.
      await new Promise((resolve) => setTimeout(resolve, 10));
      const exp = Math.floor(Date.now() / 1000) + 3600;
      // Tổ chức đánh dấu exp hỏng: payload thô 1e999 -> Infinity.
      const payload =
        org === 'org-r10-exp-hong'
          ? Buffer.from(
              `{"exp":1e999,"account":${JSON.stringify(account)},"org":${JSON.stringify(org)}}`,
            ).toString('base64url')
          : Buffer.from(JSON.stringify({ exp, account, org })).toString('base64url');
      return { Token: `header.${payload}.sig` };
    }
  },
}));

import { decodeJwtExp, getServiceToken } from '@/lib/user-token';

/** Danh tính AuthCenter đã cấp token, đọc từ payload JWT mock. */
function tokenIdentity(token: string): { account: string | null; org: string | null } {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
}

describe('mrqc-r10-s1 token dịch vụ phân theo tổ chức', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
  });

  it('hai tổ chức khác nhau không dùng chung JWT; lặp lại đúng tổ chức vẫn trúng cache', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r10');
    const before = auth.calls.length;
    const tokenA = await getServiceToken('org-r10-a');
    const tokenB = await getServiceToken('org-r10-b');
    expect(tokenIdentity(tokenA)).toMatchObject({ account: 'svc-r10', org: 'org-r10-a' });
    expect(tokenIdentity(tokenB)).toMatchObject({ account: 'svc-r10', org: 'org-r10-b' });
    expect(auth.calls.length).toBe(before + 2);
    expect(await getServiceToken('org-r10-a')).toBe(tokenA);
    // Khoảng trắng quanh mã tổ chức là cùng một đầu vào cấp thật.
    expect(await getServiceToken('  org-r10-b  ')).toBe(tokenB);
    expect(auth.calls.length).toBe(before + 2);
  });

  it('xin song song khác tổ chức không gộp inflight; cùng tổ chức vẫn gộp một lần gọi', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r10');
    const before = auth.calls.length;
    const [tokenC, tokenD] = await Promise.all([
      getServiceToken('org-r10-c'),
      getServiceToken('org-r10-d'),
    ]);
    expect(tokenIdentity(tokenC)).toMatchObject({ org: 'org-r10-c' });
    expect(tokenIdentity(tokenD)).toMatchObject({ org: 'org-r10-d' });
    expect(auth.calls.length).toBe(before + 2);

    const [first, second] = await Promise.all([
      getServiceToken('org-r10-e'),
      getServiceToken('org-r10-e'),
    ]);
    expect(first).toBe(second);
    expect(auth.calls.length).toBe(before + 3);
  });

  it('đổi tài khoản dịch vụ là đầu vào cấp khác, không nhận JWT của tài khoản cũ', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r10-cu');
    const tokenOld = await getServiceToken('org-r10-f');
    expect(tokenIdentity(tokenOld)).toMatchObject({ account: 'svc-r10-cu', org: 'org-r10-f' });
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r10-moi');
    const before = auth.calls.length;
    const tokenNew = await getServiceToken('org-r10-f');
    expect(tokenIdentity(tokenNew)).toMatchObject({ account: 'svc-r10-moi', org: 'org-r10-f' });
    expect(auth.calls.length).toBe(before + 1);
  });

  it('tổ chức null/rỗng/trắng là một; app-token không mang tổ chức nên dùng chung mọi tổ chức', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r10');
    const before = auth.calls.length;
    const tokenEmpty = await getServiceToken(null);
    expect(tokenIdentity(tokenEmpty)).toMatchObject({ account: 'svc-r10', org: '' });
    expect(await getServiceToken('')).toBe(tokenEmpty);
    expect(await getServiceToken('   ')).toBe(tokenEmpty);
    expect(await getServiceToken(undefined)).toBe(tokenEmpty);
    expect(auth.calls.length).toBe(before + 1);

    // Bỏ tài khoản dịch vụ: GetAppToken không có tổ chức trong
    // đầu vào, một JWT app dùng chung là đúng — nhưng phải là
    // JWT app mới, không phải JWT user của nhánh trên.
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', '');
    const appBefore = auth.calls.length;
    const appToken = await getServiceToken('org-r10-g');
    expect(tokenIdentity(appToken)).toMatchObject({ account: null, org: null });
    expect(await getServiceToken('org-r10-h')).toBe(appToken);
    expect(auth.calls.length).toBe(appBefore + 1);
    expect(auth.calls[appBefore].path).toBe('/api/Auth/GetAppToken');
  });

  it('exp không hữu hạn/không dương không được cache vĩnh viễn', async () => {
    const payload = (raw: string) =>
      `header.${Buffer.from(raw).toString('base64url')}.sig`;
    expect(decodeJwtExp(payload('{"exp":1e999}'))).toBeNull();
    expect(decodeJwtExp(payload('{"exp":0}'))).toBeNull();
    expect(decodeJwtExp(payload('{"exp":-5}'))).toBeNull();
    expect(decodeJwtExp(payload('{"exp":1893456000}'))).toBe(1893456000);

    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r10');
    const before = auth.calls.length;
    await getServiceToken('org-r10-exp-hong');
    // Hạn không đọc được -> cache dự phòng 60 giây không trúng
    // ngưỡng dùng lại, lần gọi sau phải xin token mới thay vì
    // giữ JWT malformed mãi mãi.
    await getServiceToken('org-r10-exp-hong');
    expect(auth.calls.length).toBe(before + 2);
  });
});
