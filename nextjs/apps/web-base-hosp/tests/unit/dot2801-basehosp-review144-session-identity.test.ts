import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildBaseEnvelope,
  identityFromOperator,
  identityPayloadHash,
  verifyIdentitySignature,
} from '@/lib/base-api';
import { baseContextFromOperator } from '@/lib/base-bff';
import { sessionSecret } from '@/lib/env';
import { validatePersonalPassword, validatePersonalPasswordValue } from '@/lib/personal-password';
import { validateRevisePasswordPayload } from '@/lib/admin-password-reset';
import { auditAuthzEvent } from '@/lib/authz-audit';

/**
 * dot-2801 (review144 slice6, X-04/X-09/X-26 residual sau dot-2792).
 * Quy trình 6 bước, senior tự approve:
 * - Planning/Review audit residual: (a) identitySignature đọc env
 *   thô, bỏ qua sessionSecret() dot-2529 — secret mặc định dev ai
 *   cũng biết trong repo (kể cả đệm trắng) vẫn ký identitySig giả
 *   mạo được, production secret trắng/ngắn vẫn qua sessionSecret;
 *   (b) verifyIdentitySignature không cửa sổ thời gian — chữ ký
 *   chụp được replay vô hạn cùng svc token; (c) identity/audit chỉ
 *   gỡ C0+DEL, còn C1/bidi/zero-width giả mạo hiển thị audit và
 *   userCode dài tùy ý vào envelope; (d) regex mật khẩu gốc
 *   /^(?![0-9]+$)(?![a-zA-Z]+$)\S{6,16}$/ cho qua mật khẩu toàn
 *   số fullwidth (không chữ cái nào) và ký tự điều khiển \S.
 * - Quyết định senior: không ký bằng secret mặc định dev (mọi môi
 *   trường, sau trim) hay secret production <32 ký tự — chữ ký giả
 *   mạo được tệ hơn không ký ở giai đoạn staged backend chưa
 *   verify; sessionSecret production fail-closed cùng tiêu chí và
 *   trim nhất quán với phía ký (backend verify phải trim env như
 *   vậy, residual production). Verify chỉ nhận Timestamp ICT
 *   trong ±5 phút (chống replay; residual backend bật verify +
 *   đặt BFF_SESSION_SECRET thật qua secret store). Identity gỡ
 *   thêm C1/bidi/zero-width, userCode >128 fail-closed rỗng (như
 *   trần keyValue A346), userName cắt 256. Mật khẩu phải có chữ
 *   cái Unicode + chữ số Unicode thật và không ký tự điều khiển,
 *   giữ mật khẩu tiếng Việt hợp lệ. 0 Redis/DB/login thật.
 */

const IDENTITY = { userCode: '000000', userName: 'Quản trị' };
const NOW = new Date('2026-12-26T10:00:00+07:00');
const STRONG = 'dot2801-secret-du-dai-32-ky-tu-tro-len';
// dot-2822: verify v2 bắt buộc binding action/nonce/payloadHash.
const bindingOf = (env: Record<string, unknown>) => ({
  action: '',
  nonce: env.identityNonce as string,
  payloadHash: identityPayloadHash(env),
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('dot2801 identity signing secret trust (X-09)', () => {
  it('secret mặc định dev (kể cả đệm trắng) không ký identitySig', () => {
    for (const secret of ['dev-only-change-me', '  dev-only-change-me  ']) {
      vi.stubEnv('BFF_SESSION_SECRET', secret);
      const env = buildBaseEnvelope({}, 'tok', IDENTITY, 'org-1', NOW);
      expect('identitySig' in env).toBe(false);
    }
  });

  it('production: secret ngắn/trắng không ký, secret đủ dài mới ký', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', 'ngan');
    expect('identitySig' in buildBaseEnvelope({}, 'tok', IDENTITY, 'org-1', NOW)).toBe(false);
    vi.stubEnv('BFF_SESSION_SECRET', '   ');
    expect('identitySig' in buildBaseEnvelope({}, 'tok', IDENTITY, 'org-1', NOW)).toBe(false);
    vi.stubEnv('BFF_SESSION_SECRET', `  ${STRONG}  `);
    const env = buildBaseEnvelope({}, 'tok', IDENTITY, 'org-1', NOW);
    expect(typeof env.identitySig).toBe('string');
    expect(
      verifyIdentitySignature(IDENTITY, 'org-1', env.Timestamp as string, env.identitySig as string, bindingOf(env)),
    ).toBe(true);
  });

  it('sessionSecret production fail-closed trắng/dev đệm/ngắn, trim nhất quán', () => {
    vi.stubEnv('NODE_ENV', 'production');
    for (const secret of ['', '   ', 'dev-only-change-me', '  dev-only-change-me ', 'ngan']) {
      vi.stubEnv('BFF_SESSION_SECRET', secret);
      expect(() => sessionSecret()).toThrow(/BFF_SESSION_SECRET/);
    }
    vi.stubEnv('BFF_SESSION_SECRET', `  ${STRONG}  `);
    expect(sessionSecret()).toBe(STRONG);
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('BFF_SESSION_SECRET', '  local-secret  ');
    expect(sessionSecret()).toBe('local-secret');
  });
});

describe('dot2801 identity signature replay window (X-09)', () => {
  it('chữ ký cũ/tương lai ngoài ±5 phút không verify, trong cửa sổ qua', () => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const fresh = buildBaseEnvelope({}, 'tok', IDENTITY, 'org-1', NOW);
    expect(
      verifyIdentitySignature(IDENTITY, 'org-1', fresh.Timestamp as string, fresh.identitySig as string, bindingOf(fresh)),
    ).toBe(true);

    const stale = buildBaseEnvelope(
      {},
      'tok',
      IDENTITY,
      'org-1',
      new Date('2026-12-26T09:00:00+07:00'),
    );
    expect(
      verifyIdentitySignature(IDENTITY, 'org-1', stale.Timestamp as string, stale.identitySig as string, bindingOf(stale)),
    ).toBe(false);

    const future = buildBaseEnvelope(
      {},
      'tok',
      IDENTITY,
      'org-1',
      new Date('2026-12-26T11:00:00+07:00'),
    );
    expect(
      verifyIdentitySignature(IDENTITY, 'org-1', future.Timestamp as string, future.identitySig as string, bindingOf(future)),
    ).toBe(false);
    expect(
      verifyIdentitySignature(IDENTITY, 'org-1', 'khong-phai-ngay', 'x'.repeat(43), bindingOf(fresh)),
    ).toBe(false);
  });
});

describe('dot2801 identity/audit spoof chars + caps (X-09/X-26)', () => {
  it('C1/bidi/zero-width bị gỡ khỏi identity; userCode quá dài fail-closed', () => {
    expect(
      identityFromOperator({
        userCode: '00\u008500\u202e00',
        userName: 'A\u2066B\ufeffC\u009f',
      } as never),
    ).toEqual({ userCode: '000000', userName: 'ABC' });

    const longCode = identityFromOperator({
      userCode: 'x'.repeat(129),
      userName: 'y'.repeat(300),
    } as never);
    expect(longCode.userCode).toBe('');
    expect([...longCode.userName]).toHaveLength(256);
    expect(
      baseContextFromOperator({
        userId: 'u-2801',
        userCode: 'x'.repeat(129),
        userName: 'Quản trị',
        topOrganizeId: 'org-1',
      } as never),
    ).toBeNull();
  });

  it('audit gỡ C1/bidi và cắt theo code point, không lone surrogate', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {});
    auditAuthzEvent({
      action: 'User_SubmitRevisePassword',
      outcome: 'allowed_success',
      actorAccount: 'ad\u202emin\u0085',
      targetUserId: '😀'.repeat(200),
    });
    const line = JSON.parse(String(spy.mock.calls[0][0])) as Record<string, string>;
    expect(line.actorAccount).toBe('admin');
    expect([...line.targetUserId]).toHaveLength(128);
    expect(line.targetUserId.isWellFormed()).toBe(true);
  });
});

describe('dot2801 password complexity bypass (X-26)', () => {
  it('toàn số/chữ fullwidth và ký tự điều khiển bị chặn, tiếng Việt hợp lệ qua', () => {
    expect(validatePersonalPasswordValue('１２３４５６')).not.toBeNull();
    expect(validatePersonalPasswordValue('ａｂｃｄｅｆ')).not.toBeNull();
    expect(validatePersonalPasswordValue('abc123\u0000')).not.toBeNull();
    expect(validatePersonalPasswordValue('abc123\u0085')).not.toBeNull();
    expect(validatePersonalPassword('１２３４５６', '１２３４５６')).not.toBeNull();
    expect(validatePersonalPasswordValue('mậtkhẩu1')).toBeNull();
    expect(validatePersonalPasswordValue('abc123')).toBeNull();
    expect(
      validateRevisePasswordPayload({ keyValue: 'u-1', userPassword: '１２３４５６' }).ok,
    ).toBe(false);
  });
});
