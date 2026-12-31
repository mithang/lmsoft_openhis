import { describe, expect, it } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  rotateSessionId,
  updateSessionOperator,
} from '@/lib/session';

/**
 * Vòng 98 S1 web-base-web, nền 9289ead0b — residual vòng
 * 63/95–97 S1: bản chụp operator chỉ sao chép nông nên
 * object/mảng/Map/Set lồng nhau trong passthrough vẫn dùng
 * chung tham chiếu với caller. Chốt khóa bí mật vòng 95–97
 * chỉ xét giá trị tại thời điểm mint/cập nhật/xoay, nên
 * sửa object lồng sau khi mint (gán password, Map.set
 * authorization) tiêm thẳng bí mật vào store và getSession
 * trả ra mọi caller; ngược lại caller sửa bản getSession
 * trả ra cũng sửa luôn record trong store cho caller sau.
 * Getter lồng cũng vậy: lần đọc khi quét trả null sạch,
 * lần đọc sau trả bí mật thật trên cùng tham chiếu đã lưu.
 * Nay bản chụp phải chụp sâu đúng một lần (materialize
 * object/mảng/Map/Set lồng thành bản sao dữ liệu riêng,
 * vòng lặp tham chiếu giữ nguyên hình) để store cách ly
 * khỏi caller ở cả hai chiều; hàm và vật chứa mờ không
 * chụp/chứng minh sạch được (Promise/WeakRef/Headers)
 * fail-closed như WeakMap/WeakSet vòng 97. Ngoại lệ hẹp
 * vòng 95, giá trị thật []/0/false/null, vòng lặp sạch và
 * Map/Set sạch giữ nguyên.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất lib/session.ts + test này, không merge/push, không
 * HO71, không login, không build) → Review (đối chiếu vòng
 * 63/95–97 S1) → Development (test đỏ trước, sửa tối thiểu
 * fail-closed) → Testing (targeted vitest + hồi quy biên
 * store vòng 63/72/92/95–97, tsc nếu RAM cho phép) →
 * Review (đọc lại diff, tiếng Việt đầy đủ dấu) →
 * Publishing (chỉ commit branch slice, parent tích hợp).
 */
describe('vòng 98 S1 — bản chụp phiên cách ly sâu khỏi caller', () => {
  it('sửa object/Map lồng sau mint không tiêm được bí mật vào store', () => {
    const profile: Record<string, unknown> = {
      displayName: 'Nhân viên 98',
      lookup: new Map<string, unknown>([['sortKey', 'px']]),
      tags: new Set<unknown>([{ label: 'ca sáng' }]),
    };
    const session = createSession({ userId: 'u-98', profile } as never);
    profile.password = 'bi-mat';
    (profile.lookup as Map<string, unknown>).set(
      'authorization',
      'Bearer bi-mat',
    );
    const stored = getSession(session.id) as Record<string, unknown> | null;
    const storedProfile = stored?.profile as Record<string, unknown>;
    expect(storedProfile.displayName).toBe('Nhân viên 98');
    expect(storedProfile.password).toBeUndefined();
    expect(
      (storedProfile.lookup as Map<string, unknown>).get('authorization'),
    ).toBeUndefined();
    expect(
      (storedProfile.lookup as Map<string, unknown>).get('sortKey'),
    ).toBe('px');
    destroySession(session.id);
  });

  it('sửa bản getSession trả ra không sửa record trong store', () => {
    const session = createSession({
      userId: 'u-98',
      profile: { displayName: 'Nhân viên 98', items: [{ label: 'gốc' }] },
    } as never);
    const first = getSession(session.id) as Record<string, unknown> | null;
    const firstProfile = first?.profile as Record<string, unknown>;
    firstProfile.password = 'bi-mat';
    (firstProfile.items as Array<Record<string, unknown>>)[0].label =
      'đã sửa';
    const second = getSession(session.id) as Record<string, unknown> | null;
    const secondProfile = second?.profile as Record<string, unknown>;
    expect(secondProfile.password).toBeUndefined();
    expect(
      (secondProfile.items as Array<Record<string, unknown>>)[0].label,
    ).toBe('gốc');
    destroySession(session.id);
  });

  it('getter lồng đổi giá trị sau lần quét không lộ bí mật qua store', () => {
    let reads = 0;
    const profile: Record<string, unknown> = { displayName: 'Nhân viên 98' };
    Object.defineProperty(profile, 'password', {
      enumerable: true,
      get() {
        reads += 1;
        return reads === 1 ? null : 'bi-mat';
      },
    });
    const session = createSession({ userId: 'u-98', profile } as never);
    const stored = getSession(session.id) as Record<string, unknown> | null;
    const storedProfile = stored?.profile as Record<string, unknown>;
    expect(storedProfile.password ?? null).toBeNull();
    destroySession(session.id);
  });

  it('cập nhật/xoay cũng cách ly sâu, vật chứa mờ bị từ chối', () => {
    const session = createSession({
      userId: 'u-98',
      userCode: 'NV98',
      profile: { displayName: 'Nhân viên 98' },
    } as never);
    const nextProfile: Record<string, unknown> = {
      displayName: 'Nhân viên 98 mới',
    };
    expect(
      updateSessionOperator(session.id, {
        userId: 'u-98',
        profile: nextProfile,
      } as never),
    ).toBe(true);
    nextProfile.cookie = 'bi-mat';
    let stored = getSession(session.id) as Record<string, unknown> | null;
    expect(
      (stored?.profile as Record<string, unknown>).cookie,
    ).toBeUndefined();

    for (const opaque of [
      { profile: { pending: Promise.resolve({ password: 'bi-mat' }) } },
      { profile: { ref: new WeakRef({ password: 'bi-mat' }) } },
      {
        profile: {
          headers: new Headers({ authorization: 'Bearer bi-mat' }),
        },
      },
      { profile: { reveal: () => 'bi-mat' } },
    ]) {
      expect(
        rotateSessionId(session.id, { userId: 'u-98', ...opaque } as never),
      ).toBeNull();
    }
    stored = getSession(session.id) as Record<string, unknown> | null;
    expect(stored?.userCode).toBe('NV98');
    destroySession(session.id);
  });

  it('vòng lặp sạch, Map/Set sạch và giá trị thật giữ nguyên hình', () => {
    const cyclic: Record<string, unknown> = {
      name: 'Nhân viên 98',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
      tokenType: 'Bearer',
      secretaryName: 'Thư ký',
      lookup: new Map<string, unknown>([['rows', []]]),
      tags: new Set<unknown>([0, false, null]),
    };
    cyclic.self = cyclic;
    const session = createSession({ userId: 'u-98', profile: cyclic } as never);
    const stored = getSession(session.id) as Record<string, unknown> | null;
    const storedProfile = stored?.profile as Record<string, unknown>;
    expect(storedProfile.name).toBe('Nhân viên 98');
    expect(storedProfile.items).toEqual([]);
    expect(storedProfile.checkstate).toBe(0);
    expect(storedProfile.active).toBe(false);
    expect(storedProfile.note).toBeNull();
    expect(storedProfile.tokenType).toBe('Bearer');
    expect(storedProfile.secretaryName).toBe('Thư ký');
    expect(
      (storedProfile.lookup as Map<string, unknown>).get('rows'),
    ).toEqual([]);
    expect([...(storedProfile.tags as Set<unknown>)]).toEqual([
      0,
      false,
      null,
    ]);
    expect(storedProfile.self).toBe(storedProfile);
    destroySession(session.id);
  });
});
