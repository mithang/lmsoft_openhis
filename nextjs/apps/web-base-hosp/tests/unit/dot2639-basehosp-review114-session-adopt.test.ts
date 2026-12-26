import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SSO_COOKIE } from '@/lib/cookies';
import { getOrAdoptSession } from '@/lib/session-adopt';
import {
  SESSION_COOKIE,
  createSession,
  destroySession,
  getSession,
} from '@/lib/session';
import { GET as returnSsoHomeGET } from '@/app/api/auth/return-sso-home/route';

/**
 * dot-2639 (review114 slice1, X-04/X-06/X-09 residual session-adopt):
 * dot-2515 đã chốt UALogin gốc — cookie SSO validate ra danh tính KHÁC
 * thì thay danh tính portal (AddCurrent), SSO chết thì giữ session BFF
 * trực tiếp. Nhưng quyết định đó chỉ chạy ở route sso-adopt, mà
 * middleware chỉ rewrite sang sso-adopt khi cookie BFF THIẾU. Cookie
 * BFF còn + record còn sống thì mọi BFF route/requireOperator qua
 * getOrAdoptSession trả danh tính cũ vô hạn theo sliding, dù SSO đã
 * đổi người — không nhất quán với dot-2515/gốc GetCurrent (đọc Redis
 * mỗi request). Fix: getOrAdoptSession revalidate SSO có throttle
 * 60s khi BFF còn sống + có cookie SSO (cùng người -> refresh operator
 * tại chỗ giữ id; khác người -> hủy cũ mint mới; SSO chết/lỗi -> giữ
 * BFF như dot-2515, throttle luôn để Redis sập không cộng timeout vào
 * mọi request). Không cookie SSO -> không chạm Redis như cũ.
 * return-sso-home: BFF mất/hết hạn nhưng SSO còn sống thì vẫn lấy
 * userCode từ SSO để xóa đúng cookie LoginFlag (không mint session).
 * Helper guard chết getCatalogOperator/getUsersOperator/
 * getStaffOperator (getSession trần, không route nào dùng từ dot-2519)
 * bị xóa để không ai tái dùng bypass adopt.
 */
const mocks = vi.hoisted(() => ({ validateSsoToken: vi.fn() }));

vi.mock('@/lib/sso-adopt', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/sso-adopt')>();
  return { ...actual, validateSsoToken: mocks.validateSsoToken };
});

const T0 = new Date('2026-12-25T21:00:00+07:00').getTime();
const USER_A = {
  userId: 'u-a',
  userCode: '000000',
  userName: 'Nguoi A',
  topOrganizeId: 'org-1',
  organizeId: 'org-1',
};
const USER_B = {
  userId: 'u-b',
  userCode: '111111',
  userName: 'Nguoi B',
  topOrganizeId: 'org-1',
  organizeId: 'org-1',
};

function reqWithCookies(cookies: Record<string, string>) {
  return {
    cookies: {
      get: (name: string) =>
        cookies[name] ? { value: cookies[name] } : undefined,
    },
  } as never;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(T0);
  mocks.validateSsoToken.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  delete process.env.SSO_URL;
});

describe('dot2639 getOrAdoptSession — BFF còn sống + SSO đổi người', () => {
  it('SSO là người khác -> hủy session cũ, mint mới, Set-Cookie id mới', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue(USER_B);

    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-b' }),
    );

    expect(res?.operator.userCode).toBe('111111');
    expect(res?.adoptedCookieHeader).toContain('Max-Age=1800');
    expect(res?.adoptedCookieHeader).not.toContain(`${SESSION_COOKIE}=${id};`);
    expect(getSession(id)).toBeNull();
    const newId = res!.adoptedCookieHeader!.match(
      new RegExp(`${SESSION_COOKIE}=([^;]+);`),
    )![1];
    expect(getSession(newId)?.userCode).toBe('111111');
    destroySession(newId);
  });

  it('SSO cùng người -> giữ id, refresh operator (vai trò/org mới), không mint', async () => {
    const { id } = createSession({ ...USER_A, userName: 'Ten cu' }, 'sso');
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue({
      ...USER_A,
      userName: 'Ten moi',
      isRoot: true,
    });

    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-a' }),
    );

    expect(res?.operator.userName).toBe('Ten moi');
    expect(res?.adoptedCookieHeader).toBeNull();
    expect(getSession(id)?.userName).toBe('Ten moi');
    destroySession(id);
  });

  it('SSO chết/lỗi -> giữ session BFF trực tiếp (dot-2515), throttle revalidate 60s', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 61 * 1000);
    mocks.validateSsoToken.mockResolvedValue(null);
    const req = reqWithCookies({
      [SESSION_COOKIE]: id,
      [SSO_COOKIE]: 'tok-chet',
    });

    const first = await getOrAdoptSession(req);
    expect(first?.operator.userCode).toBe('000000');
    expect(first?.adoptedCookieHeader).toBeNull();
    expect(mocks.validateSsoToken).toHaveBeenCalledTimes(1);

    vi.setSystemTime(T0 + 90 * 1000);
    const second = await getOrAdoptSession(req);
    expect(second?.operator.userCode).toBe('000000');
    expect(mocks.validateSsoToken).toHaveBeenCalledTimes(1);
    destroySession(id);
  });

  it('trong throttle 60s từ lúc mint/adopt -> không chạm Redis', async () => {
    const { id } = createSession(USER_A, 'sso');
    vi.setSystemTime(T0 + 30 * 1000);
    mocks.validateSsoToken.mockResolvedValue(USER_B);

    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-b' }),
    );

    expect(res?.operator.userCode).toBe('000000');
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
    destroySession(id);
  });

  it('login trực tiếp (origin direct) + SSO người khác -> không bị giành phiên', async () => {
    const { id } = createSession(USER_A);
    vi.setSystemTime(T0 + 10 * 60 * 1000);
    mocks.validateSsoToken.mockResolvedValue(USER_B);

    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id, [SSO_COOKIE]: 'tok-b' }),
    );

    expect(res?.operator.userCode).toBe('000000');
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
    destroySession(id);
  });

  it('không cookie SSO -> không chạm Redis, trong grace giữ như cũ (dot-2676: quá grace fail-closed)', async () => {
    const { id } = createSession(USER_A, 'sso');
    // dot-2676: mốc +10 phút cũ nay quá grace 5 phút dot-2670 nên
    // phải hủy + null (test dot2676); trong grace vẫn giữ, không Redis.
    vi.setSystemTime(T0 + 4 * 60 * 1000);

    const res = await getOrAdoptSession(
      reqWithCookies({ [SESSION_COOKIE]: id }),
    );

    expect(res?.operator.userCode).toBe('000000');
    expect(mocks.validateSsoToken).not.toHaveBeenCalled();
    destroySession(id);
  });
});

describe('dot2639 return-sso-home — cookie BFF mất, SSO còn sống', () => {
  it('vẫn xóa đúng cookie LoginFlag theo userCode SSO, không mint session', async () => {
    process.env.SSO_URL = 'http://127.0.0.1:5208';
    mocks.validateSsoToken.mockResolvedValue(USER_B);
    const req = {
      cookies: {
        get: (name: string) =>
          name === SSO_COOKIE ? { value: 'tok-b' } : undefined,
      },
    } as never;

    const res = await returnSsoHomeGET(req);

    expect(res.status).toBe(302);
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('_111111_LoginFlag=;');
    expect(setCookie).toContain(`${SESSION_COOKIE}=;`);
    expect(setCookie).not.toContain('Max-Age=1800');
  });
});

describe('dot2639 audit khóa — mọi BFF route qua adopt hoặc exempt có lý do', () => {
  const appRoot = join(__dirname, '..', '..');
  const apiRoot = join(appRoot, 'src', 'app', 'api');

  function routeFiles(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory()
        ? routeFiles(join(dir, e.name))
        : e.name === 'route.ts'
          ? [join(dir, e.name)]
          : [],
    );
  }

  it('41 route: guard adopt/baseBff hoặc exempt liệt kê tường minh', () => {
    const exempt = new Map([
      ['auth/login/route.ts', 'login trực tiếp, chưa có session'],
      ['auth/logout/route.ts', 'chỉ hủy session BFF + xóa cookie'],
      ['auth/sso-adopt/route.ts', 'chính là đường adopt UALogin'],
      ['auth/client-ip/route.ts', 'anonymous đúng gốc HandlerLogin'],
      ['auth/return-sso-home/route.ts', 'hủy phiên + validate SSO lấy userCode'],
      ['health/route.ts', 'liveness hằng số, không dữ liệu'],
      ['legacy-redirect/route.ts', '307 từ bảng legacy đã validate'],
    ]);
    const files = routeFiles(apiRoot);
    expect(files).toHaveLength(41); // dot-2769 X-15 thêm 2 route print có guard
    for (const file of files) {
      const rel = file.slice(apiRoot.length + 1);
      const src = readFileSync(file, 'utf8');
      if (exempt.has(rel)) continue;
      expect(
        /getOrAdoptSession\(|baseBff(Get|Post)\b/.test(src),
        `${rel} phải guard qua getOrAdoptSession/baseBff`,
      ).toBe(true);
      expect(src, `${rel} không guard getSession trần`).not.toMatch(
        /\bgetSession\(/,
      );
    }
  });

  it('helper guard chết getSession-trần đã xóa khỏi catalog/users/staff', () => {
    for (const lib of ['catalog.ts', 'users.ts', 'staff.ts']) {
      const src = readFileSync(join(appRoot, 'src', 'lib', lib), 'utf8');
      expect(src, lib).not.toMatch(
        /export function get(Catalog|Users|Staff)Operator/,
      );
      expect(src, lib).not.toMatch(/\bgetSession\(/);
    }
  });
});
