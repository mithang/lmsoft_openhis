import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { auditAuthzEvent } from '@/lib/authz-audit';
import { buildBaseEnvelope, identityFromOperator } from '@/lib/base-api';
import { verifyIdentityEnvelope } from '@/lib/session-identity-guard';

/**
 * dot-2842 (review151 slice6, X-04/X-09 residual session/BFF trust).
 * Quy trình 6 bước, senior tự approve:
 * - Planning: ma trận 440/461, decisions-vn-group34 mục 4; rà
 *   identitySig verify phía BFF/backend, secret production
 *   fail-closed, cookie/tombstone/lineage (đã chốt dot-2813/2817/
 *   2822/2827), không đụng notice ticket (slice1/2).
 * - Review: comment dot-2801 tuyên bố gỡ "zero-width/BOM" khỏi
 *   identity/audit nhưng tập gỡ chỉ có U+FEFF (+C0/C1/bidi
 *   202A-202E/2066-2069): U+200B-200F, U+2060-2065, U+00AD,
 *   U+061C, variation selector, lone surrogate/noncharacter vẫn
 *   lọt identityFromOperator (ký nguyên văn), hợp đồng
 *   verifyIdentityEnvelope (cleanIdentityField cùng tập thiếu)
 *   và clean audit authz — hai userCode nhìn giống hệt khác
 *   identity backend (Trim không gỡ zero-width), audit bị spoof
 *   hiển thị; alias-guard/isBadKeyText (dot-2706/2713) đã coi
 *   tập này là identity giả mạo không thể tồn tại. Kèm:
 *   verifyIdentityEnvelope không kiểm Token (số/null/rỗng vẫn
 *   true dù Token là trường envelope bắt buộc phía backend).
 * - Quyết định senior: gỡ/từ chối đúng tập ẩn của alias-guard ở
 *   cả ba điểm (ký, verify, audit) + Token phải chuỗi không rỗng
 *   trong hợp đồng verify. Không đổi secret/cookie/tombstone.
 * - Testing: FAIL-on-base -> PASS targeted + eslint, 0 login/DB.
 */

const STRONG = 'dot2842-secret-du-dai-32-ky-tu-tro-len';
const NOW = new Date('2026-12-27T02:13:00+07:00');
// Tập ẩn đại diện: ZWSP, RLM, word joiner, soft hyphen, ALM,
// variation selector, combining grapheme joiner, Hangul filler.
const INVISIBLE = ['\u200b', '\u200f', '\u2060', '\u00ad', '\u061c', '\ufe0f', '\u034f', '\u3164'];

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', STRONG);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('dot2842 identity ẩn zero-width (X-09)', () => {
  it('identityFromOperator gỡ đủ tập ẩn khỏi userCode/userName', () => {
    for (const ch of INVISIBLE) {
      const identity = identityFromOperator({
        userCode: `000${ch}000`,
        userName: `Quản${ch} trị`,
      } as never);
      expect(identity.userCode).toBe('000000');
      expect(identity.userName).toBe('Quản trị');
    }
    // Lone surrogate + noncharacter cũng là ký tự hỏng, gỡ như alias-guard.
    const broken = identityFromOperator({
      userCode: '000\ud800000\ufffe',
      userName: 'Quản trị',
    } as never);
    expect(broken.userCode).toBe('000000');
  });

  it('verifyIdentityEnvelope từ chối identity/org chứa ký tự ẩn dù sig khớp', () => {
    const action = 'Staff_GetGridJson';
    for (const ch of INVISIBLE) {
      const badCode = buildBaseEnvelope(
        {},
        'svc-token',
        { userCode: `000${ch}000`, userName: 'Quản trị' },
        'org-1',
        NOW,
        action,
      );
      expect(verifyIdentityEnvelope(badCode, action)).toBe(false);
      const badOrg = buildBaseEnvelope(
        {},
        'svc-token',
        { userCode: '000000', userName: 'Quản trị' },
        `org${ch}-1`,
        NOW,
        action,
      );
      expect(verifyIdentityEnvelope(badOrg, action)).toBe(false);
    }
  });

  it('verifyIdentityEnvelope từ chối Token không phải chuỗi không rỗng', () => {
    const action = 'Staff_GetGridJson';
    const env = buildBaseEnvelope(
      {},
      'svc-token',
      { userCode: '000000', userName: 'Quản trị' },
      'org-1',
      NOW,
      action,
    );
    expect(verifyIdentityEnvelope(env, action)).toBe(true);
    for (const token of [123, null, '', '   ', ['svc-token']]) {
      expect(verifyIdentityEnvelope({ ...env, Token: token }, action)).toBe(false);
    }
  });

  it('audit authz gỡ ký tự ẩn khỏi actor/target', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    auditAuthzEvent({
      action: 'User_SubmitRevisePassword',
      outcome: 'allowed_success',
      actorAccount: '000\u200b000',
      targetUserId: 'user\u2060-1',
      organizeId: 'org\u00ad-1',
    });
    const line = JSON.parse(String(spy.mock.calls[0]?.[0])) as Record<string, string>;
    expect(line.actorAccount).toBe('000000');
    expect(line.targetUserId).toBe('user-1');
    expect(line.organizeId).toBe('org-1');
  });
});
