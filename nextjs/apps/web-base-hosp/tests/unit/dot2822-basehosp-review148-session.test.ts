import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildBaseEnvelope,
  identityFromOperator,
  identityPayloadHash,
} from '@/lib/base-api';
import { verifyIdentityEnvelope } from '@/lib/session-identity-guard';

/**
 * dot-2822 (review148 slice4, X-04/X-09 residual identitySig phía
 * portal, backend C# verify là slice backend riêng).
 * Quy trình 6 bước, senior tự approve:
 * - Planning/Review: r147 dot-2817 đã ép secret mạnh cho cookie
 *   phiên nhưng identity envelope (env.identitySigningSecret) ngoài
 *   production vẫn ký bằng secret ngắn <32 — chữ ký trong envelope
 *   là oracle brute-force offline secret yếu (residual ghi rõ r147).
 *   Chữ ký v1 chỉ ràng identity+org+timestamp: chụp được envelope
 *   là replay sang action/payload khác trong cửa sổ ±5 phút, và
 *   không có nonce để backend chống replay cùng envelope. Identity
 *   đệm trắng (' 000000 ') được ký nguyên văn trong khi backend
 *   Trim() — hai danh tính ký khác nhau cùng một identity backend.
 * - Quyết định senior (staged an toàn, backend chưa verify, trường
 *   lạ rơi Extra; staging đã đặt BFF_SESSION_SECRET >=32): chỉ ký
 *   bằng secret mạnh >=32 mọi môi trường; envelope v2 thêm
 *   identityNonce ngẫu nhiên 128-bit và chữ ký ràng thêm action +
 *   hash payload hiệu lực + nonce (backend bật verify là chống
 *   được replay chéo action/payload và dedupe nonce); identity
 *   trim hai đầu như backend. Client tự khai identityNonce/
 *   identitySig mọi hoa-thường/cấp lồng bị cắt tại nguồn.
 * - Testing: FAIL-on-base -> PASS, targeted + eslint, 0 login/DB.
 */

const IDENTITY = { userCode: '000000', userName: 'Quản trị' };
const NOW = new Date('2026-12-26T21:40:00+07:00');
const STRONG = 'dot2822-secret-du-dai-32-ky-tu-tro-len';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', STRONG);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('dot2822 identity envelope secret mạnh mọi môi trường (X-09)', () => {
  it('secret ngắn ngoài production không ký identitySig/nonce', () => {
    for (const secret of ['ngan', 'dot2822-test-secret', 'x'.repeat(31)]) {
      vi.stubEnv('BFF_SESSION_SECRET', secret);
      const env = buildBaseEnvelope({}, 'tok', IDENTITY, 'org-1', NOW, 'SysUser_GetGridJson');
      expect('identitySig' in env).toBe(false);
      expect('identityNonce' in env).toBe(false);
    }
    vi.stubEnv('BFF_SESSION_SECRET', 'y'.repeat(32));
    const env = buildBaseEnvelope({}, 'tok', IDENTITY, 'org-1', NOW, 'SysUser_GetGridJson');
    expect(typeof env.identitySig).toBe('string');
    expect(verifyIdentityEnvelope(env, 'SysUser_GetGridJson')).toBe(true);
  });

  it('identity đệm trắng được trim như backend trước khi ký/gửi', () => {
    expect(
      identityFromOperator({ userCode: ' 000000 ', userName: ' Quản trị ' } as never),
    ).toEqual({ userCode: '000000', userName: 'Quản trị' });
    expect(
      identityFromOperator({ userCode: '00 0000', userName: 'A B' } as never),
    ).toEqual({ userCode: '00 0000', userName: 'A B' });
  });
});

describe('dot2822 identitySig v2 ràng action/payload/nonce (X-09)', () => {
  it('envelope thật verify đúng action; đổi action/payload/identity/org đều fail', () => {
    const env = buildBaseEnvelope(
      { keyword: 'abc', entity: { Code: 'K01', n: 1 } },
      'tok',
      IDENTITY,
      'org-1',
      NOW,
      'SysDepartment_SubmitForm',
    );
    expect(env.identityNonce as string).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(verifyIdentityEnvelope(env, 'SysDepartment_SubmitForm')).toBe(true);
    // Replay sang action khác (vd action ghi nhạy cảm) trong cửa sổ.
    expect(verifyIdentityEnvelope(env, 'SysUser_SubmitRevisePassword')).toBe(false);
    // Sửa payload giữ nguyên chữ ký.
    expect(
      verifyIdentityEnvelope(
        { ...env, entity: { Code: 'K02', n: 1 } },
        'SysDepartment_SubmitForm',
      ),
    ).toBe(false);
    expect(
      verifyIdentityEnvelope({ ...env, keyword: 'khac' }, 'SysDepartment_SubmitForm'),
    ).toBe(false);
    expect(
      verifyIdentityEnvelope({ ...env, userCode: '999999' }, 'SysDepartment_SubmitForm'),
    ).toBe(false);
    expect(
      verifyIdentityEnvelope({ ...env, OrganizeId: 'org-khac' }, 'SysDepartment_SubmitForm'),
    ).toBe(false);
    // Thiếu/trùng khóa sig-nonce khác hoa-thường -> fail-closed.
    const noNonce = { ...env };
    delete noNonce.identityNonce;
    expect(verifyIdentityEnvelope(noNonce, 'SysDepartment_SubmitForm')).toBe(false);
    expect(
      verifyIdentityEnvelope(
        { ...env, IdentityNonce: env.identityNonce },
        'SysDepartment_SubmitForm',
      ),
    ).toBe(false);
    expect(
      verifyIdentityEnvelope(
        { ...env, identityNonce: 'A'.repeat(22) },
        'SysDepartment_SubmitForm',
      ),
    ).toBe(false);
  });

  it('mỗi envelope nonce khác nhau (backend dedupe replay); client tự khai nonce/sig bị cắt', () => {
    const a = buildBaseEnvelope(
      { identityNonce: 'nonce-gia-client', nested: { IdentitySig: 'sig-gia' } },
      'tok',
      IDENTITY,
      'org-1',
      NOW,
      'SysUser_GetGridJson',
    );
    const b = buildBaseEnvelope({}, 'tok', IDENTITY, 'org-1', NOW, 'SysUser_GetGridJson');
    expect(a.identityNonce).not.toBe('nonce-gia-client');
    expect(a.identityNonce).not.toBe(b.identityNonce);
    expect(JSON.stringify(a)).not.toContain('sig-gia');
    expect(verifyIdentityEnvelope(a, 'SysUser_GetGridJson')).toBe(true);
  });

  it('payloadHash ổn định theo thứ tự khóa, nhạy với giá trị/kiểu', () => {
    expect(identityPayloadHash({ b: 1, a: { d: [1, 'x'], c: true } })).toBe(
      identityPayloadHash({ a: { c: true, d: [1, 'x'] }, b: 1 }),
    );
    expect(identityPayloadHash({ a: 1 })).not.toBe(identityPayloadHash({ a: '1' }));
    expect(identityPayloadHash({ a: undefined })).toBe(identityPayloadHash({}));
    // Khóa trùng envelope bị ghi đè nên không vào hash hiệu lực.
    expect(identityPayloadHash({ userCode: 'hacker', keyword: 'x' })).toBe(
      identityPayloadHash({ keyword: 'x' }),
    );
  });
});
