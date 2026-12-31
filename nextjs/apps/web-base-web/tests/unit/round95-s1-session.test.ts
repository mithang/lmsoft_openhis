import { describe, expect, it } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  rotateSessionId,
  updateSessionOperator,
} from '@/lib/session';

/**
 * Vòng 95 S1 web-base-web, nền 4c8761959 — residual vòng
 * 68/92 S1: biên store phiên chỉ chốt ba khóa bí mật đã
 * biết (token/access_token/accessToken, kể cả biến thể
 * fold vòng 92) nên mọi khóa họ bí mật còn lại đi qua
 * passthrough của OperatorModel nguyên vẹn vào store và
 * getSession trả ra mọi caller: password/userPassword/
 * userSecretkey (đúng hai trường SysUserV cấm lộ),
 * refreshToken/sessionId/cookie/authorization/
 * clientSecret/apiKey/identitySig/identityNonce,
 * kể cả biến thể nhỏ-caps/leet (ᴘassword, passw0rd,
 * sess10nId, c00kie) mà fold vòng 92 đã gấp về cùng họ.
 * Nay snapshot từ chối fail-closed mọi khóa gấp thuộc họ
 * bí mật mang giá trị non-null như token vòng 68, ở cả
 * mint/cập nhật/xoay và không đụng phiên cũ. Ngoại lệ
 * hẹp giữ nguyên: cờ mustChangePassword exact (chứa
 * password nhưng là trạng thái hạn chế), secretaryName
 * (chức danh thật, phần sau secretary vẫn xét),
 * sortKey/rowKey/tokenType, khóa bí mật null/thiếu thật
 * và giá trị thật []/0/false/null của trường thường.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất lib/session.ts + test này, không merge/push,
 * không HO71, không login, không build) → Review (đối
 * chiếu vòng 68/92 S1 và họ bí mật envelope vòng 72/76)
 * → Development (test đỏ trước, sửa tối thiểu fail-closed)
 * → Testing (targeted vitest + hồi quy biên store vòng
 * 67/68/92, tsc heap768 nếu RAM cho phép) → Review (đọc
 * lại diff, tiếng Việt đầy đủ dấu) → Publishing (chỉ
 * commit branch slice, parent tích hợp).
 */
const SECRET_KEYS = [
  'password',
  'userPassword',
  'userSecretkey',
  'refreshToken',
  'sessionId',
  'cookie',
  'authorization',
  'clientSecret',
  'apiKey',
  'privateKey',
  'identitySig',
  'identityNonce',
  'csrfToken',
  'jwt',
  'passwd',
  'matKhau',
  // Biến thể fold vòng 92: nhỏ-caps/leet vẫn cùng họ bí mật.
  '\u1d18assword',
  'passw0rd',
  'sess10nId',
  'c00kie',
  'refresh\u1d1boken',
  'secretaryToken',
];

describe('vòng 95 S1 — họ bí mật passthrough không vào store phiên', () => {
  it('mint từ chối mọi khóa họ bí mật non-null, kể cả biến thể fold', () => {
    for (const key of SECRET_KEYS) {
      expect(
        () => createSession({ userId: 'u-95', [key]: 'bi-mat' } as never),
        key,
      ).toThrow();
    }
    // Giá trị rỗng/0/false cũng là lệch spec như token vòng 68.
    expect(() =>
      createSession({ userId: 'u-95', refreshToken: '' } as never),
    ).toThrow();
    expect(() =>
      createSession({ userId: 'u-95', userSecretkey: 0 } as never),
    ).toThrow();
  });

  it('cập nhật/xoay mang khóa bí mật bị từ chối, phiên cũ nguyên vẹn', () => {
    const session = createSession({
      userId: 'u-95',
      userCode: 'NV95',
      mustChangePassword: false,
    } as never);
    expect(
      updateSessionOperator(session.id, {
        userId: 'u-95',
        userPassword: 'bi-mat',
      } as never),
    ).toBe(false);
    expect(
      rotateSessionId(session.id, {
        userId: 'u-95',
        identitySig: 'gia',
      } as never),
    ).toBeNull();
    const stored = getSession(session.id) as Record<string, unknown> | null;
    expect(stored?.userCode).toBe('NV95');
    expect(stored).not.toHaveProperty('userPassword');
    expect(stored).not.toHaveProperty('identitySig');
    destroySession(session.id);
  });

  it('ngoại lệ hẹp và giá trị thật []/0/false/null giữ nguyên', () => {
    const session = createSession({
      userId: 'u-95',
      mustChangePassword: true,
      secretaryName: 'Thư ký',
      sortKey: 'px',
      rowKey: 'r1',
      tokenType: 'Bearer',
      token: null,
      refreshToken: null,
      identitySignature: 'ghi-chu',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    } as never);
    const stored = getSession(session.id) as Record<string, unknown> | null;
    expect(stored).toMatchObject({
      mustChangePassword: true,
      secretaryName: 'Thư ký',
      sortKey: 'px',
      rowKey: 'r1',
      tokenType: 'Bearer',
      token: null,
      refreshToken: null,
      identitySignature: 'ghi-chu',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    });
    destroySession(session.id);
  });
});
