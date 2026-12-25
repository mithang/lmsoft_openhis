import { describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE } from '@/lib/cookies';
import { adoptTargetFromRequest } from '@/lib/login-target';
import { createSession, getSession } from '@/lib/session';
import { validateSsoToken } from '@/lib/sso-adopt';
import { POST as loginPOST } from '@/app/api/auth/login/route';

/**
 * dot-2701 review128 slice5 — session/return-url/sso-adopt còn lại.
 * 1. adoptTargetFromRequest: kênh header x-adopt-next do middleware
 *    ghi đè là kênh sạch duy nhất khi rewrite (nextUrl/URL thô là URL
 *    page gốc — deep link có query `next` riêng của page sẽ chiếm
 *    đích adopt, mất deep link hoặc nhảy sang đích của query đó).
 * 2. validateSsoToken: expire trả 0 = key SSO đã bị xóa giữa get và
 *    expire (logout/đá phiên song song) — không mint phiên từ token
 *    đã chết; expire throw/timeout vẫn best-effort như cũ.
 * 3. Login trực tiếp thành công phải hủy session BFF cũ đang trình
 *    (rotation khi xác thực — session cũ của người khác trên cùng
 *    browser không còn sống song song sau khi đổi người); login thất
 *    bại không hủy session cũ.
 */
const mocks = vi.hoisted(() => ({ checkPwd: vi.fn() }));
vi.mock('@/lib/baseapi', () => ({ checkPwd: mocks.checkPwd }));

function adoptReq(nextParam: string | null, rawUrl: string, header: string | null) {
  return {
    nextUrl: {
      searchParams: new URLSearchParams(
        nextParam ? `next=${encodeURIComponent(nextParam)}` : '',
      ),
    },
    url: rawUrl,
    headers: { get: (n: string) => (n === 'x-adopt-next' ? header : null) },
  };
}

describe('dot2701 adoptTargetFromRequest — header middleware thắng query next của deep link', () => {
  it('deep link có query next riêng: đích là header (đường gốc + query gốc)', () => {
    // Middleware rewrite /to-chuc?next=/vai-tro -> header mang nguyên
    // pathname+search; nextUrl/URL thô vẫn là URL page gốc nên query
    // next=/vai-tro không được chiếm đích adopt.
    expect(
      adoptTargetFromRequest(
        adoptReq(
          '/vai-tro',
          'http://127.0.0.1:3533/to-chuc?next=%2Fvai-tro',
          '/to-chuc?next=%2Fvai-tro',
        ),
      ),
    ).toBe('/to-chuc?next=%2Fvai-tro');
  });

  it('deep link query next độc: vẫn về đích header hợp lệ, không rơi /', () => {
    expect(
      adoptTargetFromRequest(
        adoptReq(
          '//evil.example',
          'http://127.0.0.1:3533/to-chuc?next=%2F%2Fevil.example',
          '/to-chuc?next=%2F%2Fevil.example',
        ),
      ),
    ).toBe('/to-chuc?next=%2F%2Fevil.example');
  });

  it('header độc + query hợp lệ -> / fail-closed (không rơi xuống query)', () => {
    expect(
      adoptTargetFromRequest(
        adoptReq(
          '/to-chuc',
          'http://127.0.0.1:3533/api/auth/sso-adopt?next=%2Fto-chuc',
          '/..//evil.example',
        ),
      ),
    ).toBe('/');
  });

  it('không header: query next trực tiếp giữ nguyên hành vi cũ', () => {
    expect(
      adoptTargetFromRequest(
        adoptReq(
          '/to-chuc',
          'http://127.0.0.1:3533/api/auth/sso-adopt?next=%2Fto-chuc',
          null,
        ),
      ),
    ).toBe('/to-chuc');
    expect(
      adoptTargetFromRequest(
        adoptReq(null, 'http://127.0.0.1:3533/api/auth/sso-adopt', ''),
      ),
    ).toBe('/');
  });
});

describe('dot2701 validateSsoToken — expire=0 (key bị xóa song song) fail-closed', () => {
  const operatorJson = JSON.stringify({ UserId: 'u1', UserCode: '000000' });

  it('get thấy operator nhưng expire trả 0 -> null, không mint từ token đã chết', async () => {
    const client = {
      get: vi.fn().mockResolvedValue(operatorJson),
      expire: vi.fn().mockResolvedValue(0),
    };
    expect(await validateSsoToken('tok-1', client as never)).toBeNull();
  });

  it('expire trả 1 -> operator như cũ', async () => {
    const client = {
      get: vi.fn().mockResolvedValue(operatorJson),
      expire: vi.fn().mockResolvedValue(1),
    };
    expect((await validateSsoToken('tok-1', client as never))?.userCode).toBe('000000');
  });

  it('expire throw (Redis chớp tắt) -> vẫn operator, best-effort như cũ', async () => {
    const client = {
      get: vi.fn().mockResolvedValue(operatorJson),
      expire: vi.fn().mockRejectedValue(new Error('redis down')),
    };
    expect((await validateSsoToken('tok-1', client as never))?.userCode).toBe('000000');
  });
});

describe('dot2701 login trực tiếp — rotation hủy session cũ khi thành công', () => {
  function loginReq(body: unknown, sessionId?: string) {
    return {
      json: async () => body,
      cookies: {
        get: (name: string) =>
          name === SESSION_COOKIE && sessionId ? { value: sessionId } : undefined,
      },
    } as never;
  }

  it('login người B khi đang trình session người A -> session A bị hủy, cookie mới khác id', async () => {
    const old = createSession({ userId: 'u-a', userCode: '111111' });
    mocks.checkPwd
      .mockReset()
      .mockResolvedValue({ id: 'u-b', account: '000000', topOrganizeId: 'org-1' });
    const res = await loginPOST(
      loginReq({ username: '000000', password: 'x' }, old.id),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toContain(`${SESSION_COOKIE}=`);
    expect(res.headers.get('set-cookie')).not.toContain(`${SESSION_COOKIE}=${old.id};`);
    expect(getSession(old.id)).toBeNull();
  });

  it('login thất bại -> session cũ giữ nguyên (không đá người đang dùng)', async () => {
    const old = createSession({ userId: 'u-a', userCode: '111111' });
    mocks.checkPwd.mockReset().mockResolvedValue(null);
    const res = await loginPOST(
      loginReq({ username: '000000', password: 'sai' }, old.id),
    );
    expect(res.status).toBe(401);
    expect(getSession(old.id)?.userCode).toBe('111111');
  });

  it('login không trình session cũ -> 200 như cũ', async () => {
    mocks.checkPwd
      .mockReset()
      .mockResolvedValue({ id: 'u-b', account: '000000', topOrganizeId: 'org-1' });
    const res = await loginPOST(loginReq({ username: '000000', password: 'x' }));
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toContain(`${SESSION_COOKIE}=`);
  });
});
