import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearSessionCookieHeader,
  createSession,
  destroySession,
  sessionCookieHeader,
  SESSION_COOKIE,
} from '@/lib/session';
import * as baseApi from '@/lib/base-api';
import {
  buildBaseEnvelope,
  identityFromOperator,
} from '@/lib/base-api';
import { baseContextFromOperator } from '@/lib/base-bff';

/**
 * dot-2792 (review143 slice3, X-04/X-09 session/BFF trust; X-06 đã
 * promote r142, cap 12h + idle 30m + Redis store dot-2767/2774/2789).
 * Quy trình 6 bước, senior tự approve theo kế hoạch
 * verify-r143-review143-slice3-report.md:
 * - Planning/Review audit residual tìm lỗ thật phía Next:
 *   (a) Secure cookie chỉ theo NODE_ENV=production — deploy https
 *   mà NODE_ENV không phải production (staging/custom server) cấp
 *   cookie phiên không Secure; return-sso-home clear-cookie cùng
 *   tiêu chí hẹp đó nên header xóa lệch thuộc tính cookie đã set.
 *   (b) identityFromOperator truyền userCode/userName nguyên văn
 *   (CR/LF/control) vào envelope backend/audit; identity rỗng vẫn
 *   qua baseContextFromOperator kèm svc token — backend
 *   SeedOperatorContext/UserCode fallback danh tính svc-nextjs vào
 *   audit/CreatorCode thay người thật.
 *   (c) identity envelope chưa ký (X-09): backend tin body trần kèm
 *   svc token; sessionSecret/BFF_SESSION_SECRET (dot-2529,
 *   config-matrix "Ký/bảo vệ phiên BFF") không caller nào dùng.
 * - Quyết định senior (decisions-vn-group34.md mục 4): Secure khi
 *   production HOẶC NEXT_PUBLIC_APP_URL https, không công tắc hạ
 *   Secure ở production, clear-cookie dùng chung tiêu chí. Identity strip
 *   control-char (giữ khoảng trắng thường, tiền lệ dot-2050);
 *   userCode rỗng/trắng/control -> baseContext null fail-closed
 *   như thiếu OrganizeId. Envelope ký HMAC-SHA256 identitySig ràng
 *   userCode/userName/OrganizeId/Timestamp/TokenType khi
 *   BFF_SESSION_SECRET đặt tường minh (staged: backend chưa verify,
 *   trường lạ vào BaseRequest.Extra an toàn; chưa đặt secret thì
 *   không ký và gỡ identitySig client tự khai — residual parent đặt
 *   env + backend verify). Ký HMAC giá trị cookie đã thử rồi rút:
 *   đổi format vỡ 124 file test helper cookie bare-id + đá phiên
 *   live, cần sweep migration riêng parent duyệt (ghi report).
 * 0 Redis/DB/login thật.
 */

const USER = {
  userId: 'u-2792',
  userCode: '000000',
  userName: 'Quản trị',
  topOrganizeId: 'org-1',
};

type VerifySigFn = (
  identity: { userCode: string; userName: string },
  organizeId: string,
  timestamp: string,
  signature: string | undefined | null,
) => boolean;
const verifySig = (baseApi as unknown as Record<string, unknown>)[
  'verifyIdentitySignature'
] as VerifySigFn | undefined;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-26T10:00:00+07:00'));
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
  vi.stubEnv('NEXT_PUBLIC_APP_URL', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('dot2792 Secure cookie flags (X-04)', () => {
  it('https app url -> Secure dù không production; http thì không', () => {
    const { id, expiresAt } = createSession({ ...USER });
    expect(sessionCookieHeader(id, expiresAt)).not.toContain('; Secure');
    expect(clearSessionCookieHeader()).not.toContain('; Secure');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://his.example.vn');
    expect(sessionCookieHeader(id, expiresAt)).toContain('; Secure');
    expect(clearSessionCookieHeader()).toContain('; Secure');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://127.0.0.1:3533');
    expect(sessionCookieHeader(id, expiresAt)).not.toContain('; Secure');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'HTTPS://his.example.vn');
    expect(sessionCookieHeader(id, expiresAt)).toContain('; Secure');
    destroySession(id);
  });

  it('production: Secure luôn có; HttpOnly/SameSite/Path giữ nguyên', () => {
    const { id, expiresAt } = createSession({ ...USER });
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://127.0.0.1:3533');
    const header = sessionCookieHeader(id, expiresAt);
    expect(header).toContain(`${SESSION_COOKIE}=${id};`);
    expect(header).toContain('HttpOnly');
    expect(header).toContain('SameSite=Lax');
    expect(header).toContain('Path=/');
    expect(header).toContain('; Secure');
    expect(clearSessionCookieHeader()).toContain('; Secure');
    destroySession(id);
  });
});

describe('dot2792 identity trust boundary (X-09)', () => {
  it('CR/LF/NUL/tab trong userCode/userName bị gỡ, khoảng trắng thường giữ', () => {
    expect(
      identityFromOperator({
        userCode: '00\r\n0000',
        userName: 'A\u0000B\tC',
      } as never),
    ).toEqual({ userCode: '000000', userName: 'ABC' });
    // dot-2822: trim hai đầu như backend Trim() trước khi ký/gửi.
    expect(
      identityFromOperator({ userCode: ' 000000 ', userName: ' A ' } as never),
    ).toEqual({ userCode: '000000', userName: 'A' });
  });

  it('userCode rỗng/trắng/control -> baseContext null, không fallback svc identity', () => {
    for (const userCode of ['', '   ', '\r\n\t', undefined]) {
      expect(
        baseContextFromOperator({ ...USER, userCode } as never),
      ).toBeNull();
    }
    const ctx = baseContextFromOperator({ ...USER } as never);
    expect(ctx?.identity.userCode).toBe('000000');
    expect(ctx?.organizeId).toBe('org-1');
  });

  it('có BFF_SESSION_SECRET: envelope ký identitySig, verify đúng, sửa identity/org/time sai', () => {
    vi.stubEnv('BFF_SESSION_SECRET', 'dot2792-test-secret-du-dai-32-ky-tu'); // dot-2822: secret mạnh mới ký
    const identity = { userCode: '000000', userName: 'Quản trị' };
    const env = buildBaseEnvelope(
      { keyword: 'x', identitySig: 'chu-ky-gia-client', userCode: 'hacker' },
      'tok',
      identity,
      'org-1',
      new Date('2026-12-26T10:00:00+07:00'),
    );
    expect(env.userCode).toBe('000000');
    expect(typeof env.identitySig).toBe('string');
    expect(env.identitySig).not.toBe('chu-ky-gia-client');
    expect(env.identitySig as string).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(typeof verifySig).toBe('function');
    const ts = env.Timestamp as string;
    const binding = {
      action: '',
      nonce: env.identityNonce as string,
      payloadHash: baseApi.identityPayloadHash(env),
    };
    expect(verifySig!(identity, 'org-1', ts, env.identitySig as string, binding)).toBe(true);
    expect(
      verifySig!({ ...identity, userCode: 'hacker' }, 'org-1', ts, env.identitySig as string, binding),
    ).toBe(false);
    expect(verifySig!(identity, 'org-khac', ts, env.identitySig as string, binding)).toBe(false);
    expect(verifySig!(identity, 'org-1', '2000-01-01T00:00:00', env.identitySig as string, binding)).toBe(false);
    expect(verifySig!(identity, 'org-1', ts, 'chu-ky-gia-client', binding)).toBe(false);
    expect(verifySig!(identity, 'org-1', ts, undefined, binding)).toBe(false);
  });

  it('chưa đặt secret: không ký và gỡ identitySig client tự khai', () => {
    const env = buildBaseEnvelope(
      { identitySig: 'chu-ky-gia-client' },
      'tok',
      { userCode: '000000', userName: 'Quản trị' },
      'org-1',
      new Date('2026-12-26T10:00:00+07:00'),
    );
    expect('identitySig' in env).toBe(false);
    expect(env.userCode).toBe('000000');
  });

  it('đổi secret thì chữ ký cũ không verify được (rotation)', () => {
    vi.stubEnv('BFF_SESSION_SECRET', 'secret-cu-du-dai-32-ky-tu-tro-len-x');
    const identity = { userCode: '000000', userName: 'Quản trị' };
    const env = buildBaseEnvelope(
      {},
      'tok',
      identity,
      'org-1',
      new Date('2026-12-26T10:00:00+07:00'),
    );
    vi.stubEnv('BFF_SESSION_SECRET', 'secret-moi-sau-rotation-du-32-ky-tu');
    expect(
      verifySig!(identity, 'org-1', env.Timestamp as string, env.identitySig as string, {
        action: '',
        nonce: env.identityNonce as string,
        payloadHash: baseApi.identityPayloadHash(env),
      }),
    ).toBe(false);
  });
});
