import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as logoutPost } from '@/app/api/auth/logout/route';
import { GET as sessionGet } from '@/app/api/auth/session/route';
import {
  SESSION_COOKIE,
  SESSION_STORE_MAX,
  createSession,
  destroySession,
  getSession,
  refreshSessionCookieHeader,
} from '@/lib/session';

/**
 * Vòng 48 S1 web-base-web, nền V2.2 e13eb690e — review
 * session/BFF auth (lib/session.ts + api/auth/**): idle trượt
 * 30 phút, đăng xuất, cờ cookie, no-store, trần store.
 *
 * Khuyết thật tìm thấy: khi store chạm trần SESSION_STORE_MAX
 * (vòng 42 S5), makeRoomForSession loại record theo thứ tự
 * MINT (thứ tự chèn của Map), không theo hoạt động gần nhất.
 * getSession/refreshSessionCookieHeader trượt expiresAt nhưng
 * không đưa record về cuối Map, nên phiên đang thao tác liên
 * tục từ lâu bị loại trước phiên mint sau mà đã idle — trái
 * cam kết trượt theo hoạt động: người đang dùng bị đá đăng
 * nhập lại chỉ vì mint lâu, trong khi phiên idle mới hơn
 * vẫn giữ chỗ. (Xoay id vòng 32 đã chèn lại ở cuối, nhưng
 * đường hoạt động thường ngày thì không.)
 *
 * Sửa tối thiểu: mọi đường chạm phiên còn sống (getSession,
 * refreshSessionCookieHeader, updateSessionOperator) đưa
 * record về cuối Map (LRU theo hoạt động); chạm trần vẫn
 * dọn hết hạn trước rồi mới loại record lâu không hoạt động
 * nhất. Không đổi TTL/trần tuyệt đối/cờ cookie.
 *
 * Ứng viên khác đã xét và loại: hủy phiên bằng cookie ký sai
 * chữ ký — dot3384 đã khóa chủ ý "signed sai không hủy được
 * phiên người khác", không lật quyết định đã khóa trong
 * vòng này.
 */

const operator = (code: string) => ({
  userId: `user-${code}`,
  userCode: code,
  userName: `Người kiểm ${code}`,
  topOrganizeId: 'org-r48',
});

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://127.0.0.1:3538');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('vòng 48 S1 — chạm trần store loại phiên lâu không hoạt động, không loại phiên đang dùng', () => {
  it('phiên mint sớm nhưng vừa hoạt động (get + refresh) sống sót; phiên idle mint sau bị loại', () => {
    const activeGet = createSession(operator('NV48A')).id;
    const activeRefresh = createSession(operator('NV48B')).id;
    const fillerIds: string[] = [];
    const minted: string[] = [activeGet, activeRefresh];
    try {
      for (let i = 0; i < SESSION_STORE_MAX - 2; i += 1) {
        const id = createSession(operator(`FILL${i}`)).id;
        fillerIds.push(id);
        minted.push(id);
      }
      // Hai phiên mint sớm nhất vừa hoạt động thật qua hai
      // đường chạm phiên của route đã xác thực.
      expect(getSession(activeGet)?.userCode).toBe('NV48A');
      refreshSessionCookieHeader(activeRefresh);

      // Mint thêm 2 phiên chạm trần: phải loại 2 record idle
      // lâu nhất (filler đầu tiên), không loại hai phiên trên.
      minted.push(createSession(operator('NV48NEW1')).id);
      minted.push(createSession(operator('NV48NEW2')).id);

      expect(getSession(activeGet)?.userCode).toBe('NV48A');
      expect(getSession(activeRefresh)?.userCode).toBe('NV48B');
      expect(getSession(fillerIds[0])).toBeNull();
      expect(getSession(fillerIds[1])).toBeNull();
      expect(getSession(minted[minted.length - 1])?.userCode).toBe('NV48NEW2');
    } finally {
      for (const id of minted) destroySession(id);
    }
  });
});

describe('vòng 48 S1 — guard hành vi đúng giữ nguyên', () => {
  it('idle trượt 30 phút theo hoạt động, idle quá hạn thì chết', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-31T08:00:00+07:00'));
    const { id } = createSession(operator('NV48IDLE'));
    vi.advanceTimersByTime(29 * 60 * 1000);
    expect(getSession(id)?.userCode).toBe('NV48IDLE');
    vi.advanceTimersByTime(29 * 60 * 1000);
    expect(getSession(id)?.userCode).toBe('NV48IDLE');
    vi.advanceTimersByTime(31 * 60 * 1000);
    expect(getSession(id)).toBeNull();
  });

  it('GET /api/auth/session: phiên sống trả danh tính + no-store; đăng xuất xong 401 no-store, cookie xóa đúng cờ', async () => {
    const { id } = createSession(operator('NV48OUT'));
    const cookie = `${SESSION_COOKIE}=${id}`;

    const alive = await sessionGet(
      new NextRequest('http://127.0.0.1:3538/api/auth/session', {
        headers: { cookie },
      }),
    );
    expect(alive.status).toBe(200);
    expect(alive.headers.get('cache-control')).toBe('no-store');
    await expect(alive.json()).resolves.toMatchObject({
      ok: true,
      user: { userCode: 'NV48OUT' },
    });

    const out = await logoutPost(
      new NextRequest('http://127.0.0.1:3538/api/auth/logout', {
        method: 'POST',
        headers: { cookie },
      }),
    );
    expect(out.status).toBe(200);
    expect(out.headers.get('cache-control')).toBe('no-store');
    const setCookie = out.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${SESSION_COOKIE}=;`);
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');
    expect(setCookie).toContain('Path=/');
    expect(setCookie).toContain('Max-Age=0');
    expect(getSession(id)).toBeNull();

    const dead = await sessionGet(
      new NextRequest('http://127.0.0.1:3538/api/auth/session', {
        headers: { cookie },
      }),
    );
    expect(dead.status).toBe(401);
    expect(dead.headers.get('cache-control')).toBe('no-store');
    expect(dead.headers.get('set-cookie')).toBeNull();
  });
});
