import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import {
  getUaLoginParam,
  isUaAccessTokenShape,
  resolveUaLoginTarget,
} from '@/lib/legacy-route-redirects';
import {
  adoptTargetFromRequest,
  resolveAdoptTarget,
} from '@/lib/login-target';
import {
  clearSsoMustChangePassword,
  normalizeOperator,
} from '@/lib/sso-adopt';
import { middleware } from '@/middleware';
import { GET as legacyRedirectGET } from '@/app/api/legacy-redirect/route';

/**
 * dot-2986 review171 slice4 (UALogin residual sau dot2962/2967/
 * 2976, senior tự approve — Planning/Review): audit case/encoded/
 * token-leak/returnUrl/fail-closed còn hai defect thật:
 * 1) Cắt access_token chỉ nằm ở resolveUaLoginTarget (returnUrl
 *    UALogin). Đích adopt/login thường (deep-link trang kèm
 *    ?access_token=… + cookie SSO -> middleware adopt, ?next= của
 *    sso-adopt/LoginForm, x-legacy-next gọi thẳng handler) giữ
 *    nguyên token trong Location/next/history/Referer. Đích sau
 *    đăng nhập không bao giờ cần access_token (token phiên SSO
 *    chỉ trình ở UALogin/cookie) nên cắt ở resolveAdoptTarget —
 *    cổng chung mọi đích — mọi case/fold/encoded, query/fragment/
 *    semicolon/matrix-param, giữ nguyên tham số còn lại.
 * 2) clearSsoMustChangePassword đọc/ghi đúng khóa PascalCase
 *    'MustChangePassword' trong khi dot2976 normalizeOperator đã
 *    bind field case-variant như Newtonsoft gốc: payload variant
 *    (mustchangepassword:true) không được xóa cờ (phiên hạn chế
 *    hồi sinh sau đổi mật khẩu), payload trùng hai case cùng true
 *    bị ghi false một khóa để lại true khóa kia -> normalizeOperator
 *    reject cả operator (validate SSO chết oan). Xóa mọi khóa fold
 *    trùng khi tất cả cùng true; giá trị lệch nhau/sai kiểu giữ
 *    nguyên fail-closed như normalizeOperator.
 * Khóa thêm fail-closed đã đúng: khóa query đệm khoảng trắng và
 * token nối ';returnUrl=' không bind như gốc, không rơi cookie.
 */
const GUID = 'b245a633-1976-4dae-9153-58afed9d2b70';

function fakeRedis(initial: string) {
  let stored = initial;
  return {
    client: {
      get: async () => stored,
      eval: async (
        _script: string,
        _numKeys: number,
        _key: string,
        raw: string,
        next: string,
      ) => {
        if (raw !== stored) return 0;
        stored = next;
        return 1;
      },
    },
    stored: () => stored,
  };
}

describe('dot2986 đích adopt/login cắt access_token (token leak residual)', () => {
  it('resolveAdoptTarget cắt mọi case/fold/encoded ở query + fragment', () => {
    expect(resolveAdoptTarget(`/to-chuc?access_token=${GUID}`)).toBe('/to-chuc');
    expect(resolveAdoptTarget(`/to-chuc?x=1&Access_Token=${GUID}&y=2`)).toBe(
      '/to-chuc?x=1&y=2',
    );
    expect(resolveAdoptTarget(`/to-chuc?acceſs_token=${GUID}`)).toBe('/to-chuc');
    expect(resolveAdoptTarget(`/to-chuc?access%5Ftoken=${GUID}`)).toBe('/to-chuc');
    expect(resolveAdoptTarget(`/to-chuc?access%255Ftoken=${GUID}`)).toBe('/to-chuc');
    expect(resolveAdoptTarget(`/to-chuc?%20access_token%09=${GUID}&x=1`)).toBe(
      '/to-chuc?x=1',
    );
    expect(resolveAdoptTarget(`/to-chuc#access_token=${GUID}`)).toBe('/to-chuc');
    expect(resolveAdoptTarget(`/to-chuc?x=1;ACCESS_TOKEN=${GUID}`)).toBe(
      '/to-chuc?x=1',
    );
    expect(resolveAdoptTarget(`/to-chuc;access_token=${GUID}`)).toBe('/to-chuc');
    // Tham số hợp lệ giữ nguyên mã hoá/thứ tự, đích sạch không đổi.
    expect(resolveAdoptTarget('/to-chuc?x=a%20b&y=2#muc-1')).toBe(
      '/to-chuc?x=a%20b&y=2#muc-1',
    );
    expect(resolveAdoptTarget('/to-chuc?x=1;y=2')).toBe('/to-chuc?x=1;y=2');
  });

  it('adoptTargetFromRequest + handler legacy-next không mang token vào Location', () => {
    expect(
      adoptTargetFromRequest({
        nextUrl: { searchParams: new URLSearchParams() },
        url: 'http://127.0.0.1/api/auth/sso-adopt',
        headers: new Headers({ 'x-adopt-next': `/to-chuc?Access_Token=${GUID}` }),
      }),
    ).toBe('/to-chuc');
    const req = {
      method: 'GET',
      headers: new Headers({
        'x-legacy-path': '/Login/Index',
        'x-legacy-next': `/to-chuc?access_token=${GUID}`,
      }),
    } as never;
    const res = legacyRedirectGET(req);
    expect(res.headers.get('location')).toBe('/login?next=%2Fto-chuc');
    expect(res.headers.get('location')).not.toContain(GUID);
  });

  it('returnUrl UALogin vẫn cắt như dot2967/2976 (không hồi quy)', () => {
    expect(resolveUaLoginTarget(`/to-chuc?access_token=${GUID}`)).toBe('/to-chuc');
    expect(resolveUaLoginTarget('/HOME/INDEX')).toBe('/');
    expect(resolveUaLoginTarget(`/LOGIN/UALOGIN?access_token=${GUID}`)).toBe('/');
  });
});

describe('dot2986 clearSsoMustChangePassword case-variant', () => {
  it('payload variant mustchangepassword:true được xóa cờ canonical', async () => {
    const fake = fakeRedis(
      JSON.stringify({ UserId: 'u-1', mustchangepassword: true }),
    );
    await expect(
      clearSsoMustChangePassword(GUID, fake.client as never),
    ).resolves.toBe(true);
    const after = JSON.parse(fake.stored()) as Record<string, unknown>;
    expect(after['MustChangePassword']).toBe(false);
    expect(after['mustchangepassword']).toBeUndefined();
    expect(normalizeOperator(after)?.mustChangePassword).toBe(false);
  });

  it('trùng hai case cùng true: xóa cả hai, operator còn validate được', async () => {
    const fake = fakeRedis(
      JSON.stringify({
        UserId: 'u-1',
        MustChangePassword: true,
        mustchangepassword: true,
      }),
    );
    await expect(
      clearSsoMustChangePassword(GUID, fake.client as never),
    ).resolves.toBe(true);
    const after = JSON.parse(fake.stored()) as Record<string, unknown>;
    expect(normalizeOperator(after)).not.toBeNull();
    expect(normalizeOperator(after)?.mustChangePassword).toBe(false);
  });

  it('giá trị lệch nhau/sai kiểu: không ghi, fail-closed như normalize', async () => {
    for (const payload of [
      { UserId: 'u-1', MustChangePassword: true, mustchangepassword: false },
      { UserId: 'u-1', mustchangepassword: 'true' },
      { UserId: 'u-1', MustChangePassword: false },
    ]) {
      const initial = JSON.stringify(payload);
      const fake = fakeRedis(initial);
      await expect(
        clearSsoMustChangePassword(GUID, fake.client as never),
      ).resolves.toBe(false);
      expect(fake.stored()).toBe(initial);
    }
  });
});

describe('dot2986 fail-closed khóa đệm/semicolon đã đúng (khóa test)', () => {
  it('khóa đệm khoảng trắng không bind; token nối ; hỏng shape', () => {
    expect(
      getUaLoginParam(new URLSearchParams(`%20access_token=${GUID}`), 'access_token'),
    ).toBeNull();
    const joined = getUaLoginParam(
      new URLSearchParams(`access_token=${GUID};returnUrl=/to-chuc`),
      'access_token',
    );
    expect(isUaAccessTokenShape(joined)).toBe(false);
    // Middleware UALogin khóa đệm: header rỗng tường minh, không cookie.
    const res = middleware(
      new NextRequest(
        `http://127.0.0.1:3533/Login/UALogin?%20access_token=${GUID}`,
      ),
    );
    expect(res.headers.get('x-middleware-rewrite')).toContain(
      '/api/auth/sso-adopt',
    );
    expect(res.headers.get('x-middleware-request-x-ua-login-token')).toBe('');
  });
});
