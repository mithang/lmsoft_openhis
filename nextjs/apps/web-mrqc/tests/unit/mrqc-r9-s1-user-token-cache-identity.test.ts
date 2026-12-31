import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 9 S1 (session/auth/operator): khóa cache JWT theo user
 * trong user-token.ts từng là `${userId ?? userCode}@${org}` —
 * không định danh duy nhất người được cấp token:
 * - userId rỗng ('', hợp lệ theo hợp đồng một-trường-thật vòng 7
 *   khi userCode thật, vd bản ghi SSO UserId trống) của hai
 *   người khác nhau cùng tổ chức trùng khóa '@org', người thứ
 *   hai nhận JWT của người thứ nhất và gọi BaseAPI dưới danh
 *   tính người kia.
 * - Cùng userId nhưng userCode đổi/khác, hay dấu '@' nằm trong
 *   userId/userCode/tổ chức, đều có thể trùng khóa.
 * - Account toàn khoảng trắng/ký tự vô hình vẫn truthy nên vẫn
 *   xin token cho tài khoản trắng; ngược lại userCode rỗng +
 *   userName thật bị ném lỗi dù fallback userName đã có.
 * Nay khóa cache là bộ ba đầu vào cấp token thật (account,
 * userName, tổ chức) đóng gói không mơ hồ, account trắng
 * fail-closed trước khi chạm cache/AuthCenter.
 */
const auth = vi.hoisted(() => ({
  calls: [] as Array<Record<string, unknown>>,
}));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    async post(
      _path: string,
      body: { Data: { Account: string; UserName: string; TopOrganizeId: string } },
    ): Promise<{ Token: string }> {
      auth.calls.push(body.Data as unknown as Record<string, unknown>);
      const { Account, UserName, TopOrganizeId } = body.Data;
      // JWT thật có exp xa để cache trúng như production (token
      // không exp chỉ cache dự phòng 60 giây và không bao giờ
      // trúng ngưỡng xin-lại-trước-60-giây, che mất va chạm khóa).
      const payload = Buffer.from(
        JSON.stringify({
          exp: Math.floor(Date.now() / 1000) + 3600,
          account: Account,
          userName: UserName,
          org: TopOrganizeId,
        }),
      ).toString('base64url');
      return { Token: `header.${payload}.sig` };
    }
  },
}));

import { getUserToken } from '@/lib/user-token';

function operator(partial: Partial<OperatorModel>): OperatorModel {
  return partial as OperatorModel;
}

/** Danh tính AuthCenter đã cấp token, đọc từ payload JWT mock. */
function tokenIdentity(token: string): { account: string; userName: string; org: string } {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
}

describe('mrqc-r9-s1 khóa cache JWT theo đúng người được cấp token', () => {
  beforeAll(() => {
    // authClient() đọc env lười ở lần gọi đầu; ApiClient đã mock
    // nên URL này không bao giờ được gọi thật.
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
  });
  it('userId rỗng của hai người khác nhau cùng tổ chức không dùng chung JWT', async () => {
    const before = auth.calls.length;
    const alice = operator({
      userId: '',
      userCode: 'alice-r9',
      userName: 'Alice',
      topOrganizeId: 'org-r9',
      roleIdList: [],
      isRoot: false,
    });
    const bob = operator({
      userId: '',
      userCode: 'bob-r9',
      userName: 'Bob',
      topOrganizeId: 'org-r9',
      roleIdList: [],
      isRoot: false,
    });
    const tokenAlice = await getUserToken(alice);
    const tokenBob = await getUserToken(bob);
    expect(tokenIdentity(tokenAlice)).toMatchObject({ account: 'alice-r9', userName: 'Alice', org: 'org-r9' });
    expect(tokenIdentity(tokenBob)).toMatchObject({ account: 'bob-r9', userName: 'Bob', org: 'org-r9' });
    expect(auth.calls.length).toBe(before + 2);
    // Lặp lại đúng người thì vẫn trúng cache, không xin thừa.
    expect(await getUserToken(alice)).toBe(tokenAlice);
    expect(auth.calls.length).toBe(before + 2);
  });

  it('cùng userId nhưng userCode khác, và dấu @ trong trường, không trùng khóa', async () => {
    const before = auth.calls.length;
    const first = await getUserToken(
      operator({ userId: 'u-r9-same', userCode: 'acc-r9-1', topOrganizeId: 'org-r9b' }),
    );
    const second = await getUserToken(
      operator({ userId: 'u-r9-same', userCode: 'acc-r9-2', topOrganizeId: 'org-r9b' }),
    );
    expect(first).not.toBe(second);

    const atInCode = await getUserToken(
      operator({ userId: null, userCode: 'a-r9@b', topOrganizeId: 'c-r9' }),
    );
    const atInOrg = await getUserToken(
      operator({ userId: null, userCode: 'a-r9', topOrganizeId: 'b@c-r9' }),
    );
    expect(tokenIdentity(atInCode)).toMatchObject({ account: 'a-r9@b', org: 'c-r9' });
    expect(tokenIdentity(atInOrg)).toMatchObject({ account: 'a-r9', org: 'b@c-r9' });
    expect(auth.calls.length).toBe(before + 4);
  });

  it('account trắng/vô hình fail-closed, không chạm AuthCenter', async () => {
    const before = auth.calls.length;
    await expect(
      getUserToken(
        operator({ userId: 'u-r9-blank', userCode: '   ', userName: null, topOrganizeId: 'org-r9' }),
      ),
    ).rejects.toThrow(/thiếu mã người dùng/);
    await expect(
      getUserToken(
        operator({ userId: 'u-r9-blank2', userCode: '\u200b', userName: '  ', topOrganizeId: 'org-r9' }),
      ),
    ).rejects.toThrow(/thiếu mã người dùng/);
    expect(auth.calls.length).toBe(before);
  });

  it('userCode rỗng/null nhưng userName thật vẫn xin được; tổ chức null và rỗng là một', async () => {
    const before = auth.calls.length;
    const token = await getUserToken(
      operator({ userId: 'u-r9-name', userCode: '', userName: 'acc-r9-name', topOrganizeId: null }),
    );
    expect(tokenIdentity(token)).toMatchObject({ account: 'acc-r9-name', org: '' });
    const again = await getUserToken(
      operator({ userId: 'u-r9-name', userCode: null, userName: 'acc-r9-name', topOrganizeId: '' }),
    );
    expect(again).toBe(token);
    expect(auth.calls.length).toBe(before + 1);
  });

  it('xin song song cùng một danh tính vẫn gộp một lần gọi AuthCenter', async () => {
    const before = auth.calls.length;
    const op = operator({
      userId: 'u-r9-parallel',
      userCode: 'acc-r9-parallel',
      topOrganizeId: 'org-r9c',
    });
    const [a, b] = await Promise.all([getUserToken(op), getUserToken(op)]);
    expect(a).toBe(b);
    expect(auth.calls.length).toBe(before + 1);
  });
});
