import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

/**
 * Vòng 8 S1 (session/auth) — đóng hai residual vòng 7:
 * (1) Login route chỉ kiểm `!user.id`: CheckPwd trả id toàn khoảng
 *     trắng/ký tự vô hình mà account thật thì hasOperatorIdentity
 *     (vòng 7) vẫn cho mint phiên mang userId trắng; cả id lẫn
 *     account trắng thì createSession throw và route trả 502 như
 *     lỗi upstream. Danh tính CheckPwd trắng phải fail-closed 401
 *     (cùng thông điệp sai mật khẩu, không lộ chi tiết), không mint
 *     phiên, không Set-Cookie.
 * (2) Nâng quyền qua tham chiếu dùng chung: createSession lưu thẳng
 *     object operator của caller và getSession trả thẳng object
 *     trong store, nên sửa object gốc sau mint (isRoot=true, đẩy
 *     thêm roleIdList) hoặc sửa object trả ra đều đổi quyền của
 *     phiên đã mint ở lần đọc sau. Biên store phải chụp snapshot
 *     sâu khi mint và trả bản sao sâu khi đọc; sửa danh tính trên
 *     object gốc sau mint vẫn làm phiên chết (giữ chốt vòng 7).
 */
vi.mock('@/lib/baseapi', () => ({
  checkPwd: vi.fn(),
}));

import { checkPwd } from '@/lib/baseapi';
import { createSession, getSession, SESSION_COOKIE } from '@/lib/session';
import { POST as loginPOST } from '@/app/api/auth/login/route';

function loginReq() {
  return new NextRequest('http://127.0.0.1:3020/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: '000000', password: 'mat-khau' }),
  });
}

describe('mrqc-r8-s1 login id trắng + snapshot phiên', () => {
  beforeEach(() => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.stubEnv('NODE_ENV', 'test');
    vi.clearAllMocks();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('CheckPwd trả id trắng/vô hình -> 401, không mint phiên, không Set-Cookie', async () => {
    for (const id of ['   ', '\t\n', '\u200b\ufeff', '\u00ad']) {
      vi.mocked(checkPwd).mockResolvedValue({
        id,
        account: '000000',
        topOrganizeId: 'org-1',
      } as never);
      const res = await loginPOST(loginReq());
      expect(res.status).toBe(401);
      expect(res.headers.get('set-cookie')).toBeNull();
      const body = (await res.json()) as { ok: boolean; error?: string };
      expect(body.ok).toBe(false);
      expect(body.error).toContain('không đúng');
    }
  });

  it('CheckPwd trả cả id lẫn account trắng -> 401 thay vì 502, không Set-Cookie', async () => {
    vi.mocked(checkPwd).mockResolvedValue({
      id: '  ',
      account: '\u200b',
      topOrganizeId: 'org-1',
    } as never);
    const res = await loginPOST(loginReq());
    expect(res.status).toBe(401);
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('CheckPwd trả account trắng dù id thật -> 401, không mint phiên', async () => {
    vi.mocked(checkPwd).mockResolvedValue({
      id: 'u-r8s1',
      account: '   ',
      topOrganizeId: 'org-1',
    } as never);
    const res = await loginPOST(loginReq());
    expect(res.status).toBe(401);
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('CheckPwd trả danh tính thật -> 200, Set-Cookie phiên đọc được', async () => {
    vi.mocked(checkPwd).mockResolvedValue({
      id: 'u-r8s1-ok',
      account: '000000',
      topOrganizeId: 'org-1',
    } as never);
    const res = await loginPOST(loginReq());
    expect(res.status).toBe(200);
    const cookie = res.headers.get('set-cookie') ?? '';
    expect(cookie).toContain(`${SESSION_COOKIE}=`);
    const value = cookie.split(';')[0].split('=').slice(1).join('=');
    expect(getSession(value)?.userId).toBe('u-r8s1-ok');
    expect(getSession(value)?.userCode).toBe('000000');
  });

  it('sửa object gốc sau mint không nâng được quyền phiên đã mint', () => {
    const operator = {
      userId: 'u-r8s1-snap',
      userCode: '000000',
      userName: 'Người dùng thường',
      isRoot: false,
      isAdministrator: false,
      isHospAdministrator: false,
      roleIdList: ['role-thuong'],
      extra: { level: 1, tags: ['a'] },
    };
    const s = createSession(operator as never);
    operator.isRoot = true;
    operator.isAdministrator = true;
    operator.roleIdList.push('role-admin');
    operator.extra.level = 99;
    operator.extra.tags.push('b');
    operator.userName = 'Đã sửa';
    const read = getSession(s.id) as typeof operator | null;
    expect(read?.isRoot).toBe(false);
    expect(read?.isAdministrator).toBe(false);
    expect(read?.roleIdList).toEqual(['role-thuong']);
    expect(read?.extra).toEqual({ level: 1, tags: ['a'] });
    expect(read?.userName).toBe('Người dùng thường');
  });

  it('sửa object trả ra không đổi phiên ở lần đọc sau', () => {
    const s = createSession({
      userId: 'u-r8s1-out',
      userCode: '000001',
      isRoot: false,
      roleIdList: ['role-thuong'],
      extra: { level: 1 },
    } as never);
    const first = getSession(s.id) as {
      userId: string;
      isRoot: boolean;
      roleIdList: string[];
      extra: { level: number };
    } | null;
    expect(first).not.toBeNull();
    first!.isRoot = true;
    first!.roleIdList.push('role-admin');
    first!.extra.level = 99;
    first!.userId = 'u-khac';
    const second = getSession(s.id) as typeof first;
    expect(second).not.toBe(first);
    expect(second?.userId).toBe('u-r8s1-out');
    expect(second?.isRoot).toBe(false);
    expect(second?.roleIdList).toEqual(['role-thuong']);
    expect(second?.extra).toEqual({ level: 1 });
    expect(second?.roleIdList).not.toBe(first!.roleIdList);
  });

  it('sửa danh tính trên object gốc sau mint làm phiên chết (chốt vòng 7)', () => {
    const operator = { userId: 'u-r8s1-tamper', userCode: '000002' };
    const s = createSession(operator);
    expect(getSession(s.id)?.userId).toBe('u-r8s1-tamper');
    operator.userId = 'u-nguoi-khac';
    expect(getSession(s.id)).toBeNull();
  });

  it('__proto__ trong operator passthrough không đổi prototype bản lưu', () => {
    const operator = JSON.parse(
      '{"userId":"u-r8s1-proto","userCode":"000003","isRoot":false,' +
        '"__proto__":{"isRoot":true,"isAdministrator":true}}',
    ) as never;
    const s = createSession(operator);
    const read = getSession(s.id);
    expect(read?.isRoot).toBe(false);
    expect(read?.isAdministrator).toBeUndefined();
    expect(Object.getPrototypeOf(read)).toBe(Object.prototype);
  });
});
