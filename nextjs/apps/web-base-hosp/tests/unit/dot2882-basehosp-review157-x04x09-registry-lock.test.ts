import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { callBase, verifyGetTokenSignature, type BaseCallContext } from '@/lib/base-api';
import { verifyIdentityEnvelope } from '@/lib/session-identity-guard';

/**
 * dot-2882 (review157 slice3, X-04/X-09): rà lại registry
 * identitySig sau dot-2866 (backend verify Base) + dot-2875
 * (ký suppliers/notice). Planning/Review senior tự approve:
 * họ nghiệp vụ BFF -> 5333 đã ký hết; còn unsigned đúng 3 họ
 * có lý do (Auth/GetToken cấp token bằng credential dịch vụ,
 * signalr/negotiate chưa ràng ticket ở bước negotiate, health
 * probe GET origin không identity/dữ liệu) + residual vận hành
 * rotation đơn-secret / nonce dedupe trong process. Ký tiếp
 * GetToken/negotiate cần sửa hosp-api/thong-bao/AuthController/
 * Program ngoài phạm vi disjoint slice này và chạm caller
 * web-base-web/web-sett chưa ký — không làm nửa vời; thay vào
 * đó khóa registry bằng test quét máy (call site 5333 + route
 * controller backend là tập đóng, thêm đường mới là đỏ) và sửa
 * khuyết thật tìm được khi rà nonce: postBase retry transport
 * (mạng/5xx/JSON hỏng) gửi lại CÙNG envelope/nonce đã ký, nên
 * lần thử đầu đã tới backend tiêu nonce mà response mất/5xx thì
 * retry bị dedupe replay từ chối IDENTITY_SIG_INVALID. Nay mỗi
 * attempt dựng envelope/nonce mới (GetToken unsigned giữ nguyên
 * body/retry như cũ).
 */

const CTX: BaseCallContext = {
  identity: { userCode: '000000', userName: 'Quản trị' },
  organizeId: 'org-1',
};
const STRONG = 'dot2882-secret-du-dai-32-ky-tu-tro-len';

const appRoot = process.cwd();
const repoRoot = join(appRoot, '..', '..', '..');
const hospApi = join(repoRoot, 'Newtouch.HIS.Base', 'Newtouch.HIS.Base.HOSP.API');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const readApi = (rel: string) => readFileSync(join(hospApi, rel), 'utf8');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const srcFiles = walk(join(appRoot, 'src')).filter((p) => /\.tsx?$/.test(p));
const relSrc = (p: string) => relative(appRoot, p).split('\\').join('/');
const filesContaining = (needle: string) =>
  srcFiles
    .filter((p) => readFileSync(p, 'utf8').includes(needle))
    .map(relSrc)
    .sort();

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

describe('dot2882 nonce: retry transport Base dựng envelope mới', () => {
  it('attempt 5xx rồi thành công: nonce/sig khác nhau, cả hai verify; GetToken ký bffSig (dot-2897)', async () => {
    const bodies: Array<{ url: string; body: Record<string, unknown> }> = [];
    let baseAttempts = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        bodies.push({ url: String(url), body });
        if (String(url).includes('/api/Auth/GetToken')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ code: 10000, sub_msg: null, data: { token: 'tok-test' } }),
          };
        }
        baseAttempts += 1;
        if (baseAttempts === 1) {
          return { ok: false, status: 500, json: async () => ({}) };
        }
        return {
          ok: true,
          status: 200,
          json: async () => ({ code: 10000, sub_msg: null, data: { ok: 1 } }),
        };
      }),
    );

    await expect(callBase('Dot2882_Probe', { keyword: 'x' }, CTX, 'any')).resolves.toEqual({
      ok: 1,
    });

    const tokenBodies = bodies.filter((b) => b.url.includes('/api/Auth/GetToken'));
    // Token cache dùng chung trong file test: lần đầu phải có
    // đúng 1 GetToken; dot-2897 body ký bffNonce/bffSig verify
    // đúng (trước đây unsigned đúng 4 khóa).
    expect(tokenBodies).toHaveLength(1);
    expect(Object.keys(tokenBodies[0].body).sort()).toEqual([
      'Account',
      'Password',
      'Timestamp',
      'TokenType',
      'bffNonce',
      'bffSig',
    ]);
    expect(verifyGetTokenSignature(tokenBodies[0].body)).toBe(true);

    const baseBodies = bodies
      .filter((b) => b.url.includes('/api/Base/Dot2882_Probe'))
      .map((b) => b.body);
    expect(baseBodies).toHaveLength(2);
    expect(baseBodies[0].identityNonce).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(baseBodies[1].identityNonce).toMatch(/^[A-Za-z0-9_-]{22}$/);
    // Khuyết dot-2882: retry cùng nonce bị backend dedupe replay
    // từ chối khi attempt đầu đã tiêu nonce.
    expect(baseBodies[1].identityNonce).not.toBe(baseBodies[0].identityNonce);
    expect(baseBodies[1].identitySig).not.toBe(baseBodies[0].identitySig);
    for (const body of baseBodies) {
      expect(body.keyword).toBe('x');
      expect(verifyIdentityEnvelope(body, 'Dot2882_Probe')).toBe(true);
    }
  });
});

describe('dot2882 registry khóa tập đóng đường BFF -> 5333', () => {
  it('call site hospApiUrl/HOSP_API_URL đúng tập đã đăng ký, không đường lén mới', () => {
    expect(filesContaining('hospApiUrl()')).toEqual([
      'src/app/api/thong-bao/route.ts',
      'src/lib/base-api.ts',
      'src/lib/env.ts',
      'src/lib/hosp-api.ts',
    ]);
    expect(filesContaining('process.env.HOSP_API_URL')).toEqual([
      'src/app/api/connection-status/route.ts',
    ]);
    // Path upstream literal trong hai client 5333 là tập đóng:
    // Base (ký) + GetToken (unsigned cấp token) ở base-api;
    // GetToken + suppliers/notice (ký) ở hosp-api.
    const upstreamPaths = (rel: string) =>
      [...readApp(rel).matchAll(/'(\/api\/[^']+)'/g)].map((m) => m[1]).sort();
    expect(upstreamPaths('src/lib/base-api.ts')).toEqual(['/api/Auth/GetToken']);
    expect(readApp('src/lib/base-api.ts')).toContain('`/api/Base/${action}`');
    expect(upstreamPaths('src/lib/hosp-api.ts')).toEqual([
      '/api/Auth/GetToken',
      '/api/MedicineSupplier/Query',
      '/api/notice/sendNoticeToUser',
    ]);
    // Client ký không retry cùng nonce; dot-2897 GetToken cũng
    // ký nên bỏ hẳn client retry 1 gửi lại cùng body.
    const hosp = readApp('src/lib/hosp-api.ts');
    expect(hosp).toContain('maxRetries: 0');
    expect(hosp).not.toContain('maxRetries: 1');
  });

  it('negotiate ràng hubticket (dot-2897): mint trước, middleware + hub verify', () => {
    const route = readApp('src/app/api/thong-bao/route.ts');
    expect(route).toContain("negotiateUrl.searchParams.set('user', user)");
    expect(route).toContain("negotiateUrl.searchParams.set('hubticket', hubTicket)");
    // Ticket mint trước negotiate, production thiếu secret
    // chặn trước upstream.
    expect(route.indexOf('productionIdentitySecretError()')).toBeLessThan(
      route.indexOf('await fetch(negotiateUrl'),
    );
    expect(route.indexOf('mintNoticeHubTicket({ orgId: organizeId, user, appId })')).toBeLessThan(
      route.indexOf('await fetch(negotiateUrl'),
    );
    const hub = readApi(join('Hubs', 'NoticeHub.cs'));
    expect(hub).toContain('NoticeHubTicketVerifier.Validate');
    expect(hub).toContain('Q("hubticket")');
    const verifier = readApi(join('Hubs', 'NoticeHubTicketVerifier.cs'));
    expect(verifier).toContain('NOTICE_HUB_TICKET_SECRET');
    const program = readApi('Program.cs');
    expect(program).toContain('NoticeHubTicketVerifier.Validate');
    expect(program.indexOf('NoticeHubTicketVerifier.Validate')).toBeLessThan(
      program.indexOf('MapHub<NoticeHub>("/signalr")'),
    );
  });

  it('controller backend 5333 là tập đóng; verify chỉ ở 3 họ đã ký', () => {
    const controllers = readdirSync(join(hospApi, 'Controllers'))
      .filter((f) => f.endsWith('Controller.cs'))
      .sort();
    expect(controllers).toEqual([
      'AuthController.cs',
      'BaseController.cs',
      'ChargeCategoryController.cs',
      'ItemsController.cs',
      'MedicineController.cs',
      'MedicineFormulationController.cs',
      'MedicineStorageIOModeController.cs',
      'MedicineSupplierController.cs',
      'NoticeController.cs',
      'WardController.cs',
    ]);
    // BaseController partials nằm ngoài mẫu *Controller.cs trên.
    const routes = walk(join(hospApi, 'Controllers'))
      .filter((p) => p.endsWith('.cs'))
      .flatMap((p) =>
        [...readFileSync(p, 'utf8').matchAll(/\[Route\("([^"]+)"\)\]/g)].map((m) => m[1]),
      )
      .sort();
    expect(routes).toEqual([
      'api/Auth',
      'api/Base',
      'api/ChargeCategory',
      'api/Items',
      'api/Medicine',
      'api/MedicineFormulation',
      'api/MedicineStorageIOMode',
      'api/MedicineSupplier',
      'api/Ward',
      'api/notice',
    ]);
    for (const signed of ['MedicineSupplierController.cs', 'NoticeController.cs']) {
      expect(readApi(join('Controllers', signed))).toContain('VerifyIdentitySig');
    }
    expect(readApi(join('Controllers', 'BaseController.cs'))).toContain(
      'IdentitySigVerifier.Verify(',
    );
    // dot-2897: Auth verify bffSig GetToken; họ không caller
    // BFF web-base-hosp còn lại chưa verify, registry cấm thêm
    // caller khi chưa ký.
    expect(readApi(join('Controllers', 'AuthController.cs'))).toContain('VerifyGetTokenSig');
    for (const unsigned of [
      'ChargeCategoryController.cs',
      'ItemsController.cs',
      'MedicineController.cs',
      'MedicineFormulationController.cs',
      'MedicineStorageIOModeController.cs',
      'WardController.cs',
    ]) {
      expect(readApi(join('Controllers', unsigned))).not.toContain('VerifyIdentitySig');
      expect(readApi(join('Controllers', unsigned))).not.toContain('IdentitySigVerifier');
    }
  });

  it('rotation/nonce: dot-2890 dual-secret PREVIOUS + Redis, không OLD/NEXT lén', () => {
    // dot-2890 (review158) thay residual dot-2882: dual-secret
    // window tường minh + nonce Redis multi-instance; khóa tập
    // đóng giữ nguyên, chỉ kỳ vọng cập nhật theo trạng thái mới
    // (chi tiết hành vi ở test dot2890).
    const signingFiles = [
      readApp('src/lib/env.ts'),
      readApp('src/lib/base-api.ts'),
      readApp('src/lib/notice-hub-ticket.ts'),
      readApi(join('Envelope', 'IdentitySigVerifier.cs')),
      readApi(join('Hubs', 'NoticeHub.cs')),
      readApi(join('Hubs', 'NoticeHubTicketVerifier.cs')),
    ].join('\n');
    expect(signingFiles).toContain('BFF_SESSION_SECRET_PREVIOUS');
    expect(signingFiles).toContain('NOTICE_HUB_TICKET_SECRET_PREVIOUS');
    expect(signingFiles).not.toMatch(/BFF_SESSION_SECRET_(OLD|NEXT)/);
    expect(signingFiles).not.toMatch(/NOTICE_HUB_TICKET_SECRET_(OLD|NEXT)/);
    const verifier = readApi(join('Envelope', 'IdentitySigVerifier.cs'));
    expect(verifier).toContain('ConcurrentDictionary<string, DateTimeOffset> SeenNonces');
    expect(verifier).toContain('MaxNonceCache = 100000');
    expect(verifier).toContain('StackExchange');
    expect(verifier).toContain('When.NotExists');
  });

  it('registry ghi audit dot-2882 + residual/promote criteria chính xác', () => {
    const doc = readApp('docs/identity-sig-registry.md');
    for (const needle of [
      'dot-2882',
      'retry transport',
      'envelope/nonce mới',
      'Auth/GetToken',
      'signalr/negotiate',
      'health probe',
      'web-base-web',
      'web-sett',
      'dual-secret',
      'multi-instance',
      'IDENTITY_SIG_INVALID',
      'dot2882-basehosp-review157-x04x09-registry-lock.test.ts',
    ]) {
      expect(doc).toContain(needle);
    }
  });
});
