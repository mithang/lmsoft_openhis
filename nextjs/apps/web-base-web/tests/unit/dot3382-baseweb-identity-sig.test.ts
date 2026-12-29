import { createHash, createHmac } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildBaseEnvelope,
  buildGetTokenBody,
  callBase,
  identityFromOperator,
} from '@/lib/base-api';
import {
  identityPayloadHash,
  identitySigFields,
  stripClientIdentitySignature,
} from '@/lib/identity-sig';
import {
  identitySigningSecret,
  identityVerificationSecrets,
  productionIdentitySecretError,
  sessionSecret,
} from '@/lib/env';

/**
 * dot-3382 (vòng 7 slice 1/6): ký identitySig v2 cho envelope
 * HOSP.API của web-base-web theo mẫu web-base-hosp X-04/X-09 +
 * hợp đồng backend IdentitySigVerifier.cs (domain
 * ohis-next-identity:base-hosp:v2, canonical length-prefixed,
 * nonce 22 ký tự base64url, payloadHash stable JSON bỏ envelope
 * keys, ràng action; GetToken bffSig domain
 * ohis-next-gettoken:base-hosp:v1). Chữ ký kiểm lại độc lập
 * bằng HMAC dựng tay trong test, không gọi lại hàm ký.
 * Secret trong test là giá trị giả cố định, không phải secret
 * thật; staging thật parent đặt qua env (không ghi vào repo).
 */

const TEST_SECRET = 'dot3382-test-secret-0123456789abcdef';
const PREVIOUS_SECRET = 'dot3382-previous-secret-0123456789ab';
const IDENTITY = { userCode: '000000', userName: 'Quản trị' };
const TIMESTAMP = '2026-12-30T05:15:00';

function expectedSig(secret: string, parts: string[]): string {
  const canonical = parts.map((p) => `${p.length}:${p}`).join('|');
  return createHmac('sha256', secret).update(canonical).digest('base64url');
}

function sha256Hex(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('dot3382 env secret ký identity', () => {
  it('chưa đặt / mặc định dev / ngắn hơn 32 -> không ký (null)', () => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    expect(identitySigningSecret()).toBeNull();
    vi.stubEnv('BFF_SESSION_SECRET', 'dev-only-change-me');
    expect(identitySigningSecret()).toBeNull();
    vi.stubEnv('BFF_SESSION_SECRET', '  dev-only-change-me  ');
    expect(identitySigningSecret()).toBeNull();
    vi.stubEnv('BFF_SESSION_SECRET', 'x'.repeat(31));
    expect(identitySigningSecret()).toBeNull();
  });

  it('secret tường minh >=32 được trim và dùng để ký', () => {
    vi.stubEnv('BFF_SESSION_SECRET', `  ${TEST_SECRET}  `);
    expect(identitySigningSecret()).toBe(TEST_SECRET);
  });

  it('rotation PREVIOUS: hợp lệ -> [hiện tại, previous]; hỏng/trùng/thiếu hiện tại -> null', () => {
    vi.stubEnv('BFF_SESSION_SECRET', TEST_SECRET);
    expect(identityVerificationSecrets()).toEqual([TEST_SECRET]);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', PREVIOUS_SECRET);
    expect(identityVerificationSecrets()).toEqual([TEST_SECRET, PREVIOUS_SECRET]);
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', TEST_SECRET);
    expect(identityVerificationSecrets()).toBeNull();
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', 'ngan');
    expect(identityVerificationSecrets()).toBeNull();
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('BFF_SESSION_SECRET_PREVIOUS', PREVIOUS_SECRET);
    expect(identityVerificationSecrets()).toBeNull();
  });

  it('production thiếu secret hợp lệ -> lỗi cấu hình; ngoài production staged', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', 'dev-only-change-me');
    expect(productionIdentitySecretError()).toContain('BFF_SESSION_SECRET');
    expect(() => sessionSecret()).toThrow('BFF_SESSION_SECRET');
    vi.stubEnv('BFF_SESSION_SECRET', TEST_SECRET);
    expect(productionIdentitySecretError()).toBeNull();
    expect(sessionSecret()).toBe(TEST_SECRET);
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    expect(productionIdentitySecretError()).toBeNull();
    expect(sessionSecret()).toBe('dev-only-change-me');
  });
});

describe('dot3382 identityPayloadHash + strip client sig', () => {
  it('stable JSON theo thứ tự khóa, bỏ envelope keys mọi hoa-thường', () => {
    const hash = identityPayloadHash({
      b: 1,
      A: 'x',
      Token: 'tok',
      ORGANIZEID: 'org-1',
      identitySig: 'gia',
      IdentityNonce: 'gia',
      nested: { z: [1, null, true], a: undefined },
    });
    // Khóa sắp xếp ordinal: "A" < "b" < "nested"; undefined bỏ.
    expect(hash).toBe(sha256Hex('{"A":"x","b":1,"nested":{"z":[1,null,true]}}'));
    expect(identityPayloadHash({})).toBe(sha256Hex('{}'));
    expect(identityPayloadHash({ n: Number.NaN })).toBe(sha256Hex('{"n":null}'));
  });

  it('payload vòng lặp/bigint ném lỗi thay vì hash sai lặng lẽ', () => {
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(() => identityPayloadHash(loop)).toThrow('vòng lặp');
    expect(() => identityPayloadHash({ n: 1n })).toThrow('bigint');
  });

  it('strip identitySig/identityNonce client mọi hoa-thường, mọi cấp lồng', () => {
    const cleaned = stripClientIdentitySignature({
      keyword: 'x',
      IdentitySig: 'gia',
      entity: { IDENTITYNONCE: 'gia', name: 'Cơ sở', deep: [{ identitysig: 'gia', v: 1 }] },
    });
    expect(cleaned).toEqual({
      keyword: 'x',
      entity: { name: 'Cơ sở', deep: [{ v: 1 }] },
    });
  });
});

describe('dot3382 identitySigFields', () => {
  it('chưa có secret mạnh -> {} (staged unsigned)', () => {
    vi.stubEnv('BFF_SESSION_SECRET', 'dev-only-change-me');
    expect(
      identitySigFields(IDENTITY, 'org-1', TIMESTAMP, 'Home_GetVisitNum', {}),
    ).toEqual({});
  });

  it('ký đúng canonical v2: domain base-hosp, ràng action/identity/org/timestamp/nonce/payloadHash', () => {
    vi.stubEnv('BFF_SESSION_SECRET', TEST_SECRET);
    const payload = { keyword: 'cơ sở' };
    const fields = identitySigFields(
      IDENTITY,
      'org-1',
      TIMESTAMP,
      'Organize_GetGridJson',
      payload,
    );
    expect(fields.identityNonce).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(fields.identitySig).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(fields.identitySig).toBe(
      expectedSig(TEST_SECRET, [
        'ohis-next-identity:base-hosp:v2',
        'base.api',
        'Organize_GetGridJson',
        '000000',
        'Quản trị',
        'org-1',
        TIMESTAMP,
        fields.identityNonce as string,
        sha256Hex('{"keyword":"cơ sở"}'),
      ]),
    );
    // Nonce mới mỗi lần ký; đổi action/payload là chữ ký khác.
    const again = identitySigFields(IDENTITY, 'org-1', TIMESTAMP, 'Organize_GetGridJson', payload);
    expect(again.identityNonce).not.toBe(fields.identityNonce);
    const otherAction = identitySigFields(IDENTITY, 'org-1', TIMESTAMP, 'Home_GetVisitNum', payload);
    expect(otherAction.identitySig).not.toBe(fields.identitySig);
  });
});

describe('dot3382 buildBaseEnvelope + buildGetTokenBody', () => {
  it('envelope ký, cắt sig/nonce client, identity làm sạch, client không ghi đè envelope', () => {
    vi.stubEnv('BFF_SESSION_SECRET', TEST_SECRET);
    const env = buildBaseEnvelope(
      {
        keyword: 'x',
        identitySig: 'gia',
        IdentityNonce: 'gia',
        entity: { identitysig: 'gia', Id: 'org-1' },
        Token: 'gia',
        organizeid: 'gia',
        userCode: 'gia',
      },
      'tok-1',
      { userCode: ' 000000 ', userName: 'Quản\u200b trị ' },
      ' org-1 ',
      new Date('2026-12-29T22:15:00Z'),
      'Organize_GetGridJson',
    );
    expect(env.Token).toBe('tok-1');
    expect(env.OrganizeId).toBe('org-1');
    expect(env.userCode).toBe('000000');
    expect(env.userName).toBe('Quản trị');
    expect(env.Timestamp).toBe(TIMESTAMP);
    expect(env.entity).toEqual({ Id: 'org-1' });
    expect(env.identityNonce).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(env.identitySig).toBe(
      expectedSig(TEST_SECRET, [
        'ohis-next-identity:base-hosp:v2',
        'base.api',
        'Organize_GetGridJson',
        '000000',
        'Quản trị',
        'org-1',
        TIMESTAMP,
        env.identityNonce as string,
        identityPayloadHash({ keyword: 'x', entity: { Id: 'org-1' } }),
      ]),
    );
  });

  it('chưa đặt secret -> envelope không sig/nonce (staged như cũ)', () => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    const env = buildBaseEnvelope(
      { identitySig: 'gia' },
      'tok-1',
      IDENTITY,
      'org-1',
      new Date('2026-12-29T22:15:00Z'),
      'Home_GetVisitNum',
    );
    expect(env).not.toHaveProperty('identitySig');
    expect(env).not.toHaveProperty('identityNonce');
  });

  it('identityFromOperator gỡ ký tự ẩn/trim, userCode quá dài -> rỗng fail-closed', () => {
    expect(
      identityFromOperator({
        userCode: ' 000\ufeff000 ',
        userName: ' Quản\u202e trị ',
      } as never),
    ).toEqual({ userCode: '000000', userName: 'Quản trị' });
    expect(
      identityFromOperator({ userCode: 'x'.repeat(129), userName: 'a' } as never)
        .userCode,
    ).toBe('');
  });

  it('GetToken ký bffSig đúng canonical; chưa secret -> staged 4 khóa', () => {
    const passwordMd5 = createHash('md5').update('mat-khau-gia').digest('hex');
    vi.stubEnv('BFF_SESSION_SECRET', '');
    expect(buildGetTokenBody('svc-nextjs', passwordMd5, 'base.api')).toEqual({
      Account: 'svc-nextjs',
      Password: passwordMd5,
      TokenType: 'base.api',
      Timestamp: expect.any(String),
    });
    vi.stubEnv('BFF_SESSION_SECRET', TEST_SECRET);
    const body = buildGetTokenBody(
      'svc-nextjs',
      passwordMd5,
      'base.api',
      new Date('2026-12-29T22:15:00Z'),
    );
    expect(Object.keys(body).sort()).toEqual([
      'Account',
      'Password',
      'Timestamp',
      'TokenType',
      'bffNonce',
      'bffSig',
    ]);
    expect(body.Timestamp).toBe(TIMESTAMP);
    expect(body.bffNonce).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(body.bffSig).toBe(
      expectedSig(TEST_SECRET, [
        'ohis-next-gettoken:base-hosp:v1',
        'base.api',
        'svc-nextjs',
        TIMESTAMP,
        body.bffNonce as string,
        sha256Hex(passwordMd5),
      ]),
    );
  });
});

describe('dot3382 callBase ký thật qua fetch giả', () => {
  function stubUpstream() {
    vi.stubEnv('BFF_SESSION_SECRET', TEST_SECRET);
    vi.stubEnv('HOSP_API_URL', 'http://127.0.0.1:5333');
    vi.stubEnv('SVC_NEXTJS_ACCOUNT', 'svc-nextjs');
    vi.stubEnv('SVC_NEXTJS_PASSWORD', 'mat-khau-gia');
    const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
    const fetchMock = vi.fn(async (url: string, init: { body: string }) => {
      const body = JSON.parse(init.body) as Record<string, unknown>;
      calls.push({ url, body });
      const data = url.endsWith('/api/Auth/GetToken')
        ? { token: 'tok-1' }
        : url.endsWith('/api/Base/Home_GetVisitNum')
          ? { OutpatientList: [{ num: 3 }], InpatientList: [{ num: 1 }] }
          : [];
      return {
        ok: true,
        status: 200,
        json: async () => ({ code: 10000, data }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);
    return calls;
  }

  it('Home_GetVisitNum + Organize_* gửi envelope đã ký ràng đúng action, GetToken đã ký', async () => {
    const calls = stubUpstream();
    const ctx = { identity: IDENTITY, organizeId: 'org-1' };
    const visit = await callBase('Home_GetVisitNum', {}, ctx, 'any');
    expect(visit).toEqual({
      OutpatientList: [{ num: 3 }],
      InpatientList: [{ num: 1 }],
    });
    const orgs = await callBase(
      'Organize_GetAuthOrganizeList',
      { keyword: 'x', identitySig: 'gia' },
      ctx,
      'rows',
    );
    expect(orgs).toEqual([]);

    const getToken = calls.find((c) => c.url.endsWith('/api/Auth/GetToken'));
    expect(getToken?.body.bffSig).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(getToken?.body.bffNonce).toMatch(/^[A-Za-z0-9_-]{22}$/);

    for (const [action, payload] of [
      ['Home_GetVisitNum', {}],
      ['Organize_GetAuthOrganizeList', { keyword: 'x' }],
    ] as const) {
      const call = calls.find((c) => c.url.endsWith(`/api/Base/${action}`));
      expect(call, action).toBeTruthy();
      const body = call?.body as Record<string, unknown>;
      expect(body.identityNonce).toMatch(/^[A-Za-z0-9_-]{22}$/);
      expect(body.identitySig).toBe(
        expectedSig(TEST_SECRET, [
          'ohis-next-identity:base-hosp:v2',
          'base.api',
          action,
          '000000',
          'Quản trị',
          'org-1',
          body.Timestamp as string,
          body.identityNonce as string,
          identityPayloadHash(payload),
        ]),
      );
    }
  });

  it('production thiếu secret -> IDENTITY_CONFIG trước fetch', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', 'dev-only-change-me');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(
      callBase('Home_GetVisitNum', {}, { identity: IDENTITY, organizeId: 'org-1' }, 'any'),
    ).rejects.toMatchObject({ code: 'IDENTITY_CONFIG' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
