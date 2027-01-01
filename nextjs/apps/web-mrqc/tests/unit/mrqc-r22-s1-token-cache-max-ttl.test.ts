import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * Vòng 22 S1 (session/auth/token): residual vòng 10 — vòng 10
 * chặn exp không hữu hạn (Infinity) bị cache vĩnh viễn, nhưng
 * exp hữu hạn mà xa bất thường (vd năm 2100, do AuthCenter cấu
 * hình lệch/token malformed) vẫn vào thẳng expiresAtMs. JWT
 * như vậy nằm trong cache user/dịch vụ gần như vĩnh viễn:
 * token đã thu hồi, tài khoản đã khóa/đổi quyền, hay tổ chức đã
 * đổi vẫn được dùng lại qua nhiều phiên đăng nhập, không bao
 * giờ xin lại dù TTL cấp thật của AuthCenter là 1 giờ.
 *
 * Nay trần tuổi cache là 1 giờ (đúng TTL đã verify): exp xa
 * hơn chỉ được cache tới trần rồi xin lại, exp trong trần giữ
 * nguyên hành vi cũ (trúng cache, xin lại trước hạn 60 giây).
 * decodeJwtExp vẫn đọc đúng exp gốc — chốt nằm ở tuổi cache,
 * không sửa ngữ nghĩa hàm đọc hạn vòng 10.
 */
const auth = vi.hoisted(() => ({
  calls: [] as Array<{ path: string; account: string | null; org: string | null }>,
  seq: 0,
}));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    async post(
      path: string,
      body: {
        Data: string | { Account: string; TopOrganizeId: string };
      },
    ): Promise<{ Token: string }> {
      const isUserToken = typeof body.Data === 'object';
      const account = isUserToken
        ? (body.Data as { Account: string }).Account
        : null;
      const org = isUserToken
        ? (body.Data as { TopOrganizeId: string }).TopOrganizeId
        : null;
      auth.calls.push({ path, account, org });
      auth.seq += 1;
      // Tài khoản/tổ chức đánh dấu exp xa bất thường: +10 năm.
      // Còn lại exp chuẩn 1 giờ như AuthCenter cấp thật.
      const farFuture =
        (account ?? '').includes('exp-xa') || (org ?? '').includes('exp-xa');
      const exp =
        Math.floor(Date.now() / 1000) +
        (farFuture ? 10 * 365 * 24 * 3600 : 3600);
      const payload = Buffer.from(
        JSON.stringify({ exp, account, org, seq: auth.seq }),
      ).toString('base64url');
      return { Token: `header.${payload}.sig` };
    }
  },
}));

import { getServiceToken, getUserToken } from '@/lib/user-token';
import type { OperatorModel } from '@his-next/shared-types';

function operator(userCode: string): OperatorModel {
  const partial: Partial<OperatorModel> = {
    userId: `id-${userCode}`,
    userCode,
    userName: userCode,
    topOrganizeId: 'org-r22',
    organizeId: 'org-r22',
  };
  return partial as OperatorModel;
}

describe('mrqc-r22-s1 trần tuổi cache JWT theo user/dịch vụ', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
  });

  it('exp xa bất thường không giữ JWT user trong cache quá 1 giờ', async () => {
    const op = operator('acc-r22-exp-xa');
    const before = auth.calls.length;
    const first = await getUserToken(op);
    // Trong trần cache vẫn trúng, không xin lại thừa.
    expect(await getUserToken(op)).toBe(first);
    expect(auth.calls.length).toBe(before + 1);

    // Qua trần 1 giờ (kể cả ngưỡng xin lại trước 60 giây) phải
    // xin token mới thay vì dùng lại JWT exp năm xa mãi mãi.
    const realNow = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(realNow + 61 * 60 * 1000);
    const second = await getUserToken(op);
    expect(second).not.toBe(first);
    expect(auth.calls.length).toBe(before + 2);
  });

  it('exp xa bất thường không giữ JWT dịch vụ trong cache quá 1 giờ', async () => {
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-r22');
    const before = auth.calls.length;
    const first = await getServiceToken('org-r22-exp-xa');
    expect(await getServiceToken('org-r22-exp-xa')).toBe(first);
    expect(auth.calls.length).toBe(before + 1);

    const realNow = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(realNow + 61 * 60 * 1000);
    const second = await getServiceToken('org-r22-exp-xa');
    expect(second).not.toBe(first);
    expect(auth.calls.length).toBe(before + 2);
  });

  it('exp chuẩn 1 giờ giữ nguyên: trúng cache trong hạn, xin lại khi sắp hết hạn', async () => {
    const op = operator('acc-r22-chuan');
    const before = auth.calls.length;
    const first = await getUserToken(op);
    expect(await getUserToken(op)).toBe(first);
    expect(auth.calls.length).toBe(before + 1);

    // Còn 30 giây tới exp thật: ngưỡng xin lại trước 60 giây
    // của vòng 10 vẫn buộc xin token mới như cũ.
    const realNow = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(realNow + 59.5 * 60 * 1000);
    const second = await getUserToken(op);
    expect(second).not.toBe(first);
    expect(auth.calls.length).toBe(before + 2);
  });
});
