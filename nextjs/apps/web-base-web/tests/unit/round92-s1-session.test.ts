import { describe, expect, it } from 'vitest';
import { stripClientIdentitySignature } from '@/lib/identity-sig';
import {
  ackMustChangeEnforced,
  operatorMustChangePassword,
  withMustChangePassword,
} from '@/lib/must-change-password';
import { createSession, destroySession, getSession } from '@/lib/session';
import { normalizeOperator } from '@/lib/sso-adopt';

/**
 * Vòng 92 S1 web-base-web, nền c4d35d064 — residual vòng 89
 * S1: helper chuẩn hóa ở lib/env.ts đã gấp đồng dạng
 * Cyrillic/Hy Lạp/chữ nhỏ-caps/script (ɑ/ɡ), leet mở rộng
 * 6/9 thành g và 1/!/| như l bên cạnh i, nhưng bốn fold khóa
 * phiên/danh tính (lib/session.ts, lib/must-change-
 * password.ts, lib/sso-adopt.ts, lib/identity-sig.ts) vẫn
 * dừng ở bản vòng 77 S1. Biến thể nhìn như trường đã biết
 * vì thế lọt mọi chốt fail-closed của các vòng 65–78:
 * {'ᴍustChangePassword': true} cạnh canonical false qua
 * guard như phiên không hạn chế và bị normalizeOperator ở
 * đầu nhận phiên SSO nuốt lặng thành absent, {'ᴛoken': ...}
 * là bí mật phiên SSO vào store nguyên khóa lạ và
 * getSession trả ra, 'identitySi9'/'ɪdentityNonce' sống sót
 * cạnh chữ ký thật của BFF, ack {'ᴍustChangeEnforced':
 * false} cạnh true bị báo thành DB đã ép thật. Nay bốn fold
 * gấp cùng họ đồng dạng/leet mở rộng vòng 89 (1/!/| khớp cả
 * i lẫn l tại từng vị trí, như 'ro1eIdList' và 'user1d'
 * cùng qua một fold). Khóa gần giống không gấp trùng
 * (identitySignature, mustChangePasswordNote) và giá trị
 * thật []/0/false/null giữ nguyên.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất bốn file lib trên + test này, không merge/push,
 * không HO71) → Review (đối chiếu vòng 65–78/89 S1) →
 * Development (test đỏ trước, sửa tối thiểu fail-closed) →
 * Testing (targeted vitest + hồi quy fold vòng 76–78/88,
 * eslint/tsc heap768 nếu RAM cho phép) → Review (đọc lại
 * diff, tiếng Việt đầy đủ dấu) → Publishing (chỉ commit
 * branch slice, parent tích hợp).
 */
describe('vòng 92 S1 — fold khóa phiên gấp đồng dạng/leet mở rộng như vòng 89', () => {
  it('cờ hạn chế biến thể nhỏ-caps/leet 6/9 vẫn bật guard, ghi cờ xóa hết biến thể', () => {
    for (const key of [
      '\u1d0dustChangePassword',
      'mustChan9ePassword',
      'mustChan6ePassword',
      'mustCh\u0251ngePassword',
    ]) {
      const operator = { userId: 'u-92', mustChangePassword: false, [key]: true };
      expect(operatorMustChangePassword(operator as never), key).toBe(true);
      const cleared = withMustChangePassword(operator as never, false) as Record<
        string,
        unknown
      >;
      expect(cleared.mustChangePassword, key).toBe(false);
      expect(Object.keys(cleared), key).not.toContain(key);
    }
    // Ack cực tính ngược: biến thể false cạnh true là mơ hồ,
    // không báo DB đã ép thật.
    expect(
      ackMustChangeEnforced({
        mustChangeEnforced: true,
        '\u1d0dustChangeEnforced': false,
      }),
    ).toBe(false);
    expect(ackMustChangeEnforced({ mustChangeEnforced: true })).toBe(true);
    expect(ackMustChangeEnforced({ mustChangeEnforced: false })).toBe(false);
  });

  it('biên store gom biến thể về canonical, bí mật biến thể không vào store', () => {
    const session = createSession({
      userId: 'u-92',
      mustChangePassword: false,
      '\u1d0dustChangePassword': true,
      'ro1eIdList': ['R1'],
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    } as never);
    const stored = getSession(session.id) as Record<string, unknown> | null;
    expect(stored?.mustChangePassword).toBe(true);
    expect(stored?.roleIdList).toEqual(['R1']);
    expect(Object.keys(stored ?? {})).not.toContain('\u1d0dustChangePassword');
    expect(Object.keys(stored ?? {})).not.toContain('ro1eIdList');
    expect(stored).toMatchObject({
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    });
    destroySession(session.id);

    // Token biến thể nhỏ-caps non-null là bí mật phiên SSO:
    // từ chối mint như token canonical vòng 68 S1.
    expect(() =>
      createSession({ userId: 'u-92', '\u1d1boken': 'bi-mat' } as never),
    ).toThrow();
  });

  it('đầu nhận phiên SSO không nuốt biến thể cờ/danh tính', () => {
    expect(
      normalizeOperator({
        UserId: 'u-92',
        MustChangePassword: false,
        '\u1d0dustChangePassword': true,
      }),
    ).toBeNull();
    const adopted = normalizeOperator({
      '\u1d1cserId': 'u-92',
      'mustChan9ePassword': true,
      RoleIdList: [],
      IsAdministrator: false,
      StaffId: null,
    }) as Record<string, unknown> | null;
    expect(adopted?.userId).toBe('u-92');
    expect(adopted?.mustChangePassword).toBe(true);
    expect(adopted?.roleIdList).toEqual([]);
    expect(adopted?.isAdministrator).toBe(false);
    expect(adopted?.staffId).toBeNull();
  });

  it('strip chữ ký client cắt biến thể nhỏ-caps/leet, khóa gần giống giữ nguyên', () => {
    expect(
      stripClientIdentitySignature({
        identitySig: 'that',
        identitySi9: 'gia',
        '\u026adentityNonce': 'gia',
        identitySignature: 'giu',
        items: [],
        checkstate: 0,
        active: false,
        note: null,
      }),
    ).toEqual({
      identitySignature: 'giu',
      items: [],
      checkstate: 0,
      active: false,
      note: null,
    });
  });
});
