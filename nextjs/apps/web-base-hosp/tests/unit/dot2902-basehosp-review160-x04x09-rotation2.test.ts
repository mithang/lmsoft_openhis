import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as baseApi from '@/lib/base-api';
import { verifyNoticeHubTicket } from '@/lib/notice-hub-ticket';

/**
 * dot-2902 (review160 slice3, X-04/X-09): diễn tập rotation
 * pha 2 THẬT (dual-secret) sau dot-2897. Checklist registry
 * dot-2897 là văn xuôi — web-checker/parent chạy tay dễ in
 * secret/token, dùng credential thật hoặc probe ghi. Slice
 * này khóa script chạy được
 * scripts/rotation-phase2-probe.mjs + runbook vận hành:
 * - mặc định dry-run KHÔNG mạng/login/ghi: kiểm cặp
 *   current+PREVIOUS ký/verify chéo identitySig + bffSig
 *   GetToken + hubTicket negotiate, secret sai/hết hạn bị
 *   từ chối; --ephemeral tự sinh secret trong bộ nhớ cho
 *   harness, không bao giờ in giá trị.
 * - --live (phải kèm --confirm-phase2, cấm --ephemeral)
 *   probe write-free bằng identity/account ZZFAKE + mật
 *   khẩu ngẫu nhiên: unsigned/sig giả -> IDENTITY_SIG_INVALID
 *   (negotiate 401), ký PREVIOUS/hiện tại -> qua cổng sig
 *   rồi dừng ở AUTH_FAILED (GetToken) / TOKEN_IS_EXPIRED
 *   (Base, token giả) / 200 negotiate (không in
 *   connectionToken), replay cùng nonce -> bị dedupe.
 *   Phân biệt sub_code chứng minh cửa sổ dual-secret live
 *   mà không cần credential thật, không cấp token, không
 *   chạm action nghiệp vụ/DB ghi.
 * - canonical của script khóa chéo với lib TS thật
 *   (verifyIdentitySignature/verifyGetTokenSignature/
 *   verifyNoticeHubTicket) để script không trôi hợp đồng.
 * Không tự promote X-04/X-09: live pha 1-3 + deploy thuộc
 * parent/web-checker theo runbook.
 */

const CURRENT = 'dot2902-secret-moi-du-dai-32-ky-tu-tro';
const PREVIOUS = 'dot2902-secret-cu-du-dai-32-ky-tu-tro-len';
const WRONG = 'dot2902-secret-sai-du-dai-32-ky-tu-tro-le';
const appRoot = process.cwd();
const scriptPath = join(appRoot, 'scripts/rotation-phase2-probe.mjs');
const readApp = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

type ProbeModule = Record<string, unknown> & {
  PROBE_ACCOUNT: string;
  PROBE_ORG_ID: string;
  PROBE_USER: string;
  PROBE_APP_ID: string;
  PROBE_ACTION: string;
  buildIdentityEnvelope: (o: Record<string, unknown>) => Record<string, unknown>;
  buildGetTokenProbeBody: (o: Record<string, unknown>) => Record<string, unknown>;
  verifyGetTokenProbeBody: (
    body: unknown,
    secrets: string[],
    nowMs: number,
  ) => boolean;
  mintHubTicketProbe: (o: Record<string, unknown>) => string;
  resolveSecretPairs: (
    env: Record<string, string>,
    o?: Record<string, unknown>,
  ) => {
    identity: { current: string; previous: string };
    notice: { current: string; previous: string };
    ephemeral: boolean;
  };
  planPhase2Probes: () => Array<Record<string, unknown>>;
  runDryRun: (o: Record<string, unknown>) => {
    ok: boolean;
    mode: string;
    checks: Array<{ id: string; pass: boolean }>;
  };
  parseArgs: (argv: string[]) => Record<string, unknown>;
  validateBaseUrl: (raw: string) => string;
  runLiveProbes: (o: Record<string, unknown>) => Promise<{
    ok: boolean;
    mode: string;
    checks: Array<{ id: string; pass: boolean; observed: string }>;
  }>;
};

async function loadProbe(): Promise<ProbeModule> {
  expect(existsSync(scriptPath)).toBe(true);
  return (await import(pathToFileURL(scriptPath).href)) as ProbeModule;
}

const md5 = (v: string) => createHash('md5').update(v, 'utf-8').digest('hex');

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', CURRENT);
  vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', PREVIOUS);
  vi.stubEnv('HOSP_API_URL', 'http://127.0.0.1:5333');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('dot2902 script diễn tập rotation pha 2', () => {
  it('kế hoạch probe pha 2 đủ họ, write-free, không credential thật', async () => {
    const probe = await loadProbe();
    const plan = probe.planPhase2Probes();
    expect(plan.map((p) => p.id)).toEqual([
      'health-origin-unsigned',
      'gettoken-unsigned',
      'gettoken-fake-sig',
      'gettoken-previous',
      'gettoken-current',
      'gettoken-replay-current',
      'base-unsigned',
      'base-previous',
      'base-current',
      'base-replay-current',
      'negotiate-no-ticket',
      'negotiate-fake-ticket',
      'negotiate-previous-ticket',
      'negotiate-current-ticket',
      'negotiate-other-identity-ticket',
    ]);
    for (const item of plan) {
      expect(item.writeFree).toBe(true);
      expect(item.realCredential).toBe(false);
    }
    expect(probe.PROBE_ACCOUNT).toContain('ZZFAKE');
    expect(probe.PROBE_USER).toContain('ZZFAKE');
    expect(probe.PROBE_ORG_ID).toContain('ZZFAKE');
    // Script không đọc credential dịch vụ, không login, secret
    // chỉ qua env (không argv), fetch có timeout + không theo
    // redirect (ticket/token không rò sang host khác).
    const src = readFileSync(scriptPath, 'utf8');
    expect(src).not.toContain('SVC_NEXTJS');
    expect(src).not.toContain('/login');
    expect(src).toContain("redirect: 'manual'");
    expect(src).toContain('AbortSignal.timeout');
    expect(src).toContain('ZZFAKE');
  });

  it('canonical script khớp lib TS: ký PREVIOUS verify qua cửa sổ dual-secret', async () => {
    const probe = await loadProbe();
    const now = new Date();
    const envelope = probe.buildIdentityEnvelope({ secret: PREVIOUS, now });
    expect(envelope.identitySig).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(
      baseApi.verifyIdentitySignature(
        {
          userCode: String(envelope.userCode),
          userName: String(envelope.userName),
        },
        String(envelope.OrganizeId),
        String(envelope.Timestamp),
        String(envelope.identitySig),
        {
          action: probe.PROBE_ACTION,
          nonce: String(envelope.identityNonce),
          payloadHash: baseApi.identityPayloadHash({}),
        },
      ),
    ).toBe(true);

    const body = probe.buildGetTokenProbeBody({ secret: PREVIOUS, now });
    expect(body.Account).toBe(probe.PROBE_ACCOUNT);
    expect(baseApi.verifyGetTokenSignature(body, now.getTime())).toBe(true);
    // Chiều ngược: body lib TS ký hiện tại, script verify được.
    const tsBody = baseApi.buildGetTokenBody('svc-test', md5('svc-test'), 'base.api', now);
    expect(probe.verifyGetTokenProbeBody(tsBody, [CURRENT, PREVIOUS], now.getTime())).toBe(
      true,
    );
    expect(probe.verifyGetTokenProbeBody(tsBody, [WRONG], now.getTime())).toBe(false);

    const ticket = probe.mintHubTicketProbe({ secret: PREVIOUS, nowMs: now.getTime() });
    expect(
      verifyNoticeHubTicket(
        ticket,
        { orgId: probe.PROBE_ORG_ID, user: probe.PROBE_USER, appId: probe.PROBE_APP_ID },
        now.getTime(),
      ),
    ).toBe(true);
  });

  it('dry-run ephemeral + env đều PASS, output không chứa secret/sig/ticket', async () => {
    const probe = await loadProbe();
    const ephemeral = probe.runDryRun({ env: {}, ephemeral: true });
    expect(ephemeral.mode).toBe('dry-run');
    expect(ephemeral.ok).toBe(true);
    expect(ephemeral.checks.every((c) => c.pass)).toBe(true);
    expect(ephemeral.checks.map((c) => c.id)).toContain('gettoken-previous');
    expect(ephemeral.checks.map((c) => c.id)).toContain('ticket-previous');

    const fromEnv = probe.runDryRun({
      env: {
        BFF_SESSION_SECRET: CURRENT,
        BFF_SESSION_SECRET_PREVIOUS: PREVIOUS,
      },
    });
    expect(fromEnv.ok).toBe(true);
    const json = JSON.stringify(fromEnv);
    expect(json).not.toContain(CURRENT);
    expect(json).not.toContain(PREVIOUS);
    expect(json).not.toMatch(/[A-Za-z0-9_-]{43}/);
    expect(json).not.toContain('v1.');
  });

  it('cấu hình pha 2 hỏng fail-closed, lỗi chỉ nêu tên biến không nêu giá trị', async () => {
    const probe = await loadProbe();
    // Thiếu PREVIOUS = chưa ở pha 2, không diễn tập được.
    expect(() =>
      probe.resolveSecretPairs({ BFF_SESSION_SECRET: CURRENT }),
    ).toThrow(/BFF_SESSION_SECRET_PREVIOUS/);
    // PREVIOUS trùng hiện tại / quá ngắn.
    expect(() =>
      probe.resolveSecretPairs({
        BFF_SESSION_SECRET: CURRENT,
        BFF_SESSION_SECRET_PREVIOUS: CURRENT,
      }),
    ).toThrow(/PREVIOUS/);
    expect(() =>
      probe.resolveSecretPairs({
        BFF_SESSION_SECRET: CURRENT,
        BFF_SESSION_SECRET_PREVIOUS: 'ngan',
      }),
    ).toThrow(/PREVIOUS/);
    // NOTICE pair đặt lệch identity pair: BFF mint bằng
    // BFF_SESSION_SECRET nên lệch là cấu hình gãy thật, script
    // không được che bằng cách ký ticket theo NOTICE pair.
    let message = '';
    try {
      probe.resolveSecretPairs({
        BFF_SESSION_SECRET: CURRENT,
        BFF_SESSION_SECRET_PREVIOUS: PREVIOUS,
        NOTICE_HUB_TICKET_SECRET: WRONG,
        NOTICE_HUB_TICKET_SECRET_PREVIOUS: PREVIOUS,
      });
    } catch (err) {
      message = String(err);
    }
    expect(message).toContain('NOTICE_HUB_TICKET_SECRET');
    expect(message).not.toContain(WRONG);
    expect(message).not.toContain(CURRENT);
    // NOTICE chỉ đặt một nửa cũng fail-closed.
    expect(() =>
      probe.resolveSecretPairs({
        BFF_SESSION_SECRET: CURRENT,
        BFF_SESSION_SECRET_PREVIOUS: PREVIOUS,
        NOTICE_HUB_TICKET_SECRET: CURRENT,
      }),
    ).toThrow(/NOTICE_HUB_TICKET_SECRET_PREVIOUS/);
  });

  it('cổng an toàn CLI/URL: live cần xác nhận, cấm ephemeral live, http chỉ loopback', async () => {
    const probe = await loadProbe();
    expect(probe.parseArgs([])).toMatchObject({ mode: 'dry-run', ephemeral: false });
    expect(probe.parseArgs(['--ephemeral'])).toMatchObject({
      mode: 'dry-run',
      ephemeral: true,
    });
    expect(() => probe.parseArgs(['--live'])).toThrow(/confirm-phase2/);
    expect(() =>
      probe.parseArgs(['--live', '--confirm-phase2', '--ephemeral']),
    ).toThrow(/ephemeral/);
    expect(() => probe.parseArgs(['--secret', CURRENT])).toThrow();
    expect(probe.validateBaseUrl('http://127.0.0.1:5333/')).toBe(
      'http://127.0.0.1:5333',
    );
    expect(probe.validateBaseUrl('https://hosp.example.vn:5333')).toBe(
      'https://hosp.example.vn:5333',
    );
    expect(() => probe.validateBaseUrl('http://hosp.example.vn:5333')).toThrow();
    expect(() => probe.validateBaseUrl('http://user:pass@127.0.0.1:5333')).toThrow();
    expect(() => probe.validateBaseUrl('http://127.0.0.1:5333/?x=1')).toThrow();
  });
});

describe('dot2902 live probe qua mock backend pha 2', () => {
  function mockBackend(overrides: Record<number, unknown> = {}) {
    const requests: Array<{ url: string; init?: RequestInit }> = [];
    const envelope = (sub: string) => ({
      status: 200,
      json: async () => ({ code: 40004, sub_code: sub, sub_msg: 'x', data: null }),
      text: async () => '',
    });
    const sequence: unknown[] = [
      { status: 404, json: async () => ({}), text: async () => '' },
      envelope('IDENTITY_SIG_INVALID'),
      envelope('IDENTITY_SIG_INVALID'),
      envelope('AUTH_FAILED'),
      envelope('AUTH_FAILED'),
      envelope('IDENTITY_SIG_INVALID'),
      envelope('IDENTITY_SIG_INVALID'),
      envelope('TOKEN_IS_EXPIRED'),
      envelope('TOKEN_IS_EXPIRED'),
      envelope('IDENTITY_SIG_INVALID'),
      { status: 401, json: async () => ({}), text: async () => '' },
      { status: 401, json: async () => ({}), text: async () => '' },
      {
        status: 200,
        json: async () => ({ connectionToken: 'mock-connection-token-2902' }),
        text: async () => '',
      },
      {
        status: 200,
        json: async () => ({ connectionToken: 'mock-connection-token-2902' }),
        text: async () => '',
      },
      { status: 401, json: async () => ({}), text: async () => '' },
    ];
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      const idx = requests.length;
      requests.push({ url: String(url), init });
      return overrides[idx] ?? sequence[idx];
    });
    return { requests, fetchImpl };
  }

  it('pha 2 đúng: mọi check PASS, replay gửi lại nguyên body, output khử secret/token', async () => {
    const probe = await loadProbe();
    const { requests, fetchImpl } = mockBackend();
    const result = await probe.runLiveProbes({
      baseUrl: 'http://127.0.0.1:5333',
      env: {
        BFF_SESSION_SECRET: CURRENT,
        BFF_SESSION_SECRET_PREVIOUS: PREVIOUS,
      },
      fetchImpl,
    });
    expect(result.mode).toBe('live');
    expect(result.ok).toBe(true);
    expect(result.checks).toHaveLength(15);
    expect(result.checks.every((c) => c.pass)).toBe(true);
    expect(requests).toHaveLength(15);

    const bodies = requests.map((r) =>
      r.init?.body ? (JSON.parse(String(r.init.body)) as Record<string, unknown>) : null,
    );
    // GetToken probe dùng account ZZFAKE, không credential thật.
    for (const i of [1, 2, 3, 4, 5]) {
      expect(bodies[i]?.Account).toBe(probe.PROBE_ACCOUNT);
    }
    expect(bodies[1]).not.toHaveProperty('bffSig');
    expect(bodies[3]).toHaveProperty('bffSig');
    // Replay = nguyên văn body current (cùng nonce).
    expect(bodies[5]).toEqual(bodies[4]);
    expect(bodies[9]).toEqual(bodies[8]);
    // Negotiate: không ticket / có ticket đúng identity ZZFAKE.
    expect(requests[10].url).not.toContain('hubticket');
    expect(requests[12].url).toContain('hubticket=v1.');
    expect(requests[12].url).toContain(`user=${probe.PROBE_USER}`);

    const json = JSON.stringify(result);
    for (const leaked of [
      CURRENT,
      PREVIOUS,
      'mock-connection-token-2902',
      String(bodies[4]?.bffSig),
      String(bodies[4]?.Password),
      String(bodies[8]?.identitySig),
    ]) {
      expect(json).not.toContain(leaked);
    }
    const ticket = new URL(requests[12].url).searchParams.get('hubticket') ?? '';
    expect(ticket).not.toBe('');
    expect(json).not.toContain(ticket);
  });

  it('backend staged (chưa bật secret): unsigned qua cổng sig -> script báo FAIL', async () => {
    const probe = await loadProbe();
    const staged = {
      status: 200,
      json: async () => ({ code: 40004, sub_code: 'AUTH_FAILED', data: null }),
      text: async () => '',
    };
    const { fetchImpl } = mockBackend({ 1: staged });
    const result = await probe.runLiveProbes({
      baseUrl: 'http://127.0.0.1:5333',
      env: {
        BFF_SESSION_SECRET: CURRENT,
        BFF_SESSION_SECRET_PREVIOUS: PREVIOUS,
      },
      fetchImpl,
    });
    expect(result.ok).toBe(false);
    expect(result.checks.find((c) => c.id === 'gettoken-unsigned')?.pass).toBe(false);
  });
});

describe('dot2902 runbook vận hành rotation pha 2', () => {
  it('runbook + registry + package script khóa, không chứa giá trị secret', () => {
    const runbookPath = join(appRoot, 'docs/rotation-phase2-runbook.md');
    expect(existsSync(runbookPath)).toBe(true);
    const runbook = readFileSync(runbookPath, 'utf8');
    for (const needle of [
      'dot-2902',
      'pha 2',
      'scripts/rotation-phase2-probe.mjs',
      '--dry-run',
      '--ephemeral',
      '--live',
      '--confirm-phase2',
      'BFF_SESSION_SECRET_PREVIOUS',
      'NOTICE_HUB_TICKET_SECRET_PREVIOUS',
      'IDENTITY_SIG_INVALID',
      'AUTH_FAILED',
      'TOKEN_IS_EXPIRED',
      '401',
      'ZZFAKE',
      'rollback',
      'pha 3',
      '15 phút',
      '90 ngày',
      'web-base-web',
      'cookie',
    ]) {
      expect(runbook).toContain(needle);
    }
    expect(runbook).not.toContain(CURRENT);
    expect(runbook).not.toContain(PREVIOUS);

    const registry = readApp('docs/identity-sig-registry.md');
    expect(registry).toContain('dot-2902');
    expect(registry).toContain('rotation-phase2-probe.mjs');
    expect(registry).toContain('rotation-phase2-runbook.md');

    const pkg = JSON.parse(readApp('package.json')) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts['probe:rotation-phase2']).toBe(
      'node scripts/rotation-phase2-probe.mjs',
    );
  });
});
