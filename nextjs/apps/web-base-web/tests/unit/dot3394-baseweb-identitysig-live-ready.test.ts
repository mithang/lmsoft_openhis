import { createHash, createHmac } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildBaseEnvelope,
  buildGetTokenBody,
  isBaseTokenInvalidError,
  BaseApiError,
} from '@/lib/base-api';
import {
  GET_TOKEN_SIG_DOMAIN,
  IDENTITY_SIG_DOMAIN,
} from '@/lib/identity-sig';

/**
 * dot-3394 (vòng 9 slice 1/6): sẵn sàng live cho identitySig
 * web-base-web theo docs/identity-sig-registry.md và đợt L1 của
 * docs/livecheck112-plan.md. Test này mô phỏng độc lập phía
 * kiểm chứng backend (IdentitySigVerifier.cs, HOSP.API 5333):
 * envelope ký đúng phải qua; probe âm không chạm cơ sở dữ liệu
 * (không ký, chữ ký giả, chữ ký của action khác, sửa payload sau
 * khi ký, phát lại cùng envelope/nonce, GetToken không ký hoặc
 * chữ ký giả) phải bị từ chối IDENTITY_SIG_INVALID. Đây là bằng
 * chứng sẵn sàng ở mức mã nguồn, KHÔNG phải PASS live: probe
 * thật trên máy chủ đang chạy thuộc đợt L1 của web-checker.
 * Secret trong test là giá trị giả cố định.
 */

const TEST_SECRET = 'dot3394-secret-gia-dung-cho-test-0123456789';
const IDENTITY = { userCode: '000000', userName: 'Quản trị hệ thống' };
const ORG = 'org-demo-1';
const ACTION = 'Organize_GetGridJson';

afterEach(() => {
  vi.unstubAllEnvs();
});

// --- Mô phỏng verifier backend (độc lập với hàm ký của BFF) ---

const ENVELOPE_KEYS = new Set([
  'token', 'tokentype', 'timestamp', 'organizeid',
  'usercode', 'username', 'identitysig', 'identitynonce',
]);

function stableJson(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null';
  }
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  const entries = Object.keys(value as Record<string, unknown>)
    .sort()
    .filter((k) => (value as Record<string, unknown>)[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${stableJson((value as Record<string, unknown>)[k])}`);
  return `{${entries.join(',')}}`;
}

function hmac(secret: string, parts: string[]): string {
  return createHmac('sha256', secret)
    .update(parts.map((p) => `${p.length}:${p}`).join('|'))
    .digest('base64url');
}

const seenNonces = new Set<string>();

/** Trả 'OK' hoặc 'IDENTITY_SIG_INVALID' như backend khi đã bật kiểm chứng. */
function verifyEnvelope(
  env: Record<string, unknown>,
  action: string,
  secret: string,
): string {
  const str = (k: string) => (typeof env[k] === 'string' ? (env[k] as string) : '');
  const sig = str('identitySig');
  const nonce = str('identityNonce');
  const timestamp = str('Timestamp');
  if (!sig || !nonce || str('TokenType') !== 'base.api') return 'IDENTITY_SIG_INVALID';
  // Timestamp giờ tường Asia/Ho_Chi_Minh, cửa sổ ±5 phút.
  const tsMs = Date.parse(`${timestamp}+07:00`);
  if (!Number.isFinite(tsMs) || Math.abs(Date.now() - tsMs) > 5 * 60_000) {
    return 'IDENTITY_SIG_INVALID';
  }
  const effective: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(env)) {
    if (!ENVELOPE_KEYS.has(k.toLowerCase())) effective[k] = v;
  }
  const payloadHash = createHash('sha256').update(stableJson(effective)).digest('hex');
  const expected = hmac(secret, [
    IDENTITY_SIG_DOMAIN, 'base.api', action,
    str('userCode'), str('userName'), str('OrganizeId'),
    timestamp, nonce, payloadHash,
  ]);
  if (expected !== sig) return 'IDENTITY_SIG_INVALID';
  // Chỉ envelope chữ ký đúng mới tiêu nonce; phát lại bị chặn.
  if (seenNonces.has(nonce)) return 'IDENTITY_SIG_INVALID';
  seenNonces.add(nonce);
  return 'OK';
}

function verifyGetToken(body: Record<string, unknown>, secret: string): string {
  const str = (k: string) => (typeof body[k] === 'string' ? (body[k] as string) : '');
  const sig = str('bffSig');
  const nonce = str('bffNonce');
  if (!sig || !nonce) return 'IDENTITY_SIG_INVALID';
  const tsMs = Date.parse(`${str('Timestamp')}+07:00`);
  if (!Number.isFinite(tsMs) || Math.abs(Date.now() - tsMs) > 5 * 60_000) {
    return 'IDENTITY_SIG_INVALID';
  }
  const expected = hmac(secret, [
    GET_TOKEN_SIG_DOMAIN, str('TokenType'), str('Account'), str('Timestamp'),
    nonce, createHash('sha256').update(str('Password')).digest('hex'),
  ]);
  if (expected !== sig) return 'IDENTITY_SIG_INVALID';
  if (seenNonces.has(`gettoken:${nonce}`)) return 'IDENTITY_SIG_INVALID';
  seenNonces.add(`gettoken:${nonce}`);
  return 'OK';
}

function signedEnvelope(payload: Record<string, unknown> = { keyword: 'khoa' }) {
  vi.stubEnv('BFF_SESSION_SECRET', TEST_SECRET);
  return buildBaseEnvelope(payload, 'token-dich-vu', IDENTITY, ORG, new Date(), ACTION);
}

describe('dot3394 probe âm identitySig (mô phỏng verifier backend)', () => {
  it('envelope ký đúng qua kiểm chứng', () => {
    expect(verifyEnvelope(signedEnvelope(), ACTION, TEST_SECRET)).toBe('OK');
  });

  it('envelope không ký bị từ chối IDENTITY_SIG_INVALID', () => {
    const env = signedEnvelope();
    delete env.identitySig;
    delete env.identityNonce;
    expect(verifyEnvelope(env, ACTION, TEST_SECRET)).toBe('IDENTITY_SIG_INVALID');
  });

  it('chữ ký giả bị từ chối và không tiêu nonce (envelope thật sau đó vẫn qua)', () => {
    const env = signedEnvelope();
    const forged = { ...env, identitySig: 'chu-ky-gia-khong-dung' };
    expect(verifyEnvelope(forged, ACTION, TEST_SECRET)).toBe('IDENTITY_SIG_INVALID');
    expect(verifyEnvelope(env, ACTION, TEST_SECRET)).toBe('OK');
  });

  it('chữ ký của action khác không dùng lại được', () => {
    const env = signedEnvelope();
    expect(verifyEnvelope(env, 'Organize_SubmitForm', TEST_SECRET)).toBe(
      'IDENTITY_SIG_INVALID',
    );
  });

  it('sửa payload hoặc danh tính sau khi ký bị từ chối', () => {
    const env = signedEnvelope();
    expect(verifyEnvelope({ ...env, keyword: 'khac' }, ACTION, TEST_SECRET)).toBe(
      'IDENTITY_SIG_INVALID',
    );
    expect(verifyEnvelope({ ...env, userCode: '999999' }, ACTION, TEST_SECRET)).toBe(
      'IDENTITY_SIG_INVALID',
    );
    expect(verifyEnvelope({ ...env, OrganizeId: 'org-khac' }, ACTION, TEST_SECRET)).toBe(
      'IDENTITY_SIG_INVALID',
    );
  });

  it('phát lại cùng envelope (replay nonce) bị từ chối lần hai', () => {
    const env = signedEnvelope();
    expect(verifyEnvelope(env, ACTION, TEST_SECRET)).toBe('OK');
    expect(verifyEnvelope(env, ACTION, TEST_SECRET)).toBe('IDENTITY_SIG_INVALID');
  });

  it('mỗi envelope một nonce mới, thử lại không phát lại nonce cũ', () => {
    const a = signedEnvelope();
    const b = signedEnvelope();
    expect(a.identityNonce).not.toBe(b.identityNonce);
    expect(verifyEnvelope(a, ACTION, TEST_SECRET)).toBe('OK');
    expect(verifyEnvelope(b, ACTION, TEST_SECRET)).toBe('OK');
  });

  it('GetToken ký đúng qua; không ký hoặc chữ ký giả bị từ chối', () => {
    vi.stubEnv('BFF_SESSION_SECRET', TEST_SECRET);
    const passwordMd5 = createHash('md5').update('mat-khau-gia').digest('hex');
    const body = buildGetTokenBody('svc-nextjs', passwordMd5, 'base.api') as unknown as Record<
      string,
      unknown
    >;
    const unsigned = { ...body };
    delete unsigned.bffSig;
    delete unsigned.bffNonce;
    expect(verifyGetToken(unsigned, TEST_SECRET)).toBe('IDENTITY_SIG_INVALID');
    expect(verifyGetToken({ ...body, bffSig: 'gia' }, TEST_SECRET)).toBe(
      'IDENTITY_SIG_INVALID',
    );
    expect(verifyGetToken(body, TEST_SECRET)).toBe('OK');
    expect(verifyGetToken(body, TEST_SECRET)).toBe('IDENTITY_SIG_INVALID');
  });

  it('IDENTITY_SIG_INVALID không bị coi là token hết hạn để thử lại', () => {
    const err = new BaseApiError(
      'Chữ ký danh tính không hợp lệ',
      40004,
      'IDENTITY_SIG_INVALID',
    );
    expect(isBaseTokenInvalidError(err)).toBe(false);
  });
});

describe('dot3394 khóa registry: domain và tập đường gọi', () => {
  const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
  const repoRoot = join(appRoot, '../../..');
  const registry = readFileSync(join(appRoot, 'docs/identity-sig-registry.md'), 'utf8');
  const verifier = readFileSync(
    join(
      repoRoot,
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Envelope/IdentitySigVerifier.cs',
    ),
    'utf8',
  );

  it('domain mã nguồn = domain backend = domain trong registry', () => {
    expect(verifier).toContain(`"${IDENTITY_SIG_DOMAIN}"`);
    expect(verifier).toContain(`"${GET_TOKEN_SIG_DOMAIN}"`);
    expect(registry).toContain(IDENTITY_SIG_DOMAIN);
    expect(registry).toContain(GET_TOKEN_SIG_DOMAIN);
    expect(registry).toContain('SẴN SÀNG LIVE');
    expect(registry).toContain('CHƯA LIVE');
  });

  it('chỉ base-api.ts gọi HOSP.API trong src (caller mới ngoài registry là đỏ)', () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|tsx)$/.test(name)) {
          const text = readFileSync(p, 'utf8');
          if (/hospApiUrl\s*\(/.test(text)) hits.push(p.slice(appRoot.length + 1));
        }
      }
    };
    walk(join(appRoot, 'src'));
    expect(hits.sort()).toEqual(['src/lib/base-api.ts', 'src/lib/env.ts']);
  });
});
