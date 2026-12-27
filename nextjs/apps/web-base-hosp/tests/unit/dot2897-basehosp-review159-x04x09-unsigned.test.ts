import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as baseApi from '@/lib/base-api';

/**
 * dot-2897 (review159 slice4, X-04/X-09): residual unsigned sau
 * dot-2890 (rotation/nonce). Planning/Review senior tự approve
 * audit từng route:
 * - Auth/GetToken KÝ ĐƯỢC: BFF đã giữ BFF_SESSION_SECRET, body
 *   thêm bffNonce/bffSig HMAC domain riêng ràng
 *   Account+TokenType+Timestamp+nonce+hash(Password md5);
 *   backend verify (hiện tại + PREVIOUS, nonce dedupe Redis)
 *   trước CheckPwd khi secret đặt — rò credential dịch vụ một
 *   mình không còn xin được token, rò secret một mình không có
 *   credential. Cổng rollout cùng identitySig Base: bật env
 *   backend khi web-base-web/web-sett chưa ký sẽ làm chúng
 *   nhận IDENTITY_SIG_INVALID ngay ở GetToken (trước đây ở
 *   Base) — registry ghi rõ, không đụng code portal khác.
 * - signalr/negotiate RÀNG TICKET ĐƯỢC: BFF mint hubTicket
 *   TRƯỚC negotiate, gửi kèm query hubticket; backend
 *   middleware verify cùng verifier với NoticeHub.OnConnected
 *   trước khi SignalR cấp connectionToken (secret đặt thì
 *   thiếu/sai ticket = 401, không token). Ticket dùng lại cho
 *   WebSocket (TTL 120s, negotiate trần 10s).
 * - Health probe PHẢI unsigned: GET origin không endpoint
 *   nghiệp vụ/identity/dữ liệu, liveness phải trả lời cả khi
 *   cấu hình auth hỏng; compensating control ghi registry
 *   (guard phiên BFF, origin-only, redirect manual, timeout,
 *   detail khử URL/secret, chỉ reachability).
 * - GetTokenbyProxy giữ unsigned: caller .NET server-side
 *   SitePdsAPIHelper, Authorized() xt_accessregistor là cổng;
 *   không caller BFF web-base-hosp.
 * Kèm khóa checklist diễn tập rotation cho web-checker trong
 * registry (3 pha + probe từng pha + rollback + bằng chứng).
 */

const STRONG = 'dot2897-secret-du-dai-32-ky-tu-tro-len';
const PREVIOUS = 'dot2897-secret-cu-du-dai-32-ky-tu-tro';
const appRoot = process.cwd();
const repoRoot = join(appRoot, '..', '..', '..');
const hospApi = join(repoRoot, 'Newtouch.HIS.Base', 'Newtouch.HIS.Base.HOSP.API');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readApi = (rel: string) => readFileSync(join(hospApi, rel), 'utf8');

type GetTokenBody = Record<string, unknown>;
const buildGetTokenBody = (
  baseApi as unknown as {
    buildGetTokenBody?: (
      account: string,
      passwordMd5: string,
      tokenType: string,
      now?: Date,
    ) => GetTokenBody;
  }
).buildGetTokenBody;
const verifyGetTokenSignature = (
  baseApi as unknown as {
    verifyGetTokenSignature?: (body: unknown, nowMs?: number) => boolean;
  }
).verifyGetTokenSignature;

const md5 = (v: string) => createHash('md5').update(v, 'utf-8').digest('hex');

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', STRONG);
  vi.stubEnv('HOSP_API_URL', 'http://127.0.0.1:5333');
  vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-test');
  vi.stubEnv('SVC_NEXTJS_PASSWORD', 'svc-test');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('dot2897 GetToken ký bffSig', () => {
  it('body ký đủ 6 khóa, verify đúng; sửa account/password/timestamp/nonce đều bị từ chối', () => {
    expect(typeof buildGetTokenBody).toBe('function');
    expect(typeof verifyGetTokenSignature).toBe('function');
    const now = new Date();
    const body = buildGetTokenBody!('svc-test', md5('svc-test'), 'base.api', now);
    expect(Object.keys(body).sort()).toEqual([
      'Account',
      'Password',
      'Timestamp',
      'TokenType',
      'bffNonce',
      'bffSig',
    ]);
    expect(body.bffNonce).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(body.bffSig).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(verifyGetTokenSignature!(body, now.getTime())).toBe(true);
    // Ràng từng trường: transplant sang account/password khác,
    // kéo dài timestamp, đổi nonce đều vỡ chữ ký.
    expect(verifyGetTokenSignature!({ ...body, Account: 'svc-khac' }, now.getTime())).toBe(false);
    expect(
      verifyGetTokenSignature!({ ...body, Password: md5('mat-khau-khac') }, now.getTime()),
    ).toBe(false);
    expect(
      verifyGetTokenSignature!({ ...body, TokenType: 'khac.api' }, now.getTime()),
    ).toBe(false);
    expect(
      verifyGetTokenSignature!(
        { ...body, bffNonce: 'AAAAAAAAAAAAAAAAAAAAAA' },
        now.getTime(),
      ),
    ).toBe(false);
    // Hết cửa sổ ±5 phút: replay body chụp được bị từ chối.
    expect(verifyGetTokenSignature!(body, now.getTime() + 6 * 60 * 1000)).toBe(false);
    expect(verifyGetTokenSignature!(body, now.getTime() - 6 * 60 * 1000)).toBe(false);
    // Thiếu sig/nonce (caller unsigned) fail-closed ở verifier.
    const unsigned = {
      Account: body.Account,
      Password: body.Password,
      TokenType: body.TokenType,
      Timestamp: body.Timestamp,
    };
    expect(verifyGetTokenSignature!(unsigned, now.getTime())).toBe(false);
  });

  it('rotation: body ký secret cũ verify qua PREVIOUS, gỡ PREVIOUS thì bị từ chối', () => {
    const now = new Date();
    vi.stubEnv('BFF_SESSION_SECRET', PREVIOUS);
    const oldBody = buildGetTokenBody!('svc-test', md5('svc-test'), 'base.api', now);
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', PREVIOUS);
    expect(verifyGetTokenSignature!(oldBody, now.getTime())).toBe(true);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', '');
    expect(verifyGetTokenSignature!(oldBody, now.getTime())).toBe(false);
  });

  it('chưa đặt secret mạnh ngoài production: body staged đúng 4 khóa như cũ', () => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    const body = buildGetTokenBody!('svc-test', md5('svc-test'), 'base.api', new Date());
    expect(Object.keys(body).sort()).toEqual([
      'Account',
      'Password',
      'Timestamp',
      'TokenType',
    ]);
  });

  it('callBase xin token bằng body đã ký; hosp-api dùng client không retry cùng nonce', async () => {
    const bodies: Array<{ url: string; body: GetTokenBody }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body ?? '{}')) as GetTokenBody;
        bodies.push({ url: String(url), body });
        if (String(url).includes('/api/Auth/GetToken')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ code: 10000, sub_msg: null, data: { token: 'tok-2897' } }),
          };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ code: 10000, sub_msg: null, data: { ok: 1 } }),
        };
      }),
    );
    await expect(
      baseApi.callBase(
        'Dot2897_Probe',
        { keyword: 'x' },
        { identity: { userCode: '000000', userName: 'Quản trị' }, organizeId: 'org-1' },
        'any',
      ),
    ).resolves.toEqual({ ok: 1 });
    const tokenBodies = bodies.filter((b) => b.url.includes('/api/Auth/GetToken'));
    expect(tokenBodies).toHaveLength(1);
    expect(verifyGetTokenSignature!(tokenBodies[0].body)).toBe(true);
    // hosp-api: GetToken nay đã ký + nonce dedupe backend nên
    // không retry gửi lại cùng body (signedHospClient).
    const hosp = readApp('src/lib/hosp-api.ts');
    expect(hosp).toContain('buildGetTokenBody(');
    expect(hosp).toContain('signedHospClient().post(\n    \'/api/Auth/GetToken\'');
    expect(hosp).not.toContain('maxRetries: 1');
  });

  it('backend verify GetToken trước CheckPwd, cùng dual-secret + nonce store', () => {
    const verifier = readApi(join('Envelope', 'IdentitySigVerifier.cs'));
    expect(verifier).toContain('VerifyGetToken');
    expect(verifier).toContain('ohis-next-gettoken:base-hosp:v1');
    expect(verifier).toContain('ohis:gettoken-nonce:base-hosp:v1:');
    const auth = readApi(join('Controllers', 'AuthController.cs'));
    expect(auth).toContain('VerifyGetTokenSig');
    expect(auth.indexOf('VerifyGetTokenSig')).toBeLessThan(auth.indexOf('CheckPwd(req.Account'));
    // GetTokenbyProxy giữ nguyên cổng Authorized, không ép sig.
    const proxy = auth.slice(auth.indexOf('GetTokenbyProxy'), auth.indexOf('[HttpPost("GetToken")]'));
    expect(proxy).toContain('Authorized(ident');
    expect(proxy).not.toContain('VerifyGetTokenSig');
    // Raw body GetToken cần EnableBuffering như đường ký khác.
    expect(readApi('Program.cs')).toContain('"/api/Auth"');
  });
});

describe('dot2897 negotiate ràng hubTicket', () => {
  it('BFF mint ticket trước negotiate và gửi kèm query hubticket', () => {
    const route = readApp('src/app/api/thong-bao/route.ts');
    expect(route).toContain("negotiateUrl.searchParams.set('hubticket', hubTicket)");
    expect(route.indexOf('mintNoticeHubTicket({ orgId: organizeId, user, appId })')).toBeLessThan(
      route.indexOf('await fetch(negotiateUrl'),
    );
    // Ticket trả browser là cùng ticket đã ràng negotiate
    // (không mint ticket thứ hai sau upstream).
    expect(route.match(/mintNoticeHubTicket\(/g)).toHaveLength(1);
  });

  it('backend middleware verify ticket negotiate trước MapHub, dùng chung verifier với hub', () => {
    const program = readApi('Program.cs');
    expect(program).toContain('/signalr/negotiate');
    expect(program).toContain('NoticeHubTicketVerifier.Validate');
    expect(program.indexOf('NoticeHubTicketVerifier.Validate')).toBeLessThan(
      program.indexOf('MapHub<NoticeHub>("/signalr")'),
    );
    const verifierPath = join(hospApi, 'Hubs', 'NoticeHubTicketVerifier.cs');
    expect(existsSync(verifierPath)).toBe(true);
    const verifier = readFileSync(verifierPath, 'utf8');
    expect(verifier).toContain('NOTICE_HUB_TICKET_SECRET_PREVIOUS');
    expect(verifier).toContain('FixedTimeEquals');
    const hub = readApi(join('Hubs', 'NoticeHub.cs'));
    expect(hub).toContain('NoticeHubTicketVerifier.Validate');
  });
});

describe('dot2897 health unsigned + registry/checklist', () => {
  it('registry ghi audit từng route, compensating health/proxy, checklist diễn tập rotation', () => {
    const doc = readApp('docs/identity-sig-registry.md');
    for (const needle of [
      'dot-2897',
      'bffSig',
      'hubticket',
      'GetTokenbyProxy',
      'SitePdsAPIHelper',
      'compensating',
      'Checklist diễn tập rotation',
      'web-checker',
      'rollback',
      'IDENTITY_SIG_INVALID',
      '401',
      'health probe',
      'dot2897-basehosp-review159-x04x09-unsigned.test.ts',
    ]) {
      expect(doc).toContain(needle);
    }
    // Không còn tuyên bố negotiate/GetToken là residual unsigned.
    expect(doc).not.toContain('Negotiate chưa ràng ticket + GetToken unsigned');
    expect(doc).not.toContain('Unsigned ở bước negotiate (residual)');
  });
});
