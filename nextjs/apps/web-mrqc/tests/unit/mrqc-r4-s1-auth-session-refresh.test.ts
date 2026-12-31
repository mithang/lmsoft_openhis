import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET as sessionGET } from '@/app/api/auth/session/route';
import { GET as adoptGET } from '@/app/api/auth/sso-adopt/route';
import {
  createSession,
  getSession,
  sessionCookieHeader,
  SESSION_COOKIE,
} from '@/lib/session';

/**
 * Vòng 4 S1 (session): vòng 3 đã tạo refreshSessionCookieHeader /
 * withSessionRefresh (throttle 60 giây, trần tuyệt đối 12 giờ,
 * production secret yếu fail-closed) nhưng chưa nối vào route nào,
 * nên cookie trình duyệt vẫn chết cứng ở phút 30 từ lúc mint dù
 * server đã trượt. Nay nối vào đúng hai điểm xác thực còn thiếu:
 * - GET /api/auth/session: nhánh sau guard (200 và 400 tham số lạ,
 *   vì getSession đã trượt phía server ở cả hai) gắn Set-Cookie gia
 *   hạn; 401 chưa xác thực KHÔNG bọc — không gia hạn phiên chết/giả.
 * - GET /api/auth/sso-adopt nhánh đã có phiên BFF: 302 về đích kèm
 *   Set-Cookie gia hạn; nhánh về /login (chưa có phiên, cookie
 *   chết/giả) không Set-Cookie phiên.
 * Login mint cookie mới và logout xóa cookie nên không refresh ở
 * hai route đó (refresh cookie cũ sẽ tranh thứ tự với mint/clear).
 */
const STRONG_SECRET = 'mrqc-r4-s1-secret-du-manh-0123456789abcdef';
const OPERATOR = { userId: 'u-r4s1', userCode: '000000', userName: 'Quản trị', topOrganizeId: 'org' };
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
// Mỗi test một mốc nền cách nhau một ngày để store module của test
// trước không ảnh hưởng test sau (như vòng 3).
const base = (day: number) => Date.UTC(2027, 2, 1 + day, 0, 0, 0);

function cookieValue(header: string): string {
  return header.split(';')[0].split('=').slice(1).join('=');
}

function sessionReq(path: string, presented?: string): NextRequest {
  return new NextRequest(`http://127.0.0.1:3020${path}`, {
    headers: presented ? { cookie: `${SESSION_COOKIE}=${presented}` } : {},
  });
}

describe('mrqc-r4-s1 nối refresh cookie vào route auth', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  function setup(day: number): number {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.stubEnv('BFF_SESSION_SECRET', '');
    const t0 = base(day);
    vi.setSystemTime(t0);
    return t0;
  }

  it('session 200 qua throttle: Set-Cookie gia hạn Max-Age 1800 cùng giá trị phiên', async () => {
    const t0 = setup(1);
    const s = createSession(OPERATOR);
    const minted = sessionCookieHeader(s.id, s.expiresAt);

    // Chưa qua throttle: cookie còn mới, không phát lại.
    vi.setSystemTime(t0 + 30_000);
    const early = await sessionGET(sessionReq('/api/auth/session', cookieValue(minted)));
    expect(early.status).toBe(200);
    expect(early.headers.get('Set-Cookie')).toBeNull();

    // Phút 29 đang hoạt động: route phải gia hạn cookie trình duyệt
    // đủ 30 phút từ mốc hoạt động, không chết cứng ở phút 30.
    vi.setSystemTime(t0 + 29 * MINUTE);
    const res = await sessionGET(sessionReq('/api/auth/session', cookieValue(minted)));
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('Set-Cookie') ?? '';
    expect(cookieValue(setCookie)).toBe(cookieValue(minted));
    expect(setCookie).toContain('Max-Age=1800');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');
    expect(setCookie).toContain('Path=/');
    await expect(res.json()).resolves.toMatchObject({ ok: true, user: { userCode: '000000' } });
  });

  it('session 400 tham số lạ sau xác thực: vẫn 400 và cookie đồng bộ mốc trượt server', async () => {
    const t0 = setup(2);
    const s = createSession(OPERATOR);
    vi.setSystemTime(t0 + 29 * MINUTE);
    const res = await sessionGET(sessionReq('/api/auth/session?organizeId=x', s.id));
    expect(res.status).toBe(400);
    expect(res.headers.get('Set-Cookie') ?? '').toContain(`${SESSION_COOKIE}=${s.id}`);
    expect(res.headers.get('Set-Cookie') ?? '').toContain('Max-Age=1800');
  });

  it('session 401 chưa xác thực / cookie giả / hết hạn: đúng 401, không Set-Cookie gia hạn', async () => {
    const t0 = setup(3);
    const s = createSession(OPERATOR);
    vi.setSystemTime(t0 + 29 * MINUTE);

    for (const presented of [undefined, 'khong-ton-tai', `${s.id}.${'A'.repeat(43)}`]) {
      const res = await sessionGET(sessionReq('/api/auth/session', presented));
      expect(res.status).toBe(401);
      expect(res.headers.get('Set-Cookie')).toBeNull();
      await expect(res.json()).resolves.toEqual({ ok: false, user: null });
    }

    // Hết hạn idle: 401 và không hồi sinh bằng Set-Cookie.
    vi.setSystemTime(t0 + 31 * MINUTE);
    const expired = await sessionGET(sessionReq('/api/auth/session', s.id));
    expect(expired.status).toBe(401);
    expect(expired.headers.get('Set-Cookie')).toBeNull();
    expect(getSession(s.id)).toBeNull();
  });

  it('sso-adopt đã có phiên qua throttle: 302 về đích kèm Set-Cookie gia hạn, không mint mới', async () => {
    const t0 = setup(4);
    const s = createSession(OPERATOR);
    const minted = sessionCookieHeader(s.id, s.expiresAt);

    vi.setSystemTime(t0 + 30_000);
    const early = await adoptGET(sessionReq('/api/auth/sso-adopt?next=/qc', cookieValue(minted)));
    expect(early.status).toBe(302);
    expect(early.headers.get('Location')).toBe('/qc');
    expect(early.headers.get('Set-Cookie')).toBeNull();

    vi.setSystemTime(t0 + 29 * MINUTE);
    const res = await adoptGET(sessionReq('/api/auth/sso-adopt?next=/qc', cookieValue(minted)));
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('/qc');
    const setCookie = res.headers.get('Set-Cookie') ?? '';
    expect(cookieValue(setCookie)).toBe(cookieValue(minted));
    expect(setCookie).toContain('Max-Age=1800');
  });

  it('sso-adopt chưa có phiên / cookie chết: 302 về đăng nhập, không Set-Cookie phiên', async () => {
    const t0 = setup(5);
    const s = createSession(OPERATOR);

    const anon = await adoptGET(sessionReq('/api/auth/sso-adopt?next=/qc'));
    expect(anon.status).toBe(302);
    expect(anon.headers.get('Location')).toBe('/login?next=%2Fqc');
    expect(anon.headers.get('Set-Cookie')).toBeNull();

    vi.setSystemTime(t0 + 31 * MINUTE);
    const expired = await adoptGET(sessionReq('/api/auth/sso-adopt?next=/qc', s.id));
    expect(expired.status).toBe(302);
    expect(expired.headers.get('Location')).toBe('/login?next=%2Fqc');
    expect(expired.headers.get('Set-Cookie')).toBeNull();
    expect(getSession(s.id)).toBeNull();
  });

  it('production secret yếu: session 401 và sso-adopt về đăng nhập, không gia hạn cookie trần', async () => {
    const t0 = setup(6);
    const s = createSession(OPERATOR); // ngoài production: cookie trần
    vi.setSystemTime(t0 + 29 * MINUTE);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', 'ngan');

    const res = await sessionGET(sessionReq('/api/auth/session', s.id));
    expect(res.status).toBe(401);
    expect(res.headers.get('Set-Cookie')).toBeNull();

    const adopt = await adoptGET(sessionReq('/api/auth/sso-adopt?next=/qc', s.id));
    expect(adopt.status).toBe(302);
    expect(adopt.headers.get('Location')).toBe('/login?next=%2Fqc');
    expect(adopt.headers.get('Set-Cookie')).toBeNull();
  });

  it('production secret mạnh: refresh qua route giữ cookie ký và Secure, id trần bị 401', async () => {
    const t0 = setup(7);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BFF_SESSION_SECRET', STRONG_SECRET);
    const s = createSession(OPERATOR);
    const signed = cookieValue(sessionCookieHeader(s.id, s.expiresAt));
    expect(signed.startsWith(`${s.id}.`)).toBe(true);

    vi.setSystemTime(t0 + 29 * MINUTE);
    const res = await sessionGET(sessionReq('/api/auth/session', signed));
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('Set-Cookie') ?? '';
    expect(cookieValue(setCookie)).toBe(signed);
    expect(setCookie).toContain('Max-Age=1800');
    expect(setCookie).toContain('; Secure');

    const bare = await sessionGET(sessionReq('/api/auth/session', s.id));
    expect(bare.status).toBe(401);
    expect(bare.headers.get('Set-Cookie')).toBeNull();
  });

  it('gần trần tuyệt đối 12 giờ: Max-Age qua route kẹp theo thời gian còn lại, qua trần 401', async () => {
    const t0 = setup(8);
    const s = createSession(OPERATOR);
    for (let elapsed = 29 * MINUTE; elapsed < 12 * HOUR - 10 * MINUTE; elapsed += 29 * MINUTE) {
      vi.setSystemTime(t0 + elapsed);
      expect(getSession(s.id)?.userCode).toBe('000000');
    }
    vi.setSystemTime(t0 + 12 * HOUR - 10 * MINUTE);
    const res = await sessionGET(sessionReq('/api/auth/session', s.id));
    expect(res.status).toBe(200);
    expect(res.headers.get('Set-Cookie') ?? '').toContain('Max-Age=600');

    vi.setSystemTime(t0 + 12 * HOUR);
    const over = await sessionGET(sessionReq('/api/auth/session', s.id));
    expect(over.status).toBe(401);
    expect(over.headers.get('Set-Cookie')).toBeNull();
  });
});
