import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as adoptGET } from '@/app/api/auth/sso-adopt/route';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { createSession, destroySession, getSession } from '@/lib/session';

/**
 * Vòng 33 S1: nối route sso-adopt với chốt đối chiếu danh tính
 * SSO vòng 32 (resolveSsoAdoptSession ở lib/sso-adopt.ts). Trước
 * vòng này route thấy phiên BFF còn sống là 302 về đích ngay,
 * không đọc cookie SSO, nên đổi người ở SSO trên máy dùng chung
 * vẫn giữ danh tính cũ trong phiên BFF. Test ở tầng route thật
 * với Redis giả (mock ioredis): đổi người phải hủy phiên cũ và
 * cấp cookie phiên mới đúng người SSO; cùng người giữ nguyên
 * phiên cũ; không chứng minh được cùng người thì thay phiên
 * theo SSO (fail-closed); SSO chết/lỗi Redis không đá oan phiên
 * trực tiếp còn sống. Không login thật, không ghi DB.
 */

const redisState = vi.hoisted(() => ({
  raw: null as string | null,
  error: null as Error | null,
  getCalls: [] as string[],
}));

vi.mock('ioredis', () => ({
  default: class FakeRedis {
    on(): this {
      return this;
    }
    async get(key: string): Promise<string | null> {
      redisState.getCalls.push(key);
      if (redisState.error) throw redisState.error;
      return redisState.raw;
    }
    async expire(): Promise<number> {
      return 1;
    }
  },
}));

const TOKEN_A = '11111111-2222-4333-8444-555555555555';
const TOKEN_B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

function redisOperator(partial: Record<string, unknown> = {}): string {
  return JSON.stringify({
    UserId: 'user-a',
    UserCode: '000001',
    UserName: 'Người A',
    OrganizeId: 'org-1',
    TopOrganizeId: 'org-1',
    AppId: 'MRQC',
    RoleIdList: ['role-1'],
    ...partial,
  });
}

function adoptReq(cookies: Record<string, string>): NextRequest {
  const cookie = Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');
  return new NextRequest('http://127.0.0.1:3020/api/auth/sso-adopt?next=/qc', {
    headers: cookie ? { cookie } : {},
  });
}

function setCookieValue(res: Response): string | null {
  const header = res.headers.get('Set-Cookie');
  if (!header) return null;
  return header.split(';')[0].split('=').slice(1).join('=');
}

describe('vòng 33 S1 — route sso-adopt đối chiếu danh tính SSO hiện tại', () => {
  beforeEach(() => {
    redisState.raw = null;
    redisState.error = null;
    redisState.getCalls = [];
    vi.stubEnv('REDIS_URL', 'redis://127.0.0.1:6379');
    vi.stubEnv('BFF_SESSION_SECRET', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('đổi người ở SSO: hủy phiên BFF cũ, cấp cookie phiên mới đúng người SSO, giữ đích đến', async () => {
    const old = createSession({
      userId: 'user-a',
      userCode: '000001',
      userName: 'Người A',
      organizeId: 'org-1',
      topOrganizeId: 'org-1',
    });
    redisState.raw = redisOperator({
      UserId: 'user-b',
      UserCode: '000002',
      UserName: 'Người B',
    });
    let newId: string | null = null;
    try {
      const res = await adoptGET(
        adoptReq({ [SESSION_COOKIE]: old.id, [SSO_COOKIE]: TOKEN_B }),
      );
      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toBe('/qc');
      newId = setCookieValue(res);
      expect(newId).toBeTruthy();
      expect(newId).not.toBe(old.id);
      // Danh tính cũ không còn sống song song trên máy dùng chung.
      expect(getSession(old.id)).toBeNull();
      expect(getSession(newId)?.userId).toBe('user-b');
      expect(getSession(newId)?.userCode).toBe('000002');
    } finally {
      destroySession(old.id);
      if (newId) destroySession(newId);
    }
  });

  it('cùng một người: giữ nguyên phiên cũ kể cả cơ sở đã chuyển, không cấp phiên mới', async () => {
    const old = createSession({
      userId: 'user-a',
      userCode: '000001',
      userName: 'Người A',
      organizeId: 'org-da-chuyen',
      topOrganizeId: 'org-1',
    });
    redisState.raw = redisOperator();
    try {
      const res = await adoptGET(
        adoptReq({ [SESSION_COOKIE]: old.id, [SSO_COOKIE]: TOKEN_A }),
      );
      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toBe('/qc');
      // Cookie vừa cấp chưa tới hạn throttle nên không phát lại;
      // quan trọng là không có phiên mới thay thế phiên cũ.
      expect(setCookieValue(res)).toBeNull();
      expect(getSession(old.id)?.organizeId).toBe('org-da-chuyen');
      // Route thật sự đã đối chiếu cookie SSO, không tắt sớm.
      expect(redisState.getCalls).toContain(`OHIS:${TOKEN_A}`);
    } finally {
      destroySession(old.id);
    }
  });

  it('không chứng minh được cùng người: thay phiên theo SSO (fail-closed), phiên cũ chết', async () => {
    const old = createSession({ userId: 'user-a' });
    redisState.raw = redisOperator({ UserId: null });
    let newId: string | null = null;
    try {
      const res = await adoptGET(
        adoptReq({ [SESSION_COOKIE]: old.id, [SSO_COOKIE]: TOKEN_A }),
      );
      expect(res.status).toBe(302);
      expect(res.headers.get('Location')).toBe('/qc');
      newId = setCookieValue(res);
      expect(newId).toBeTruthy();
      expect(newId).not.toBe(old.id);
      expect(getSession(old.id)).toBeNull();
      expect(getSession(newId)?.userCode).toBe('000001');
    } finally {
      destroySession(old.id);
      if (newId) destroySession(newId);
    }
  });

  it('SSO hết hạn/bị đá: giữ phiên BFF trực tiếp còn sống, không đá oan về đăng nhập', async () => {
    const old = createSession({ userId: 'user-a', userCode: '000001' });
    try {
      for (const raw of [null, 'SIDELINED']) {
        redisState.raw = raw;
        const res = await adoptGET(
          adoptReq({ [SESSION_COOKIE]: old.id, [SSO_COOKIE]: TOKEN_A }),
        );
        expect(res.status).toBe(302);
        expect(res.headers.get('Location')).toBe('/qc');
        expect(getSession(old.id)?.userId).toBe('user-a');
      }
      // Đã đọc cookie SSO để đối chiếu trước khi quyết định giữ.
      expect(redisState.getCalls).toContain(`OHIS:${TOKEN_A}`);
    } finally {
      destroySession(old.id);
    }
  });

  it('Redis lỗi: có phiên BFF thì giữ phiên, không phiên thì về đăng nhập, không 500', async () => {
    const old = createSession({ userId: 'user-a', userCode: '000001' });
    redisState.error = new Error('ECONNREFUSED');
    try {
      const kept = await adoptGET(
        adoptReq({ [SESSION_COOKIE]: old.id, [SSO_COOKIE]: TOKEN_A }),
      );
      expect(kept.status).toBe(302);
      expect(kept.headers.get('Location')).toBe('/qc');
      expect(getSession(old.id)?.userId).toBe('user-a');

      const anon = await adoptGET(adoptReq({ [SSO_COOKIE]: TOKEN_A }));
      expect(anon.status).toBe(302);
      expect(anon.headers.get('Location')).toBe('/login?next=%2Fqc');
      expect(setCookieValue(anon)).toBeNull();
    } finally {
      destroySession(old.id);
    }
  });

  it('không cookie SSO: có phiên BFF thì về đích không chạm Redis, không phiên thì về đăng nhập', async () => {
    const old = createSession({ userId: 'user-a', userCode: '000001' });
    try {
      const kept = await adoptGET(adoptReq({ [SESSION_COOKIE]: old.id }));
      expect(kept.status).toBe(302);
      expect(kept.headers.get('Location')).toBe('/qc');
      expect(getSession(old.id)?.userId).toBe('user-a');

      const anon = await adoptGET(adoptReq({}));
      expect(anon.status).toBe(302);
      expect(anon.headers.get('Location')).toBe('/login?next=%2Fqc');
      expect(setCookieValue(anon)).toBeNull();

      expect(redisState.getCalls).toEqual([]);
    } finally {
      destroySession(old.id);
    }
  });

  it('chưa có phiên BFF: SSO hợp lệ thì nhận phiên như cũ, SSO chết thì về đăng nhập', async () => {
    redisState.raw = redisOperator({
      UserId: 'user-b',
      UserCode: '000002',
      UserName: 'Người B',
    });
    const adopted = await adoptGET(adoptReq({ [SSO_COOKIE]: TOKEN_B }));
    expect(adopted.status).toBe(302);
    expect(adopted.headers.get('Location')).toBe('/qc');
    const newId = setCookieValue(adopted);
    expect(newId).toBeTruthy();
    expect(getSession(newId)?.userId).toBe('user-b');
    if (newId) destroySession(newId);

    redisState.raw = 'SIDELINED';
    const dead = await adoptGET(adoptReq({ [SSO_COOKIE]: TOKEN_B }));
    expect(dead.status).toBe(302);
    expect(dead.headers.get('Location')).toBe('/login?next=%2Fqc');
    expect(setCookieValue(dead)).toBeNull();
  });

  it('mint phiên mới lỗi (production thiếu secret mạnh): về đăng nhập, không cấp cookie, không 500', async () => {
    redisState.raw = redisOperator({
      UserId: 'user-b',
      UserCode: '000002',
      UserName: 'Người B',
    });
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', 'ngan');
    const res = await adoptGET(adoptReq({ [SSO_COOKIE]: TOKEN_B }));
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('/login?next=%2Fqc');
    expect(setCookieValue(res)).toBeNull();
  });
});
