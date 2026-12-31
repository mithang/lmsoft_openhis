import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as logoutPost } from '@/app/api/auth/logout/route';
import { GET as sessionGet } from '@/app/api/auth/session/route';
import { GET as ssoAdoptGet } from '@/app/api/auth/sso-adopt/route';
import { SESSION_COOKIE, SSO_COOKIE } from '@/lib/cookies';
import { checkSameOrigin } from '@/lib/csrf';
import {
  operatorMustChangePassword,
  withMustChangePassword,
} from '@/lib/must-change-password';
import { createSession, destroySession, getSession } from '@/lib/session';

/**
 * Vòng 44 S2 web-base-web, nền V2.2 46e4dcb29 — review
 * session/BFF: cookie Secure/HttpOnly/SameSite/path/maxAge,
 * trượt expiry, đăng xuất xóa cookie + hủy phiên, CSRF
 * same-site/đường mã hóa, cổng buộc đổi mật khẩu, đích
 * ?next= không open-redirect, hình dạng 401 của session.
 *
 * Defect thật tìm thấy ở sso-adopt: nhánh "cùng một người"
 * (vòng 31 S5) giữ nguyên phiên BFF cũ mà KHÔNG hợp nhất cờ
 * MustChangePassword như nhánh mint — enrich authoritative từ
 * DB (vòng 28 S2) chỉ chạy khi mint phiên mới. Hệ quả hai
 * chiều trên máy dùng chung/phiên trượt dài:
 * - Quản trị đặt lại mật khẩu tạm (DB bật cờ) trong lúc phiên
 *   BFF cũ còn sống: adopt cùng danh tính vẫn 302 về đích với
 *   phiên không hạn chế, cổng buộc đổi mật khẩu bị bỏ qua tới
 *   hết trượt/trần 12 giờ.
 * - Người dùng đã tự đổi mật khẩu ở cổng khác (DB tắt cờ,
 *   snapshot SSO đã sạch) mà phiên BFF cũ còn cờ: adopt cùng
 *   danh tính vẫn đá về /doi-mat-khau, hạn chế oan không tự
 *   lành dù bằng chứng authoritative đã tắt cờ.
 *
 * Hợp đồng sửa (chỉ route sso-adopt, không đổi kiến trúc SSO):
 * hợp nhất cờ (authoritative thắng, thiếu mới tới snapshot
 * SSO, thiếu cả hai mới giữ cờ phiên cũ khi cùng danh tính)
 * TRƯỚC lối tắt cùng danh tính; cờ hợp nhất khác cờ phiên cũ
 * thì hủy phiên cũ và mint phiên mới đúng cờ (kèm operator
 * SSO mới nhất), cờ như cũ thì giữ nguyên phiên/id như vòng
 * 31. Enrich lỗi/thiếu bằng chứng không tự tắt cờ đang hạn
 * chế (fail-closed) và không tự bật cờ khi chưa có bằng chứng.
 */

const mockResolveFlag = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/baseapi', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/baseapi')>();
  return { ...mod, resolveMustChangePasswordFlag: mockResolveFlag };
});

const mockValidateSsoToken = vi.hoisted(() => vi.fn());
vi.mock('../../src/lib/sso-adopt', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../../src/lib/sso-adopt')>();
  return { ...mod, validateSsoToken: mockValidateSsoToken };
});

const operator = {
  userId: 'user-r44-a',
  userCode: 'NV44A',
  userName: 'Người kiểm vòng 44',
  organizeId: 'org-r44',
  topOrganizeId: 'top-org-r44',
};

function adoptReq(cookie: string, next = '%2Fco-so') {
  return new NextRequest(
    `http://127.0.0.1:3538/api/auth/sso-adopt?next=${next}`,
    { headers: { cookie } },
  );
}

function sessionIdOf(res: Response): string | null {
  const setCookie = res.headers.get('set-cookie') ?? '';
  const match = new RegExp(`${SESSION_COOKIE}=([^;]*)`).exec(setCookie);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

beforeEach(() => {
  mockResolveFlag.mockReset();
  mockResolveFlag.mockResolvedValue(undefined);
  mockValidateSsoToken.mockReset();
});

describe('vòng 44 S2 — sso-adopt cùng danh tính vẫn hợp nhất cờ buộc đổi mật khẩu', () => {
  it('DB đã bật cờ (authoritative true): phiên cũ không hạn chế bị thay, về /doi-mat-khau', async () => {
    const { id: oldId } = createSession(
      withMustChangePassword(operator as never, false),
    );
    mockValidateSsoToken.mockResolvedValue({ ...operator });
    mockResolveFlag.mockResolvedValue(true);
    try {
      const res = await ssoAdoptGet(
        adoptReq(`${SESSION_COOKIE}=${oldId}; ${SSO_COOKIE}=tok-r44-1`),
      );
      expect(res.status).toBe(302);
      expect(res.headers.get('location')).toBe('/doi-mat-khau');
      expect(res.headers.get('cache-control')).toBe('no-store');
      const newId = sessionIdOf(res);
      expect(newId).toBeTruthy();
      expect(newId).not.toBe(oldId);
      expect(getSession(oldId)).toBeNull();
      const minted = getSession(newId);
      expect(minted?.userCode).toBe('NV44A');
      expect(operatorMustChangePassword(minted)).toBe(true);
      const setCookie = res.headers.get('set-cookie') ?? '';
      expect(setCookie).toContain('; HttpOnly');
      expect(setCookie).toContain('; SameSite=Lax');
      expect(setCookie).toContain('; Path=/');
      // Max-Age trượt 30 phút, floor theo mili giây đã trôi.
      const maxAge = Number(/Max-Age=(\d+)/.exec(setCookie)?.[1]);
      expect(maxAge).toBeGreaterThan(1700);
      expect(maxAge).toBeLessThanOrEqual(1800);
    } finally {
      destroySession(oldId);
    }
  });

  it('DB đã tắt cờ (authoritative false): phiên cũ đang hạn chế được thay, về đích gốc', async () => {
    const { id: oldId } = createSession(
      withMustChangePassword(operator as never, true),
    );
    mockValidateSsoToken.mockResolvedValue({ ...operator });
    mockResolveFlag.mockResolvedValue(false);
    try {
      const res = await ssoAdoptGet(
        adoptReq(`${SESSION_COOKIE}=${oldId}; ${SSO_COOKIE}=tok-r44-2`),
      );
      expect(res.headers.get('location')).toBe('/co-so');
      const newId = sessionIdOf(res);
      expect(newId).toBeTruthy();
      expect(newId).not.toBe(oldId);
      expect(getSession(oldId)).toBeNull();
      expect(operatorMustChangePassword(getSession(newId))).toBe(false);
    } finally {
      destroySession(oldId);
    }
  });

  it('snapshot SSO bật cờ, enrich thiếu: vẫn ép hạn chế dù phiên cũ chưa có cờ', async () => {
    const { id: oldId } = createSession(operator as never);
    mockValidateSsoToken.mockResolvedValue(
      withMustChangePassword(operator as never, true),
    );
    mockResolveFlag.mockResolvedValue(undefined);
    try {
      const res = await ssoAdoptGet(
        adoptReq(`${SESSION_COOKIE}=${oldId}; ${SSO_COOKIE}=tok-r44-3`),
      );
      expect(res.headers.get('location')).toBe('/doi-mat-khau');
      const newId = sessionIdOf(res);
      expect(newId).not.toBe(oldId);
      expect(operatorMustChangePassword(getSession(newId))).toBe(true);
    } finally {
      destroySession(oldId);
    }
  });

  it('không bằng chứng mới (enrich undefined, snapshot thiếu cờ): giữ nguyên phiên cũ cả hai trạng thái cờ', async () => {
    for (const flag of [false, true]) {
      const { id: oldId } = createSession(
        withMustChangePassword(operator as never, flag),
      );
      mockValidateSsoToken.mockResolvedValue({ ...operator });
      mockResolveFlag.mockResolvedValue(undefined);
      try {
        const res = await ssoAdoptGet(
          adoptReq(`${SESSION_COOKIE}=${oldId}; ${SSO_COOKIE}=tok-r44-4`),
        );
        // Cờ như cũ -> giữ nguyên id, không mint; đích theo cờ cũ.
        expect(res.headers.get('location')).toBe(
          flag ? '/doi-mat-khau' : '/co-so',
        );
        expect(sessionIdOf(res)).toBeNull();
        expect(operatorMustChangePassword(getSession(oldId))).toBe(flag);
      } finally {
        destroySession(oldId);
      }
    }
  });

  it('cờ hợp nhất trùng cờ cũ: giữ nguyên phiên/id như vòng 31, không mint thừa', async () => {
    const { id: oldId } = createSession(
      withMustChangePassword(operator as never, true),
    );
    mockValidateSsoToken.mockResolvedValue({ ...operator });
    mockResolveFlag.mockResolvedValue(true);
    try {
      const res = await ssoAdoptGet(
        adoptReq(`${SESSION_COOKIE}=${oldId}; ${SSO_COOKIE}=tok-r44-5`),
      );
      expect(res.headers.get('location')).toBe('/doi-mat-khau');
      expect(sessionIdOf(res)).toBeNull();
      expect(operatorMustChangePassword(getSession(oldId))).toBe(true);
    } finally {
      destroySession(oldId);
    }
  });
});

describe('vòng 44 S2 — khóa hợp đồng session/CSRF còn lại (guard)', () => {
  it('đăng xuất: hủy phiên phía máy chủ và xóa cookie đủ cờ, no-store', async () => {
    const { id } = createSession(operator as never);
    const res = await logoutPost(
      new NextRequest('http://127.0.0.1:3538/api/auth/logout', {
        method: 'POST',
        headers: { cookie: `${SESSION_COOKIE}=${id}` },
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(res.headers.get('cache-control')).toBe('no-store');
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain(`${SESSION_COOKIE}=;`);
    expect(setCookie).toContain('; HttpOnly');
    expect(setCookie).toContain('; SameSite=Lax');
    expect(setCookie).toContain('; Path=/');
    expect(setCookie).toContain('Max-Age=0');
    expect(getSession(id)).toBeNull();
  });

  it('session chưa đăng nhập: 401 {ok:false,user:null}, no-store, không Set-Cookie', async () => {
    const res = await sessionGet(
      new NextRequest('http://127.0.0.1:3538/api/auth/session'),
    );
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ ok: false, user: null });
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('CSRF: Origin same-site khác cổng và Origin mang path mã hóa đều bị chặn', () => {
    const base = { host: '127.0.0.1:3538' };
    expect(
      checkSameOrigin(
        new Headers({
          ...base,
          origin: 'http://127.0.0.1:9999',
          'sec-fetch-site': 'same-site',
        }),
      ).ok,
    ).toBe(false);
    // Origin đúng chuẩn không mang path; dạng mã hóa %2f trong
    // path vẫn là path -> chặn, không lách qua giải mã.
    expect(
      checkSameOrigin(
        new Headers({
          ...base,
          origin: 'http://127.0.0.1:3538%2f..%2fapi',
          'sec-fetch-site': 'same-origin',
        }),
      ).ok,
    ).toBe(false);
    expect(
      checkSameOrigin(
        new Headers({
          ...base,
          origin: 'http://127.0.0.1:3538',
          'sec-fetch-site': 'same-origin',
        }),
      ).ok,
    ).toBe(true);
  });

  it('đích ?next= lạ qua adopt không open-redirect: về / khi chưa có phiên SSO', async () => {
    mockValidateSsoToken.mockResolvedValue(null);
    const res = await ssoAdoptGet(
      adoptReq('', encodeURIComponent('//host-la.example/co-so')),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/login?next=%2F');
    expect(res.headers.get('location')).not.toContain('host-la');
  });
});
