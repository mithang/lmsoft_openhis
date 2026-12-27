import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildBaseEnvelope } from '@/lib/base-api';
import { productionIdentitySecretError } from '@/lib/env';
import {
  mintNoticeHubTicket,
  verifyNoticeHubTicket,
} from '@/lib/notice-hub-ticket';
import { verifyIdentityEnvelope } from '@/lib/session-identity-guard';

/**
 * dot-2890 (review158 slice4, X-04/X-09 rotation/nonce).
 * Quy trình 6 bước, senior tự approve:
 * - Planning: residual sau dot-2882 còn đúng hai mục vận hành —
 *   rotation đơn-secret (đổi secret lệch pha BFF/backend/ticket là
 *   envelope/ticket đang bay bị từ chối) và nonce dedupe trong
 *   process (replay sang instance khác trong ±5 phút không bị
 *   chặn). Hiện trạng đã chứng minh ở registry dot-2882 + test
 *   khóa "không dual-secret lén, nonce ConcurrentDictionary".
 * - Review/quyết định: dual-secret window tường minh — signer chỉ
 *   ký secret hiện tại `BFF_SESSION_SECRET`; verifier (BFF
 *   verifyIdentitySignature/verifyNoticeHubTicket, backend
 *   IdentitySigVerifier, NoticeHub) chấp nhận hiện tại +
 *   `*_PREVIOUS` hợp lệ (>=32, không mặc định dev, khác hiện tại)
 *   trong cửa sổ rotation. `*_PREVIOUS` đặt mà hỏng/trùng hiện
 *   tại/thiếu hiện tại = lỗi cấu hình fail-closed (không âm thầm
 *   bỏ qua rồi tưởng cửa sổ đang mở). Nonce: Redis atomic
 *   SET NX + TTL tới cuối cửa sổ (env riêng
 *   `IDENTITY_NONCE_REDIS_CONNECTION`, fallback
 *   `RedisConfig__Connection` launcher 5333 đã đặt); Redis đã cấu
 *   hình mà lỗi = từ chối, không lùi in-process; production có
 *   secret mà không có Redis nonce store = từ chối; ngoài
 *   production không Redis giữ dedupe in-process staged/dev.
 *   Session cookie ký cùng secret không thuộc cửa sổ này (đổi
 *   secret = cookie cũ mất hiệu lực, đăng nhập/adopt lại) — ghi
 *   registry, không đụng session.ts trong slice disjoint.
 * - Testing: FAIL-on-base (verify chỉ nhận 1 secret, backend chưa
 *   có PREVIOUS/Redis) -> PASS targeted + eslint + harness C#
 *   (vector chéo + Redis ephemeral 2 process) ghi report r158;
 *   0 deploy/login/build/DB write.
 */

const IDENTITY = { userCode: '000000', userName: 'Quản trị' };
const NOW = new Date('2026-12-27T10:40:00+07:00');
const OLD = 'dot2890-secret-cu-du-dai-32-ky-tu-tro-len';
const NEW = 'dot2890-secret-moi-du-dai-32-ky-tu-tro-len';
const OTHER = 'dot2890-secret-la-du-dai-32-ky-tu-tro-len-x';
const ACTION = 'SysUser_GetGridJson';
const TICKET_IDENTITY = { orgId: 'org-1', user: '000000', appId: 'base-hosp' };

const repoRoot = join(process.cwd(), '..', '..', '..');
const hospApi = join(
  repoRoot,
  'Newtouch.HIS.Base',
  'Newtouch.HIS.Base.HOSP.API',
);
const readApi = (rel: string) => readFileSync(join(hospApi, rel), 'utf8');
const readApp = (rel: string) =>
  readFileSync(join(process.cwd(), rel), 'utf8');

function envelopeSignedWith(secret: string) {
  vi.stubEnv('BFF_SESSION_SECRET', secret);
  vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
  return buildBaseEnvelope(
    { keyword: 'abc' },
    'tok',
    IDENTITY,
    'org-1',
    NOW,
    ACTION,
  );
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', NEW);
  vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('dot2890 dual-secret window identitySig (X-04/X-09)', () => {
  it('envelope ký secret cũ verify được trong cửa sổ, ký mới cũng vậy, secret lạ thì không', () => {
    const oldEnv = envelopeSignedWith(OLD);
    const otherEnv = envelopeSignedWith(OTHER);
    // Pha rotation: signer đã sang NEW, verifier giữ PREVIOUS=OLD.
    vi.stubEnv('BFF_SESSION_SECRET', NEW);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', OLD);
    expect(verifyIdentityEnvelope(oldEnv, ACTION)).toBe(true);
    const newEnv = buildBaseEnvelope(
      { keyword: 'abc' },
      'tok',
      IDENTITY,
      'org-1',
      NOW,
      ACTION,
    );
    expect(verifyIdentityEnvelope(newEnv, ACTION)).toBe(true);
    expect(verifyIdentityEnvelope(otherEnv, ACTION)).toBe(false);
    // Hết cửa sổ (gỡ PREVIOUS): envelope cũ bị từ chối, mới vẫn qua.
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
    expect(verifyIdentityEnvelope(oldEnv, ACTION)).toBe(false);
    expect(verifyIdentityEnvelope(newEnv, ACTION)).toBe(true);
  });

  it('PREVIOUS hỏng/trùng hiện tại/thiếu hiện tại là lỗi cấu hình fail-closed', () => {
    const newEnv = envelopeSignedWith(NEW);
    for (const bad of ['ngan', 'dev-only-change-me', NEW]) {
      vi.stubEnv('BFF_SESSION_SECRET', NEW);
      vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', bad);
      expect(verifyIdentityEnvelope(newEnv, ACTION)).toBe(false);
      vi.stubEnv('NODE_ENV', 'production');
      expect(productionIdentitySecretError()).not.toBeNull();
      vi.stubEnv('NODE_ENV', 'test');
    }
    // PREVIOUS đệm trắng hợp lệ vẫn trim như secret hiện tại.
    const oldEnv = envelopeSignedWith(OLD);
    vi.stubEnv('BFF_SESSION_SECRET', NEW);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', `  ${OLD}  `);
    expect(verifyIdentityEnvelope(oldEnv, ACTION)).toBe(true);
    // Chỉ có PREVIOUS, thiếu hiện tại: không verify, production lỗi.
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', OLD);
    expect(verifyIdentityEnvelope(oldEnv, ACTION)).toBe(false);
    vi.stubEnv('NODE_ENV', 'production');
    expect(productionIdentitySecretError()).not.toBeNull();
  });

  it('hub ticket cũ verify được trong cửa sổ rotation, hết cửa sổ thì không', () => {
    vi.stubEnv('BFF_SESSION_SECRET', OLD);
    const oldTicket = mintNoticeHubTicket(TICKET_IDENTITY, NOW.getTime());
    expect(oldTicket).not.toBeNull();
    vi.stubEnv('BFF_SESSION_SECRET', NEW);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', OLD);
    expect(
      verifyNoticeHubTicket(oldTicket, TICKET_IDENTITY, NOW.getTime()),
    ).toBe(true);
    const newTicket = mintNoticeHubTicket(TICKET_IDENTITY, NOW.getTime());
    expect(
      verifyNoticeHubTicket(newTicket, TICKET_IDENTITY, NOW.getTime()),
    ).toBe(true);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
    expect(
      verifyNoticeHubTicket(oldTicket, TICKET_IDENTITY, NOW.getTime()),
    ).toBe(false);
    expect(
      verifyNoticeHubTicket(newTicket, TICKET_IDENTITY, NOW.getTime()),
    ).toBe(true);
  });
});

describe('dot2890 backend verifier dual-secret + nonce Redis (X-04/X-09)', () => {
  it('IdentitySigVerifier nhận PREVIOUS + nonce Redis atomic fail-closed', () => {
    const cs = readApi(join('Envelope', 'IdentitySigVerifier.cs'));
    expect(cs).toContain('BFF_SESSION_SECRET_PREVIOUS');
    expect(cs).toContain('IDENTITY_NONCE_REDIS_CONNECTION');
    expect(cs).toContain('RedisConfig__Connection');
    // Atomic SET NX + TTL: hai instance cùng envelope chỉ một qua.
    expect(cs).toContain('When.NotExists');
    expect(cs).toContain('StringSet');
    // Không log/echo connection string hay secret.
    expect(cs).not.toMatch(/Console\.|Debug\.|Trace\./);
  });

  it('NoticeHub nhận NOTICE_HUB_TICKET_SECRET_PREVIOUS cùng cửa sổ', () => {
    // dot-2897: verify tách sang NoticeHubTicketVerifier dùng
    // chung negotiate + hub; kỳ vọng giữ nguyên nội dung.
    const cs = readApi(join('Hubs', 'NoticeHubTicketVerifier.cs'));
    expect(cs).toContain('NOTICE_HUB_TICKET_SECRET_PREVIOUS');
    expect(cs).toContain('FixedTimeEquals');
  });

  it('chỉ env PREVIOUS tường minh, không OLD/NEXT lén ở phía ký/verify', () => {
    const signingFiles = [
      readApp('src/lib/env.ts'),
      readApp('src/lib/base-api.ts'),
      readApp('src/lib/notice-hub-ticket.ts'),
      readApi(join('Envelope', 'IdentitySigVerifier.cs')),
      readApi(join('Hubs', 'NoticeHub.cs')),
      readApi(join('Hubs', 'NoticeHubTicketVerifier.cs')),
    ].join('\n');
    expect(signingFiles).toContain('BFF_SESSION_SECRET_PREVIOUS');
    expect(signingFiles).not.toMatch(/BFF_SESSION_SECRET_(OLD|NEXT)/);
    expect(signingFiles).not.toMatch(/NOTICE_HUB_TICKET_SECRET_(OLD|NEXT)/);
  });

  it('registry ghi quy trình rotation 3 pha + nonce Redis + residual cookie', () => {
    const doc = readApp('docs/identity-sig-registry.md');
    for (const needle of [
      'dot-2890',
      'BFF_SESSION_SECRET_PREVIOUS',
      'NOTICE_HUB_TICKET_SECRET_PREVIOUS',
      'IDENTITY_NONCE_REDIS_CONNECTION',
      'RedisConfig__Connection',
      'SET NX',
      'multi-instance',
      'cookie',
    ]) {
      expect(doc).toContain(needle);
    }
  });
});
