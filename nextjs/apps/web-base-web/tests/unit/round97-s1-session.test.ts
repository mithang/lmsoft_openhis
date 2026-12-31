import { describe, expect, it } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  rotateSessionId,
  updateSessionOperator,
} from '@/lib/session';

/**
 * Vòng 97 S1 web-base-web, nền 11b81516f — residual vòng
 * 96 S1: quét đệ quy khóa bí mật lồng nhau chỉ xét
 * Object.entries (khóa chuỗi liệt kê được của object
 * thường) và bỏ qua khóa của mảng, trong khi bản sao
 * operator nông giữ nguyên tham chiếu lồng nhau. Khóa bí
 * mật không liệt kê được, khóa Symbol, khóa kế thừa từ
 * prototype, thuộc tính tùy biến trên mảng lồng và mục
 * trong Map/Set vì thế vẫn vào store nguyên vẹn và
 * getSession trả ra mọi caller, đúng bề mặt rò vòng
 * 95/96 vừa đóng. Nay quét mọi khóa riêng/kế thừa
 * (chuỗi + Symbol) của mọi object/mảng/hàm lồng và mục
 * Map/Set, từ chối khóa họ bí mật non-null ở bất kỳ
 * dạng chứa nào, ở cả mint/cập nhật/xoay, không đụng
 * phiên cũ. Ngoại lệ hẹp giữ nguyên ở mọi dạng chứa:
 * cờ mustChangePassword, tokenType, secretaryName, khóa
 * bí mật null/thiếu thật và giá trị thật []/0/false/null
 * của trường thường.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi
 * duy nhất lib/session.ts + test này, không merge/push,
 * không HO71, không login, không build) → Review (đối
 * chiếu vòng 95/96 S1) → Development (test đỏ trước,
 * sửa tối thiểu fail-closed) → Testing (targeted vitest
 * + hồi quy biên store vòng 92/95/96, tsc heap thấp nếu
 * RAM cho phép) → Review (đọc lại diff, tiếng Việt đầy
 * đủ dấu) → Publishing (chỉ commit branch slice, parent
 * tích hợp).
 */
describe('vòng 97 S1 — khóa bí mật ẩn khỏi Object.entries không vào store phiên', () => {
  it('mint từ chối khóa bí mật không liệt kê/Symbol/kế thừa/trên mảng/Map/Set', () => {
    const nonEnumerable: Record<string, unknown> = { displayName: 'Nhân viên' };
    Object.defineProperty(nonEnumerable, 'password', {
      value: 'bi-mat',
      enumerable: false,
    });
    const symbolKeyed: Record<PropertyKey, unknown> = {
      displayName: 'Nhân viên',
      [Symbol('refreshToken')]: 'bi-mat',
    };
    const inherited = Object.create({ cookie: 'bi-mat' }) as Record<
      string,
      unknown
    >;
    inherited.displayName = 'Nhân viên';
    const arrayWithSecret: unknown[] & { sessionId?: string } = [
      { displayName: 'Nhân viên' },
    ];
    arrayWithSecret.sessionId = 'bi-mat';
    const cases: Array<Record<string, unknown>> = [
      { profile: nonEnumerable },
      { profile: symbolKeyed },
      { profile: inherited },
      { profile: { items: arrayWithSecret } },
      { profile: new Map([['authorization', 'Bearer bi-mat']]) },
      { profile: new Map([['nested', { apiKey: 'bi-mat' }]]) },
      { profile: new Set([{ clientSecret: 'bi-mat' }]) },
      { profile: new WeakMap([[{ id: 1 }, { password: 'bi-mat' }]]) },
      { profile: { passw0rd: 'bi-mat' } },
    ];
    for (const extra of cases) {
      expect(
        () => createSession({ userId: 'u-97', ...extra } as never),
        Object.keys(extra).join(','),
      ).toThrow();
    }
  });

  it('cập nhật/xoay mang khóa bí mật ẩn bị từ chối, phiên cũ nguyên vẹn', () => {
    const session = createSession({
      userId: 'u-97',
      userCode: 'NV97',
      profile: { displayName: 'Nhân viên 97' },
    } as never);
    const hidden: Record<string, unknown> = {};
    Object.defineProperty(hidden, 'identitySig', {
      value: 'bi-mat',
      enumerable: false,
    });
    expect(
      updateSessionOperator(session.id, {
        userId: 'u-97',
        profile: hidden,
      } as never),
    ).toBe(false);
    expect(
      rotateSessionId(session.id, {
        userId: 'u-97',
        profile: new Map([['password', 'bi-mat']]),
      } as never),
    ).toBeNull();
    const stored = getSession(session.id) as Record<string, unknown> | null;
    expect(stored?.userCode).toBe('NV97');
    expect(stored?.profile).toEqual({ displayName: 'Nhân viên 97' });
    destroySession(session.id);
  });

  it('ngoại lệ hẹp và giá trị thật []/0/false/null ở mọi dạng chứa giữ nguyên', () => {
    const profile: Record<string, unknown> = {
      tokenType: 'Bearer',
      secretaryName: 'Thư ký',
      refreshToken: null,
      items: [],
      checkstate: 0,
      active: false,
      note: null,
      lookup: new Map<string, unknown>([
        ['mustChangePassword', true],
        ['password', null],
        ['rows', []],
        ['sortKey', 'px'],
      ]),
      tags: new Set([0, false, null, { identitySignature: 'ghi-chu' }]),
    };
    Object.defineProperty(profile, 'mustChangePassword', {
      value: true,
      enumerable: false,
    });
    const session = createSession({ userId: 'u-97', profile } as never);
    const stored = getSession(session.id) as Record<string, unknown> | null;
    const storedProfile = stored?.profile as Record<string, unknown>;
    expect(storedProfile.tokenType).toBe('Bearer');
    expect(storedProfile.secretaryName).toBe('Thư ký');
    expect(storedProfile.refreshToken).toBeNull();
    expect(storedProfile.items).toEqual([]);
    expect(storedProfile.checkstate).toBe(0);
    expect(storedProfile.active).toBe(false);
    expect(storedProfile.note).toBeNull();
    destroySession(session.id);
  });
});
