import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  UA_LOGIN_TOKEN_HEADER,
  getUaLoginParam,
  isUaAccessTokenShape,
  resolveLegacyLoginAction,
  resolveUaLoginTarget,
} from '@/lib/legacy-route-redirects';
import { normalizeOperator } from '@/lib/sso-adopt';
import { middleware } from '@/middleware';
import { GET as legacyRedirectGET } from '@/app/api/legacy-redirect/route';

/**
 * dot-2976 review170 slice4 (UALogin case-variant, audit so gốc):
 * routing/model-binding/Newtonsoft gốc khớp OrdinalIgnoreCase
 * (kể cả fold ſ->s, K->k), route gốc {controller}/{action}/{id?}
 * nên segment id thừa vẫn chạy action, segment percent-encoded
 * chữ ASCII vẫn là action đó; token phiên do Guid.NewGuid()
 * sinh lowercase và Redis/== gốc khớp exact nên GUID uppercase
 * là token hỏng. Next trước dot này: path encoded/id rơi xuống
 * adopt-theo-cookie hoặc rewrite /login giữ access_token trên
 * URL, GUID uppercase qua shape chạm Redis khóa variant,
 * operator JSON field khác hoa/thường bị bỏ (identity mất hoặc
 * cờ quyền variant bị lờ), access_token trong fragment/semicolon
 * của returnUrl lọt vào đích. Khóa fail-closed đúng gốc, chặt
 * hơn ở chỗ trùng field khác giá trị -> reject, token bị cắt
 * khỏi mọi phần đích.
 */
const GUID = 'b245a633-1976-4dae-9153-58afed9d2b70';
const GUID_UPPER = GUID.toUpperCase();

function mw(path: string, init?: { method?: string }) {
  return middleware(
    new NextRequest(`http://127.0.0.1:3533${path}`, {
      method: init?.method ?? 'GET',
    }),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('dot2976 path case-variant UALogin/Login', () => {
  it('ASCII case mọi action + slash cuối như routing gốc', () => {
    expect(resolveLegacyLoginAction('/LOGIN/UALOGIN')).toBe('ualogin');
    expect(resolveLegacyLoginAction('/LoGiN/UaLoGiN/')).toBe('ualogin');
    expect(resolveLegacyLoginAction('/login/OUTLOGIN')).toBe('outlogin');
    expect(resolveLegacyLoginAction('/LOGIN/ReturnSSOHome')).toBe(
      'returnssohome',
    );
    expect(resolveLegacyLoginAction('/login/getwebclientIP')).toBe(
      'getwebclientip',
    );
    expect(resolveLegacyLoginAction('/LOGIN/CHECKLOGIN')).toBe('fail-closed');
    expect(resolveLegacyLoginAction('/login/GETAUTHCODE')).toBe('fail-closed');
    expect(resolveLegacyLoginAction('/LOGIN/INDEX')).toBe('index');
    expect(resolveLegacyLoginAction('/LoGiN')).toBe('index');
  });

  it('segment id thừa {id?} vẫn là action gốc, 2 segment thừa thì không', () => {
    expect(resolveLegacyLoginAction('/Login/UALogin/123')).toBe('ualogin');
    expect(resolveLegacyLoginAction('/login/ualogin/abc/')).toBe('ualogin');
    expect(resolveLegacyLoginAction('/Login/OutLogin/9')).toBe('outlogin');
    expect(resolveLegacyLoginAction('/Login/Index/5')).toBe('index');
    expect(resolveLegacyLoginAction('/Login/CheckLogin/5')).toBe(
      'fail-closed',
    );
    expect(resolveLegacyLoginAction('/Login/UALogin/a/b')).toBeNull();
    expect(resolveLegacyLoginAction('/Login//UALogin')).toBeNull();
    expect(resolveLegacyLoginAction('/Login/UALogin.')).toBeNull();
  });

  it('percent-encoded chữ ASCII trong segment vẫn là action gốc', () => {
    expect(resolveLegacyLoginAction('/Login/%55ALogin')).toBe('ualogin');
    expect(resolveLegacyLoginAction('/%4cogin/UALogin')).toBe('ualogin');
    expect(resolveLegacyLoginAction('/Login/UALog%69n/7')).toBe('ualogin');
    // Encoded separator/dot/double-encode không được giải thành action.
    expect(resolveLegacyLoginAction('/Login%2FUALogin')).toBeNull();
    expect(resolveLegacyLoginAction('/Login/UALogin%2Fextra')).toBeNull();
    expect(resolveLegacyLoginAction('/Login/%2555ALogin')).toBeNull();
    expect(resolveLegacyLoginAction('/Login/UALogin%2e')).toBeNull();
  });

  it('fold OrdinalIgnoreCase ſ->s, K->k (kể cả dạng percent-encoded UTF-8)', () => {
    expect(resolveLegacyLoginAction('/Login/ReturnſſoHome')).toBe(
      'returnssohome',
    );
    expect(resolveLegacyLoginAction('/Login/ChecKLogin')).toBe('fail-closed');
    expect(resolveLegacyLoginAction('/Login/Return%C5%BF%C5%BFoHome')).toBe(
      'returnssohome',
    );
    expect(resolveLegacyLoginAction('/Login/Chec%E2%84%AALogin')).toBe(
      'fail-closed',
    );
  });

  it('middleware UALogin encoded/id: token qua header, không rơi cookie/login', () => {
    for (const path of [
      `/Login/%55ALogin?access_token=${GUID}&returnUrl=%2FHome%2FIndex`,
      `/LOGIN/UALOGIN/42?Access_Token=${GUID}&ReturnUrl=%2FDuty%2FIndex`,
    ]) {
      const res = mw(path);
      expect(res.headers.get('x-middleware-rewrite')).toContain(
        '/api/auth/sso-adopt',
      );
      expect(
        res.headers.get(`x-middleware-request-${UA_LOGIN_TOKEN_HEADER}`),
      ).toBe(GUID);
    }
  });

  it('middleware Index variant id/encoded mang returnUrl; POST Index variant fail-closed', () => {
    const res = mw('/Login/Index/5?ReturnUrl=%2FDuty%2FIndex');
    expect(res.headers.get('x-middleware-rewrite')).toContain(
      '/api/legacy-redirect',
    );
    expect(res.headers.get('x-middleware-request-x-legacy-next')).toBe(
      '/to-chuc/chuc-vu',
    );
    const encoded = mw('/%4Cogin/Index?returnUrl=%2FHome%2FIndex');
    expect(encoded.headers.get('x-middleware-request-x-legacy-next')).toBe(
      '/',
    );
    // Index gốc [HttpGet]: POST variant không được rewrite trang login 200.
    const post = mw('/LOGIN/INDEX', { method: 'POST' });
    expect(post.headers.get('x-middleware-rewrite')).toContain(
      '/api/legacy-redirect',
    );
    // Trang /login trần của Next không bị vòng legacy.
    const page = mw('/login');
    expect(page.headers.get('x-middleware-rewrite')).toBeNull();
  });

  it('handler legacy nhận diện Index variant qua header, đích next re-validate', async () => {
    const req = {
      method: 'GET',
      headers: new Headers({
        'x-legacy-path': '/Login/Index/5',
        'x-legacy-next': '/to-chuc/chuc-vu',
      }),
    } as never;
    const res = legacyRedirectGET(req);
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toBe(
      '/login?next=%2Fto-chuc%2Fchuc-vu',
    );
  });
});

describe('dot2976 token GUID case-variant fail-closed', () => {
  it('chỉ GUID lowercase canonical qua shape; uppercase/mixed bị chặn', () => {
    expect(isUaAccessTokenShape(GUID)).toBe(true);
    expect(isUaAccessTokenShape(GUID_UPPER)).toBe(false);
    expect(
      isUaAccessTokenShape('B245a633-1976-4dae-9153-58afed9d2b70'),
    ).toBe(false);
    expect(isUaAccessTokenShape(` ${GUID} `)).toBe(false);
    expect(isUaAccessTokenShape(`{${GUID}}`)).toBe(false);
  });

  it('middleware GUID uppercase: header rỗng tường minh, không chạm Redis variant', () => {
    const res = mw(`/Login/UALogin?access_token=${GUID_UPPER}`);
    expect(res.headers.get('x-middleware-rewrite')).toContain(
      '/api/auth/sso-adopt',
    );
    expect(
      res.headers.get(`x-middleware-request-${UA_LOGIN_TOKEN_HEADER}`),
    ).toBe('');
  });

  it('khóa query fold ſ như binding gốc; trùng variant khác giá trị hỏng', () => {
    expect(
      getUaLoginParam(
        new URLSearchParams(`acceſs_token=${GUID}`),
        'access_token',
      ),
    ).toBe(GUID);
    expect(
      getUaLoginParam(
        new URLSearchParams(
          `access_token=${GUID}&acceſs_token=${GUID_UPPER}`,
        ),
        'access_token',
      ),
    ).toBe('');
  });
});

describe('dot2976 returnUrl cắt access_token mọi case/vị trí', () => {
  it('fragment và semicolon không giữ token trong đích', () => {
    expect(
      resolveUaLoginTarget(`/to-chuc#Access_Token=${GUID}`),
    ).toBe('/to-chuc');
    expect(
      resolveUaLoginTarget(`/to-chuc#phan?ACCESS_TOKEN=${GUID}&x=1`),
    ).toBe('/to-chuc#phan?x=1');
    expect(
      resolveUaLoginTarget(`/to-chuc?x=1;Access_Token=${GUID}`),
    ).toBe('/to-chuc?x=1');
    expect(
      resolveUaLoginTarget(`/to-chuc?x=1&acceſs_token=${GUID}&y=2`),
    ).toBe('/to-chuc?x=1&y=2');
    expect(resolveUaLoginTarget('/to-chuc#muc-1')).toBe('/to-chuc#muc-1');
    expect(resolveUaLoginTarget('/to-chuc?x=1;y=2')).toBe('/to-chuc?x=1;y=2');
  });

  it('returnUrl path case-variant legacy/Login vẫn về đích sạch', () => {
    expect(resolveUaLoginTarget('/HOME/INDEX')).toBe('/');
    expect(
      resolveUaLoginTarget(`/LOGIN/UALOGIN?Access_Token=${GUID}`),
    ).toBe('/');
    expect(resolveUaLoginTarget('/Duty/INDEX')).toBe('/to-chuc/chuc-vu');
  });
});

describe('dot2976 operator JSON field case-variant (Newtonsoft gốc)', () => {
  it('field khác hoa/thường vẫn bind identity như gốc', () => {
    const op = normalizeOperator({
      userid: 'u-case170',
      USERCODE: '000000',
      username: 'Quan tri',
      isroot: false,
      TOPORGANIZEID: 'org-1',
    });
    expect(op?.userId).toBe('u-case170');
    expect(op?.userCode).toBe('000000');
    expect(op?.userName).toBe('Quan tri');
    expect(op?.isRoot).toBe(false);
    expect(op?.topOrganizeId).toBe('org-1');
  });

  it('trùng field khác case khác giá trị -> reject fail-closed', () => {
    expect(
      normalizeOperator({ UserId: 'u-1', userid: 'u-2', UserCode: '000000' }),
    ).toBeNull();
    expect(
      normalizeOperator({ UserId: 'u-1', UserCode: '000000', IsRoot: false, isroot: true }),
    ).toBeNull();
    // Trùng cùng giá trị giữ nguyên.
    expect(
      normalizeOperator({ UserId: 'u-1', userid: 'u-1', UserCode: '000000' })
        ?.userId,
    ).toBe('u-1');
  });

  it('field quyền variant sai kiểu không bị lờ -> reject', () => {
    expect(
      normalizeOperator({ UserId: 'u-1', UserCode: '000000', isroot: 'true' }),
    ).toBeNull();
    expect(
      normalizeOperator({
        UserId: 'u-1',
        UserCode: '000000',
        mustchangepassword: 1,
      }),
    ).toBeNull();
  });
});
