import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildBaseEnvelope } from '@/lib/base-api';
import { baseBffGet } from '@/lib/base-bff';
import { SESSION_COOKIE } from '@/lib/cookies';
import { createSession } from '@/lib/session';
import {
  productionIdentitySecretError,
  stripClientIdentitySignature,
  verifyIdentityEnvelope,
} from '@/lib/session-identity-guard';

/**
 * dot-2807 (review145 slice6, X-04/X-09 residual sau dot-2801).
 * Quy trình 6 bước, senior tự approve:
 * - Planning/Review: sessionSecret() fail-closed nhưng 0 caller,
 *   identitySigningSecret() production thiếu/ngắn chỉ trả null ->
 *   envelope không ký lặng lẽ và launcher production không kiểm
 *   BFF_SESSION_SECRET nên portal vẫn khởi động/chạy unsigned.
 *   sanitizeBasePayload chưa cấm identitysig: biến thể hoa-thường
 *   + lồng entity/mảng sống sót cạnh identitySig thật của BFF
 *   (backend .NET bind không phân biệt hoa-thường -> mơ hồ).
 *   verifyIdentitySignature có sẵn nhưng chưa có verify ở tầng
 *   envelope BFF (đúng 1 khóa sig, TokenType, kiểu trường).
 * - Quyết định senior: production thiếu secret hợp lệ thì
 *   launcher web-base-hosp từ chối khởi động VÀ dispatch /api/base
 *   502 IDENTITY_CONFIG trước upstream (fail-closed hai lớp;
 *   parent đặt secret thật qua env/secret store trước deploy,
 *   không ghi giá trị vào repo). Client identitySig mọi hoa-
 *   thường/cấp lồng bị cắt tại BFF. verifyIdentityEnvelope là
 *   hợp đồng verify phía BFF cho backend slice1 đối chiếu:
 *   identity giả (đổi user/org), sig giả/trùng khóa, replay
 *   ngoài ±5 phút đều bị chặn. Không sửa C#, không nonce mới
 *   (replay trong cửa sổ + backend verify = residual slice1).
 */

const IDENTITY = { userCode: '000000', userName: 'Quản trị' };
const NOW = new Date('2026-12-26T10:00:00+07:00');
const STRONG = 'dot2807-secret-du-dai-32-ky-tu-tro-len';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('dot2807 production secret fail-closed (X-04/X-09)', () => {
  it('production thiếu/dev/ngắn/trắng -> lỗi; đủ dài hoặc ngoài production -> qua', () => {
    vi.stubEnv('NODE_ENV', 'production');
    for (const secret of ['', '   ', 'dev-only-change-me', '  dev-only-change-me ', 'ngan']) {
      vi.stubEnv('BFF_SESSION_SECRET', secret);
      expect(productionIdentitySecretError()).toMatch(/BFF_SESSION_SECRET/);
    }
    vi.stubEnv('BFF_SESSION_SECRET', `  ${STRONG}  `);
    expect(productionIdentitySecretError()).toBeNull();
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    expect(productionIdentitySecretError()).toBeNull();
  });

  it('dispatch /api/base production thiếu secret -> fail-closed trước upstream, 0 fetch', async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error('upstream không được gọi');
    });
    vi.stubGlobal('fetch', fetchMock);
    const { id } = createSession({
      userId: 'u-2807',
      userCode: '000000',
      userName: 'Quản trị',
      topOrganizeId: 'org-1',
    } as never);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    const req = new NextRequest(
      'http://127.0.0.1:3533/api/base?action=Organize_GetGridJson',
      { headers: { cookie: `${SESSION_COOKIE}=${id}` } },
    );
    const res = await baseBffGet(req);
    // dot-2817: guard session chặn bare production thiếu secret
    // ngay từ đầu (401) trước cả cổng IDENTITY_CONFIG của dispatch.
    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('dot2807 sanitize + verify identity envelope (X-09)', () => {
  it('cắt identitySig client mọi hoa-thường, lồng entity/mảng; giữ field nghiệp vụ', () => {
    const cleaned = stripClientIdentitySignature({
      keyword: 'a',
      identitySig: 'gia-1',
      IdentitySig: 'gia-2',
      entity: { IDENTITYSIG: 'gia-3', Name: 'Khoa' },
      rows: [{ identitysig: 'gia-4', Code: 'K1' }, [[{ IdentitySIG: 'gia-5' }]]],
    });
    expect(cleaned).toEqual({
      keyword: 'a',
      entity: { Name: 'Khoa' },
      rows: [{ Code: 'K1' }, [[{}]]],
    });
  });

  it('envelope thật qua; identity giả/sig giả/trùng khóa/replay cũ bị chặn', () => {
    vi.stubEnv('BFF_SESSION_SECRET', STRONG);
    const env = buildBaseEnvelope({}, 'tok', IDENTITY, 'org-1', NOW);
    expect(verifyIdentityEnvelope(env)).toBe(true);
    // Giả danh: đổi user/org sau khi ký.
    expect(verifyIdentityEnvelope({ ...env, userCode: '999999' })).toBe(false);
    expect(verifyIdentityEnvelope({ ...env, OrganizeId: 'org-khac' })).toBe(false);
    expect(verifyIdentityEnvelope({ ...env, userName: 'Người khác' })).toBe(false);
    // Sig giả / thiếu / sai TokenType / trùng khóa hoa-thường.
    expect(verifyIdentityEnvelope({ ...env, identitySig: 'A'.repeat(43) })).toBe(false);
    const { identitySig: _sig, ...unsigned } = env;
    void _sig;
    expect(verifyIdentityEnvelope(unsigned)).toBe(false);
    expect(verifyIdentityEnvelope({ ...env, TokenType: 'khac' })).toBe(false);
    expect(verifyIdentityEnvelope({ ...env, IdentitySig: env.identitySig })).toBe(false);
    expect(verifyIdentityEnvelope({ ...env, identitySig: 123 })).toBe(false);
    // Replay: envelope ký 1 giờ trước (ngoài ±5 phút) bị chặn.
    const stale = buildBaseEnvelope(
      {},
      'tok',
      IDENTITY,
      'org-1',
      new Date('2026-12-26T09:00:00+07:00'),
    );
    expect(verifyIdentityEnvelope(stale)).toBe(false);
    // Secret khác (backend/BFF lệch secret) không verify được.
    vi.stubEnv('BFF_SESSION_SECRET', 'dot2807-secret-khac-du-dai-32-ky-tu-x');
    expect(verifyIdentityEnvelope(env)).toBe(false);
  });
});

describe('dot2807 launcher fail-closed (X-04)', () => {
  function launcherRun(envLocal: string, extraEnv: Record<string, string> = {}) {
    const root = mkdtempSync(join(tmpdir(), 'dot2807-'));
    const appDir = join(root, 'apps', 'web-base-hosp');
    mkdirSync(join(appDir, '.next', 'standalone', 'apps', 'web-base-hosp'), {
      recursive: true,
    });
    mkdirSync(join(appDir, '.next', 'static'), { recursive: true });
    writeFileSync(join(appDir, '.next', 'BUILD_ID'), 'dot2807-fixture');
    writeFileSync(join(appDir, '.env.local'), envLocal);
    writeFileSync(
      join(appDir, '.next', 'standalone', 'apps', 'web-base-hosp', 'server.js'),
      "console.log('FIXTURE_STARTED');\n",
    );
    const script = resolve(__dirname, '../../../../deploy/run-next-portal.sh');
    try {
      const out = execFileSync('bash', [script, 'web-base-hosp'], {
        encoding: 'utf8',
        env: {
          ...process.env,
          ...extraEnv,
          OPENHIS_NEXT_ROOT: root,
          BFF_SESSION_SECRET: extraEnv.BFF_SESSION_SECRET ?? '',
        },
        timeout: 20000,
      });
      return { code: 0, out };
    } catch (e) {
      const err = e as { status?: number; stdout?: string; stderr?: string };
      return { code: err.status ?? 1, out: `${err.stdout ?? ''}${err.stderr ?? ''}` };
    }
  }

  it('thiếu/dev/ngắn/placeholder trong .env.local -> từ chối khởi động, không in secret', () => {
    for (const line of [
      '',
      'BFF_SESSION_SECRET=dev-only-change-me\n',
      'BFF_SESSION_SECRET=ngan\n',
      'BFF_SESSION_SECRET=<set-in-secret-store>\n',
      'BFF_SESSION_SECRET=   \n',
    ]) {
      const r = launcherRun(line);
      expect(r.code).not.toBe(0);
      expect(r.out).toMatch(/BFF_SESSION_SECRET/);
      expect(r.out).not.toContain('FIXTURE_STARTED');
      expect(r.out).not.toContain('dev-only-change-me');
    }
  });

  it('secret đủ dài qua .env.local (quote) hoặc env -> không bị chặn bởi secret', () => {
    const quoted = launcherRun(`BFF_SESSION_SECRET="${STRONG}"\n`);
    expect(quoted.out).not.toMatch(/thiếu BFF_SESSION_SECRET|BFF_SESSION_SECRET.*không hợp lệ/);
    // Cổng 3533 có thể đang có portal live: hoặc fixture start,
    // hoặc launcher chặn trùng cổng — cả hai đều qua vòng secret.
    expect(
      quoted.out.includes('FIXTURE_STARTED') || quoted.out.includes('đã có tiến trình nghe'),
    ).toBe(true);
    const viaEnv = launcherRun('', { BFF_SESSION_SECRET: STRONG });
    expect(
      viaEnv.out.includes('FIXTURE_STARTED') || viaEnv.out.includes('đã có tiến trình nghe'),
    ).toBe(true);
  });
});
