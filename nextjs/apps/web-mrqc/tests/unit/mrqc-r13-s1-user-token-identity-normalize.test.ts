import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { OperatorModel } from '@his-next/shared-types';

/**
 * Vòng 13 S1 (session/auth/token): residual chuẩn hóa danh
 * tính vòng 9–12 — mã tổ chức đường user-token (vòng 12) và
 * tài khoản dịch vụ (vòng 10) đã trim/bỏ trắng, nhưng
 * getUserToken còn gửi Account/UserCode/UserName thô cho
 * AuthCenter và khóa cache/inflight theo dạng thô:
 * - userCode kẹp khoảng trắng/ký tự vô hình hai đầu
 *   ('  acc  ', zero-width/BOM bao quanh) vào thẳng JWT xin
 *   cấp — chuỗi tài khoản đó có thể không khớp tài khoản
 *   thật phía AuthCenter/SQL (khoảng trắng đầu không được
 *   SQL bỏ qua như khoảng trắng cuối), xin token thất bại
 *   hoặc mang danh tính lệch phiên đã xác thực.
 * - Cùng một người viết dạng kẹp và dạng sạch thành hai
 *   khóa cache/inflight khác nhau, hai JWT song song cho
 *   một danh tính (đúng lớp lỗi vòng 9 đã đóng cho khóa
 *   trùng, nay là khóa tách).
 * Nay account/userName chuẩn hóa một luật như tổ chức:
 * bỏ khoảng trắng + ký tự điều khiển/định dạng vô hình ở
 * hai đầu trước khi xin token/khóa cache; trắng toàn bộ
 * vẫn fail-closed (vòng 9), userCode trắng vẫn lùi về
 * userName thật. Nội dung thật giữ nguyên: khoảng trắng
 * giữa tên hiển thị và dấu tiếng Việt không bị đụng,
 * tổ chức rỗng vẫn xin token tổ chức '' như vòng 12.
 */
const calls = vi.hoisted(() => ({
  auth: [] as Array<{ account: string; userCode: string; userName: string; org: string }>,
}));

vi.mock('@his-next/api-client', () => ({
  ApiClient: class {
    async post(
      path: string,
      body: {
        Data: { Account: string; UserCode: string; UserName: string; TopOrganizeId: string };
      },
    ): Promise<{ Token: string }> {
      if (path !== '/api/Auth/GetUserToken') throw new Error(`đường lạ: ${path}`);
      const data = body.Data;
      calls.auth.push({
        account: data.Account,
        userCode: data.UserCode,
        userName: data.UserName,
        org: data.TopOrganizeId,
      });
      const exp = Math.floor(Date.now() / 1000) + 3600;
      const payload = Buffer.from(
        JSON.stringify({ exp, account: data.Account, org: data.TopOrganizeId }),
      ).toString('base64url');
      return { Token: `header.${payload}.sig` };
    }
  },
}));

import { ssoAdminIdentity } from '@/lib/sso-admin';
import { getUserToken } from '@/lib/user-token';

function operator(partial: Partial<OperatorModel>): OperatorModel {
  return partial as OperatorModel;
}

describe('mrqc-r13-s1 account/userName đường user-token chuẩn hóa hai đầu', () => {
  beforeAll(() => {
    vi.stubEnv('AUTHCENTER_URL', 'http://127.0.0.1:8015');
  });

  it('userCode/userName kẹp khoảng trắng + ký tự vô hình: AuthCenter nhận dạng sạch, dạng sạch trúng cùng cache', async () => {
    const before = calls.auth.length;
    const tokenKep = await getUserToken(
      operator({
        userCode: ' \u200b\ufeff acc-r13-a \u200b ',
        userName: '\t Nguyễn Văn A \n',
        topOrganizeId: 'org-r13',
      }),
    );
    expect(calls.auth.at(-1)).toEqual({
      account: 'acc-r13-a',
      userCode: 'acc-r13-a',
      userName: 'Nguyễn Văn A',
      org: 'org-r13',
    });
    // Cùng người viết dạng sạch: trúng cache của dạng kẹp,
    // không xin JWT thứ hai cho cùng một danh tính.
    const tokenSach = await getUserToken(
      operator({ userCode: 'acc-r13-a', userName: 'Nguyễn Văn A', topOrganizeId: 'org-r13' }),
    );
    expect(tokenSach).toBe(tokenKep);
    expect(calls.auth.length).toBe(before + 1);
  });

  it('userCode trắng/vô hình lùi về userName thật đã chuẩn hóa làm account', async () => {
    await getUserToken(
      operator({
        userCode: ' \u200b ',
        userName: '  acc-r13-b  ',
        topOrganizeId: null,
      }),
    );
    expect(calls.auth.at(-1)).toEqual({
      account: 'acc-r13-b',
      userCode: 'acc-r13-b',
      userName: 'acc-r13-b',
      // Thiếu tổ chức vẫn '' như vòng 12, không bịa tổ chức.
      org: '',
    });
  });

  it('cả userCode lẫn userName trắng/vô hình: fail-closed, không chạm AuthCenter', async () => {
    const before = calls.auth.length;
    await expect(
      getUserToken(operator({ userCode: ' \u200b ', userName: '\ufeff\t' })),
    ).rejects.toThrow('thiếu mã người dùng');
    expect(calls.auth.length).toBe(before);
  });

  it('envelope sso-admin cùng danh tính đã chuẩn hóa với JWT; []/false thật giữ nguyên', () => {
    expect(
      ssoAdminIdentity(
        operator({
          userCode: ' \u200b acc-r13-d ',
          userId: '\tuid-r13-d\n',
          staffId: ' staff-r13-d\ufeff',
          topOrganizeId: ' org-r13 ',
          roleIdList: [],
          isRoot: false,
        }),
      ),
    ).toMatchObject({
      userCode: 'acc-r13-d',
      userId: 'uid-r13-d',
      staffId: 'staff-r13-d',
      topOrganizeId: 'org-r13',
      roleIdList: [],
      isRoot: false,
    });
  });

  it('tên hiển thị thật giữ nguyên khoảng trắng giữa và dấu tiếng Việt', async () => {
    await getUserToken(
      operator({
        userCode: 'acc-r13-c',
        userName: 'Trần Thị Bích Ngọc',
        topOrganizeId: 'org-r13',
      }),
    );
    expect(calls.auth.at(-1)?.userName).toBe('Trần Thị Bích Ngọc');
  });
});
