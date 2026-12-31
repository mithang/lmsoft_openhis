import { describe, expect, it } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  rotateSessionId,
  updateSessionOperator,
} from '@/lib/session';

/**
 * Vòng 96 S1 web-base-web, nền 82a4ba286 — residual vòng
 * 95 S1: chốt họ bí mật ở biên store chỉ xét khóa cấp cao
 * nhất của operator, nên khóa bí mật lồng trong object/mảng
 * passthrough ({profile:{password}}, {items:[{refreshToken}]},
 * biến thể fold passw0rd lồng sâu) vẫn vào store nguyên vẹn
 * và getSession trả ra mọi caller, đúng bề mặt rò vòng 95
 * vừa đóng ở cấp cao nhất. Nay quét đệ quy mọi object/mảng
 * lồng (chống vòng lặp tham chiếu, kẹp độ sâu fail-closed)
 * và từ chối khóa họ bí mật non-null ở bất kỳ cấp nào, ở cả
 * mint/cập nhật/xoay, không đụng phiên cũ. Ngoại lệ hẹp giữ
 * nguyên ở mọi cấp: cờ mustChangePassword, tokenType,
 * secretaryName, khóa bí mật null/thiếu thật và giá trị thật
 * []/0/false/null của trường thường lồng nhau.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất lib/session.ts + test này, không merge/push, không
 * HO71, không login, không build) → Review (đối chiếu vòng
 * 68/92/95 S1) → Development (test đỏ trước, sửa tối thiểu
 * fail-closed) → Testing (targeted vitest + hồi quy biên
 * store vòng 67/68/92/95, tsc heap thấp nếu RAM cho phép)
 * → Review (đọc lại diff, tiếng Việt đầy đủ dấu) →
 * Publishing (chỉ commit branch slice, parent tích hợp).
 */
describe('vòng 96 S1 — khóa bí mật lồng nhau không vào store phiên', () => {
  it('mint từ chối khóa bí mật lồng trong object/mảng, kể cả biến thể fold', () => {
    const cases: Array<Record<string, unknown>> = [
      { profile: { password: 'bi-mat' } },
      { profile: { userSecretkey: 'bi-mat' } },
      { items: [{ refreshToken: 'bi-mat' }] },
      { a: { b: { c: { passw0rd: 'bi-mat' } } } },
      { a: [[[{ sessionId: 'bi-mat' }]]] },
      { profile: { identitySig: '' } },
      { profile: { apiKey: 0 } },
    ];
    for (const extra of cases) {
      expect(
        () => createSession({ userId: 'u-96', ...extra } as never),
        JSON.stringify(extra),
      ).toThrow();
    }
  });

  it('cập nhật/xoay mang khóa bí mật lồng bị từ chối, phiên cũ nguyên vẹn', () => {
    const session = createSession({
      userId: 'u-96',
      userCode: 'NV96',
      profile: { displayName: 'Nhân viên 96' },
    } as never);
    expect(
      updateSessionOperator(session.id, {
        userId: 'u-96',
        profile: { cookie: 'bi-mat' },
      } as never),
    ).toBe(false);
    expect(
      rotateSessionId(session.id, {
        userId: 'u-96',
        items: [{ authorization: 'Bearer bi-mat' }],
      } as never),
    ).toBeNull();
    const stored = getSession(session.id) as Record<string, unknown> | null;
    expect(stored?.userCode).toBe('NV96');
    expect(stored?.profile).toEqual({ displayName: 'Nhân viên 96' });
    destroySession(session.id);
  });

  it('vòng lặp tham chiếu không treo chốt: có bí mật thì từ chối, không thì qua', () => {
    const cyclicSecret: Record<string, unknown> = { name: 'x' };
    cyclicSecret.self = cyclicSecret;
    cyclicSecret.password = 'bi-mat';
    expect(() =>
      createSession({ userId: 'u-96', profile: cyclicSecret } as never),
    ).toThrow();

    const cyclicClean: Record<string, unknown> = { name: 'x', items: [] };
    cyclicClean.self = cyclicClean;
    const session = createSession({
      userId: 'u-96',
      profile: cyclicClean,
    } as never);
    expect(getSession(session.id)?.userId).toBe('u-96');
    destroySession(session.id);
  });

  it('ngoại lệ hẹp và giá trị thật []/0/false/null lồng nhau giữ nguyên', () => {
    const session = createSession({
      userId: 'u-96',
      profile: {
        mustChangePassword: true,
        tokenType: 'Bearer',
        secretaryName: 'Thư ký',
        refreshToken: null,
        items: [],
        checkstate: 0,
        active: false,
        note: null,
        nested: { identitySignature: 'ghi-chu', rows: [{ sortKey: 'px' }] },
      },
    } as never);
    const stored = getSession(session.id) as Record<string, unknown> | null;
    expect(stored?.profile).toEqual({
      mustChangePassword: true,
      tokenType: 'Bearer',
      secretaryName: 'Thư ký',
      refreshToken: null,
      items: [],
      checkstate: 0,
      active: false,
      note: null,
      nested: { identitySignature: 'ghi-chu', rows: [{ sortKey: 'px' }] },
    });
    destroySession(session.id);
  });
});
