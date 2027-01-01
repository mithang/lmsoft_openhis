import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSession,
  getSession,
  refreshSessionCookieHeader,
} from '@/lib/session';
import { validateSsoToken } from '@/lib/sso-adopt';

/**
 * Vòng 7 S1 (session/auth): createSession vòng 2 chỉ chặn operator
 * không phải object — operator rỗng/trắng danh tính ({}, userId/
 * userCode null, toàn khoảng trắng/ký tự vô hình, sai kiểu số) vẫn
 * mint được phiên, getSession trả object truthy nên requireOperator/
 * requireApiOperator cho qua dù không có danh tính thật nào. Chuỗi
 * thật: CheckPwd trả id toàn khoảng trắng (login route chỉ kiểm
 * !user.id) hoặc bản ghi Redis SSO có UserId=' ' (validateSsoToken
 * chỉ kiểm falsy) đều thành phiên đăng nhập không danh tính, và
 * validateSsoToken còn refresh TTL Redis cho bản ghi trắng đó.
 * Mẫu web-base-web vòng 27/60/85: danh tính thật là ít nhất một
 * trong userId/userCode là chuỗi không trắng (kể cả ký tự vô hình),
 * trường danh tính có mặt phải đúng kiểu chuỗi hoặc null/thiếu;
 * chốt ở mint VÀ kiểm lại ở đọc (record bị sửa mất danh tính sau
 * mint phải chết, không trượt tiếp). Giá trị thật []/0/null/false
 * ở trường khác giữ nguyên.
 */
describe('mrqc-r7-s1 danh tính phiên fail-closed', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function setup(): void {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
  }

  it('operator rỗng/null/trắng danh tính không mint được phiên', () => {
    setup();
    const blank = [
      {},
      { userId: null, userCode: null },
      { userId: '', userCode: '' },
      { userId: '   ', userCode: '\t\n' },
      // Toàn ký tự vô hình (zero-width space, BOM, soft hyphen)
      // không phải danh tính thật.
      { userId: '\u200b\ufeff', userCode: '\u00ad' },
      { userName: 'Không danh tính', topOrganizeId: 'org' },
    ];
    for (const operator of blank) {
      expect(() => createSession(operator as never)).toThrow();
    }
  });

  it('trường danh tính sai kiểu bị chặn kể cả khi trường còn lại thật', () => {
    setup();
    const wrongType = [
      { userId: 0 },
      { userId: 123, userCode: '000000' },
      { userId: 'u1', userCode: ['000000'] },
      { userId: { id: 'u1' }, userCode: '000000' },
      { userId: false, userCode: '000000' },
    ];
    for (const operator of wrongType) {
      expect(() => createSession(operator as never)).toThrow();
    }
  });

  it('một trường danh tính thật là đủ, []/null/false thật giữ nguyên', () => {
    setup();
    const onlyId = createSession({ userId: 'u-r7s1' });
    expect(getSession(onlyId.id)?.userId).toBe('u-r7s1');

    const onlyCode = createSession({
      userId: null,
      userCode: '0',
      isHospAdministrator: false,
      isAdministrator: false,
      isRoot: false,
      roleIdList: [],
      roleCodeList: [],
      yfbmCodeList: [],
      departmentCode: null,
    });
    const operator = getSession(onlyCode.id);
    expect(operator?.userCode).toBe('0');
    expect(operator?.userId).toBeNull();
    expect(operator?.isHospAdministrator).toBe(false);
    expect(operator?.isRoot).toBe(false);
    expect(operator?.roleIdList).toEqual([]);
    expect(operator?.departmentCode).toBeNull();
  });

  it('record mất danh tính sau mint chết ở đọc, không gia hạn cookie', () => {
    setup();
    const operator = { userId: 'u-r7s1-mutate', userCode: '000000' };
    const s = createSession(operator);
    expect(getSession(s.id)?.userCode).toBe('000000');
    // Tham chiếu operator dùng chung bị sửa mất danh tính (caller
    // giữ object gốc) — phiên không còn chứng minh được là ai.
    operator.userId = '   ';
    operator.userCode = '';
    expect(getSession(s.id)).toBeNull();
    expect(refreshSessionCookieHeader(s.id)).toBeNull();
    // Đã bị xóa khỏi store: khôi phục object gốc cũng không hồi sinh.
    operator.userId = 'u-r7s1-mutate';
    operator.userCode = '000000';
    expect(getSession(s.id)).toBeNull();
  });

  it('validateSsoToken từ chối bản ghi Redis trắng danh tính, không refresh TTL', async () => {
    setup();
    const expire = vi.fn(async () => 1);
    const blankClient = {
      get: async () =>
        JSON.stringify({ UserId: '   ', UserCode: '\u200b', TopOrganizeId: 'org' }),
      expire,
    };
    expect(await validateSsoToken('22222222-3333-4444-8555-666666666666', blankClient)).toBeNull();
    expect(expire).not.toHaveBeenCalled();

    const realClient = {
      get: async () =>
        JSON.stringify({
          UserId: null,
          UserCode: '000000',
          IsHospAdministrator: false,
          RoleIdList: [],
          TopOrganizeId: 'org',
        }),
      expire,
    };
    const operator = await validateSsoToken('22222222-3333-4444-8555-666666666666', realClient);
    expect(operator?.userCode).toBe('000000');
    expect(operator?.isHospAdministrator).toBe(false);
    expect(operator?.roleIdList).toEqual([]);
    expect(expire).toHaveBeenCalledTimes(1);
  });
});
