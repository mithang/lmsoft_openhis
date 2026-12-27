import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildBaseEnvelope } from '@/lib/base-api';
import { verifyIdentityEnvelope } from '@/lib/session-identity-guard';

/**
 * dot-2866 (review155 slice3, X-04/X-09 identitySig backend verify).
 * Quy trình 6 bước, senior tự approve:
 * - Planning: r154 dot-2862 khóa env credential/URL phía portal;
 *   residual X-09 còn backend HOSP.API tin identity body trần kèm
 *   svc token (identitySig v2 dot-2822 mới ký phía BFF, rơi vào
 *   BaseRequest.Extra, backend chưa verify) + rotation vận hành.
 * - Review/quyết định: backend verify đúng hợp đồng
 *   session-identity-guard (HMAC-SHA256 domain v2 ràng action +
 *   identity + org + Timestamp ICT ±5 phút + nonce dedupe +
 *   hash payload hiệu lực), secret env BFF_SESSION_SECRET phía
 *   backend (trim, >=32; cùng giá trị BFF ký), chưa đặt secret ở
 *   non-production là staged legacy (staging tương thích), đặt
 *   secret ngắn là lỗi cấu hình từ chối hết, Production thiếu
 *   secret fail-closed. BFF đã gửi đúng envelope ký (callBase
 *   truyền action thật, nonce mới mỗi envelope kể cả retry token)
 *   nên không đổi phía portal ngoài test hợp đồng này.
 * - Testing: FAIL-on-base (chưa có IdentitySigVerifier.cs) ->
 *   PASS; harness C# vector chéo ngôn ngữ + build C# + eslint
 *   ghi trong report verify-r155; 0 deploy/login/DB write.
 */

const IDENTITY = { userCode: '000000', userName: 'Quản trị' };
const NOW = new Date('2026-12-27T10:40:00+07:00');
const STRONG = 'dot2866-secret-du-dai-32-ky-tu-tro-len';
const ACTION = 'SysUser_GetGridJson';

const repoRoot = join(process.cwd(), '..', '..', '..');
const hospApi = join(
  repoRoot,
  'Newtouch.HIS.Base',
  'Newtouch.HIS.Base.HOSP.API',
);
const read = (rel: string) => readFileSync(join(hospApi, rel), 'utf8');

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

describe('dot2866 BFF gửi envelope identitySig đúng hợp đồng backend (X-09)', () => {
  it('envelope ký verify đúng; sửa payload/identity/action đều fail', () => {
    const env = buildBaseEnvelope(
      { keyword: 'abc', entity: { Code: 'K01', n: 1 } },
      'tok',
      IDENTITY,
      'org-1',
      NOW,
      ACTION,
    );
    expect(env.identityNonce).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(env.identitySig).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(verifyIdentityEnvelope(env, ACTION)).toBe(true);
    expect(verifyIdentityEnvelope({ ...env, keyword: 'xyz' }, ACTION)).toBe(false);
    expect(verifyIdentityEnvelope({ ...env, userCode: '111111' }, ACTION)).toBe(false);
    expect(verifyIdentityEnvelope(env, 'SysUser_SubmitForm')).toBe(false);
  });

  it('mỗi envelope nonce khác nhau (retry token không bị dedupe chặn)', () => {
    const a = buildBaseEnvelope({}, 'tok', IDENTITY, 'org-1', NOW, ACTION);
    const b = buildBaseEnvelope({}, 'tok', IDENTITY, 'org-1', NOW, ACTION);
    expect(a.identityNonce).not.toBe(b.identityNonce);
    expect(a.identitySig).not.toBe(b.identitySig);
  });
});

describe('dot2866 backend HOSP.API verify identitySig (X-04/X-09)', () => {
  it('có IdentitySigVerifier đúng domain/env/cửa sổ/dedupe/fail-closed', () => {
    const path = join(hospApi, 'Envelope', 'IdentitySigVerifier.cs');
    expect(existsSync(path)).toBe(true);
    const cs = read(join('Envelope', 'IdentitySigVerifier.cs'));
    // Cùng domain + TokenType với phía ký BFF (base-api.ts).
    expect(cs).toContain('ohis-next-identity:base-hosp:v2');
    expect(cs).toContain('base.api');
    // Secret env phía backend, trim + trần >=32 như BFF.
    expect(cs).toContain('BFF_SESSION_SECRET');
    expect(cs).toContain('Trim()');
    expect(cs).toContain('32');
    // Replay: Timestamp ICT ±5 phút + dedupe nonce trong cửa sổ.
    expect(cs).toContain('FromMinutes(5)');
    expect(cs).toContain('ConcurrentDictionary');
    // So sánh hằng thời gian, không so chuỗi thường.
    expect(cs).toContain('FixedTimeEquals');
    // Production thiếu secret fail-closed; non-production chưa
    // đặt secret là staged legacy (tương thích staging).
    expect(cs).toContain('ASPNETCORE_ENVIRONMENT');
    expect(cs).toContain('Production');
    // Hash payload hiệu lực bỏ khóa envelope cấp ngoài như BFF.
    for (const k of ['identitysig', 'identitynonce', 'usercode', 'organizeid']) {
      expect(cs.toLowerCase()).toContain(k);
    }
  });

  it('BaseController.Run verify trước CommonExecute/seed operator', () => {
    const cs = read(join('Controllers', 'BaseController.cs'));
    const verifyAt = cs.indexOf('IdentitySigVerifier');
    const executeAt = cs.indexOf('CommonExecute(ac, req)');
    expect(verifyAt).toBeGreaterThan(-1);
    expect(executeAt).toBeGreaterThan(verifyAt);
    // Từ chối bằng envelope FAIL tường minh, không chạy action.
    expect(cs).toContain('IDENTITY_SIG_INVALID');
  });

  it('Program.cs bật buffering body cho /api/Base để verify đọc raw JSON', () => {
    const cs = read('Program.cs');
    expect(cs).toContain('EnableBuffering');
    expect(cs).toContain('/api/Base');
  });
});
