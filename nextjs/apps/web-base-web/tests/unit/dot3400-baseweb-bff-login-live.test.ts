import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * dot-3400 vòng 10 slice 2/6 web-base-web, nền V2.2 6596f506d —
 * chuẩn bị bằng chứng LC-002 (`Login/CheckLogin` gốc ->
 * BFF `POST /api/auth/login`) trong docs/livecheck112-plan.md.
 *
 * Kiểm thử này khóa hợp đồng của route thật với `checkPwd` được
 * mock (không đăng nhập thật, không chạm BaseAPI/cơ sở dữ liệu)
 * và store phiên thật của `@/lib/session`:
 * - thành công: mint đúng một cookie phiên httpOnly, Max-Age
 *   1800 giây, phiên dùng được và trượt theo hoạt động qua mốc
 *   30 phút, để yên quá 30 phút thì hết hạn thật;
 * - sai mật khẩu/tài khoản không tồn tại/id rỗng: cùng một lỗi
 *   401 chung chung, không Set-Cookie, không lộ mật khẩu đã gửi
 *   hay việc tài khoản có tồn tại hay không;
 * - dữ liệu vào không hợp lệ: 400 và tuyệt đối không gọi
 *   `checkPwd` (không tốn một lượt thử đăng nhập ở hệ thống gốc);
 * - lỗi phía máy chủ xác thực: 502 với thông điệp thân thiện,
 *   không lộ mật khẩu/host/chi tiết kỹ thuật.
 * Quy trình chạy trực tiếp (live) một lần duy nhất nằm ở
 * docs/round10-bff-login.md; kiểm thử này không nâng LC-002
 * lên PASS live.
 */
vi.mock('@/lib/baseapi', () => ({ checkPwd: vi.fn() }));

import { POST } from '@/app/api/auth/login/route';
import { checkPwd } from '@/lib/baseapi';
import { SESSION_COOKIE } from '@/lib/cookies';
import { destroySession, getSession, refreshSessionCookieHeader } from '@/lib/session';

const checkPwdMock = vi.mocked(checkPwd);
const app = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// Dữ liệu giả chỉ dùng trong kiểm thử, không phải tài khoản thật.
const USER = { id: 'u3400', account: 'NV3400', topOrganizeId: 'org-3400' };
const PASSWORD = 'MatKhauKiemThu!3400';
const GENERIC_401 = { ok: false, error: 'Tên đăng nhập hoặc mật khẩu không đúng' };
const GENERIC_400 = { ok: false, error: 'Tên đăng nhập và mật khẩu là bắt buộc' };

function loginRequest(body: unknown): NextRequest {
  return new NextRequest('http://127.0.0.1:3538/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function cookieValue(setCookie: string | null): string {
  expect(setCookie).toBeTruthy();
  const first = (setCookie as string).split(';')[0];
  expect(first.startsWith(`${SESSION_COOKIE}=`)).toBe(true);
  return first.slice(SESSION_COOKIE.length + 1);
}

beforeEach(() => {
  vi.clearAllMocks();
  // Môi trường kiểm thử xác định: ngoài production, không secret
  // ký cookie thừa hưởng từ máy chạy kiểm thử.
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('dot3400 LC-002 đăng nhập BFF thành công — mint cookie phiên trượt', () => {
  it('200 + đúng một cookie httpOnly Max-Age 1800, thân phản hồi không lộ phiên/mật khẩu', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T05:00:00+07:00'));
    checkPwdMock.mockResolvedValue(USER as never);

    const res = await POST(loginRequest({ username: 'NV3400', password: PASSWORD }));

    expect(res.status).toBe(200);
    expect(checkPwdMock).toHaveBeenCalledTimes(1);
    expect(checkPwdMock).toHaveBeenCalledWith('NV3400', PASSWORD);

    const setCookie = res.headers.get('set-cookie');
    const value = cookieValue(setCookie);
    expect(value.length).toBeGreaterThan(0);
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');
    expect(setCookie).toContain('Path=/');
    expect(setCookie).toContain('Max-Age=1800');
    expect(setCookie).not.toContain('Domain=');
    // Ngoài production không ép Secure (loopback http khi kiểm tra
    // trực tiếp); production được khóa ở ca riêng dưới đây.
    expect(setCookie).not.toContain('Secure');

    const text = await res.text();
    // Vòng 28 S2: thêm cờ mustChangePassword (user + top-level).
    expect(JSON.parse(text)).toEqual({
      ok: true,
      user: { userCode: 'NV3400', userId: 'u3400', mustChangePassword: false },
      mustChangePassword: false,
    });
    expect(text).not.toContain(PASSWORD);
    expect(text).not.toContain(value);
    expect(text).not.toContain(USER.topOrganizeId);

    // Cookie vừa mint mở đúng phiên của người vừa xác thực.
    expect(getSession(value)).toMatchObject({
      userId: 'u3400',
      userCode: 'NV3400',
      topOrganizeId: 'org-3400',
    });
    destroySession(value);
  });

  it('phiên trượt theo hoạt động qua mốc 30 phút, để yên quá 30 phút hết hạn thật', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T06:00:00+07:00'));
    checkPwdMock.mockResolvedValue(USER as never);

    const res = await POST(loginRequest({ username: 'NV3400', password: PASSWORD }));
    const value = cookieValue(res.headers.get('set-cookie'));

    // Phút 29 đang thao tác: refresh cấp lại Max-Age đầy cho
    // cùng một cookie, không mint phiên mới.
    vi.advanceTimersByTime(29 * 60 * 1000);
    const refreshed = refreshSessionCookieHeader(value);
    expect(refreshed).toContain(`${SESSION_COOKIE}=${value}`);
    expect(refreshed).toContain('Max-Age=1800');

    // Phút 45, quá mốc cookie gốc: vẫn sống nhờ trượt.
    vi.advanceTimersByTime(16 * 60 * 1000);
    expect(getSession(value)?.userCode).toBe('NV3400');

    // Để yên 31 phút kể từ lần hoạt động cuối: hết hạn thật,
    // refresh không hồi sinh phiên đã chết.
    vi.advanceTimersByTime(31 * 60 * 1000);
    expect(refreshSessionCookieHeader(value)).toBeNull();
    expect(getSession(value)).toBeNull();
  });

  it('trường thừa do client chèn không vào phiên: danh tính chỉ lấy từ checkPwd', async () => {
    checkPwdMock.mockResolvedValue(USER as never);

    const res = await POST(
      loginRequest({
        username: 'NV3400',
        password: PASSWORD,
        roleIdList: ['vai-tro-gia'],
        isAdministrator: true,
        topOrganizeId: 'org-gia',
        userId: 'u-gia',
      }),
    );

    expect(res.status).toBe(200);
    const value = cookieValue(res.headers.get('set-cookie'));
    const operator = getSession(value);
    expect(operator?.userId).toBe('u3400');
    expect(operator?.topOrganizeId).toBe('org-3400');
    expect(operator?.roleIdList ?? []).not.toContain('vai-tro-gia');
    expect(operator?.isAdministrator).not.toBe(true);
    const text = await res.text();
    expect(text).not.toContain('vai-tro-gia');
    expect(text).not.toContain('org-gia');
    destroySession(value);
  });

  it('production: cookie ký + Secure, id trần và chữ ký bị sửa đều bị từ chối', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    // Secret giả chỉ cho kiểm thử, đủ dài để bật ký cookie.
    vi.stubEnv('BFF_SESSION_SECRET', 'secret-kiem-thu-dot3400-du-dai-123456');
    checkPwdMock.mockResolvedValue(USER as never);

    const res = await POST(loginRequest({ username: 'NV3400', password: PASSWORD }));
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('set-cookie');
    const value = cookieValue(setCookie);
    expect(setCookie).toContain('Secure');
    expect(setCookie).toContain('HttpOnly');
    // Dạng ký id.sig; thân phản hồi không chứa giá trị cookie
    // hay secret ký.
    expect(value).toContain('.');
    const text = await res.text();
    expect(text).not.toContain(value);
    expect(text).not.toContain('secret-kiem-thu-dot3400');

    expect(getSession(value)?.userCode).toBe('NV3400');
    const bareId = value.slice(0, value.lastIndexOf('.'));
    expect(getSession(bareId)).toBeNull();
    expect(getSession(`${value}x`)).toBeNull();
    expect(refreshSessionCookieHeader(`${value}x`)).toBeNull();
    destroySession(value);
  });
});

describe('dot3400 LC-002 sai mật khẩu — 401 chung chung, không lộ, không cookie', () => {
  it('checkPwd trả null: sai mật khẩu và tài khoản không tồn tại cho cùng một phản hồi', async () => {
    checkPwdMock.mockResolvedValue(null as never);

    const wrongPassword = await POST(
      loginRequest({ username: 'NV3400', password: 'SaiMatKhau!3400' }),
    );
    const unknownUser = await POST(
      loginRequest({ username: 'KHONG-TON-TAI-3400', password: 'SaiMatKhau!3400' }),
    );

    for (const res of [wrongPassword, unknownUser]) {
      expect(res.status).toBe(401);
      expect(res.headers.get('set-cookie')).toBeNull();
      const text = await res.text();
      expect(JSON.parse(text)).toEqual(GENERIC_401);
      expect(text).not.toContain('SaiMatKhau!3400');
      expect(text).not.toContain('NV3400');
      expect(text).not.toContain('KHONG-TON-TAI-3400');
    }
    expect(checkPwdMock).toHaveBeenCalledTimes(2);
  });

  it('checkPwd trả bản ghi thiếu id/rỗng id: vẫn 401 chung chung, không mint phiên', async () => {
    for (const badUser of [{}, { id: '' }, { id: null, account: 'NV3400' }]) {
      vi.clearAllMocks();
      checkPwdMock.mockResolvedValue(badUser as never);
      const res = await POST(loginRequest({ username: 'NV3400', password: PASSWORD }));
      expect(res.status).toBe(401);
      expect(res.headers.get('set-cookie')).toBeNull();
      expect(await res.json()).toEqual(GENERIC_401);
    }
  });

  it('checkPwd ném lỗi nghiệp vụ sai thông tin đăng nhập: 401 cùng thông điệp chung', async () => {
    checkPwdMock.mockRejectedValue(new Error('Tên đăng nhập hoặc mật khẩu không đúng'));

    const res = await POST(loginRequest({ username: 'NV3400', password: 'SaiMatKhau!3400' }));

    expect(res.status).toBe(401);
    expect(res.headers.get('set-cookie')).toBeNull();
    const text = await res.text();
    expect(JSON.parse(text)).toEqual(GENERIC_401);
    expect(text).not.toContain('SaiMatKhau!3400');
  });

  it('lỗi mạng/định dạng phía máy chủ xác thực: 502 thân thiện, không lộ chi tiết kỹ thuật', async () => {
    checkPwdMock.mockRejectedValue(
      new TypeError(`fetch failed http://127.0.0.1:7001 password=${PASSWORD}`),
    );
    const network = await POST(loginRequest({ username: 'NV3400', password: PASSWORD }));
    expect(network.status).toBe(502);
    expect(network.headers.get('set-cookie')).toBeNull();
    const networkText = await network.text();
    expect(JSON.parse(networkText)).toEqual({
      ok: false,
      error: 'Không kết nối được máy chủ, vui lòng kiểm tra mạng và thử lại',
    });
    expect(networkText).not.toContain(PASSWORD);
    expect(networkText).not.toContain('7001');
    expect(networkText).not.toContain('fetch failed');

    vi.clearAllMocks();
    checkPwdMock.mockRejectedValue(new SyntaxError('Unexpected token < in JSON'));
    const parse = await POST(loginRequest({ username: 'NV3400', password: PASSWORD }));
    expect(parse.status).toBe(502);
    expect(parse.headers.get('set-cookie')).toBeNull();
    expect(await parse.json()).toEqual({ ok: false, error: 'Đăng nhập thất bại' });
  });
});

describe('dot3400 LC-002 validate — 400 và không gọi checkPwd', () => {
  const invalidBodies: Array<[string, unknown]> = [
    ['thân rỗng', {}],
    ['thiếu mật khẩu', { username: 'NV3400' }],
    ['thiếu tên đăng nhập', { password: PASSWORD }],
    ['tên đăng nhập rỗng', { username: '', password: PASSWORD }],
    ['mật khẩu rỗng', { username: 'NV3400', password: '' }],
    ['tên đăng nhập sai kiểu số', { username: 3400, password: PASSWORD }],
    ['mật khẩu sai kiểu null', { username: 'NV3400', password: null }],
    ['tên đăng nhập dạng mảng', { username: ['NV3400'], password: PASSWORD }],
    ['thân là null', null],
    ['thân là mảng', [{ username: 'NV3400', password: PASSWORD }]],
    ['thân là chuỗi', 'NV3400'],
    ['JSON hỏng', '{"username":"NV3400",'],
    ['thân trống', ''],
  ];

  it.each(invalidBodies)('%s -> 400, không cookie, 0 lần gọi checkPwd', async (_name, body) => {
    const res = await POST(loginRequest(body));
    expect(res.status).toBe(400);
    expect(res.headers.get('set-cookie')).toBeNull();
    const text = await res.text();
    expect(JSON.parse(text)).toEqual(GENERIC_400);
    expect(text).not.toContain(PASSWORD);
    expect(checkPwdMock).not.toHaveBeenCalled();
  });
});

describe('dot3400 LC-002 nối dây và tài liệu quy trình trực tiếp', () => {
  it('route xác thực duy nhất qua checkPwd rồi mint phiên bằng sessionCookieHeader', () => {
    const route = app('src/app/api/auth/login/route.ts');
    expect(route).toContain("from '@/lib/baseapi'");
    expect(route).toContain('checkPwd(parsed.data.username, parsed.data.password)');
    // Vòng 28 S2: mint phiên kèm cờ must-change đã hợp nhất.
    expect(route).toContain('withMustChangePassword(identity, mustChangePassword)');
    expect(route).toContain('sessionCookieHeader(session.id, session.expiresAt)');
    // Route không tự băm mật khẩu và không nhận hash từ client:
    // việc băm MD5 nằm trong checkPwd ở phía BFF (lib/baseapi).
    expect(route).not.toContain('createHash');
    const baseapi = app('src/lib/baseapi.ts');
    expect(baseapi).toContain("createHash('md5')");
    expect(baseapi).toContain("'/api/login/CheckPwd'");
  });

  it('biểu mẫu đăng nhập gửi đúng một đường BFF /api/auth/login', () => {
    const form = app('src/components/LoginForm.tsx');
    expect(form).toContain("fetch('/api/auth/login'");
    expect(form).toContain("method: 'POST'");
  });

  it('tài liệu vòng 10 khóa login duy nhất, một lần duy nhất, sai là dừng, chưa PASS live', () => {
    const doc = app('docs/round10-bff-login.md');
    expect(doc).toContain('LC-002');
    expect(doc).toContain('POST /api/auth/login');
    expect(doc).toContain('đăng nhập duy nhất');
    expect(doc).toContain('tối đa một lần');
    expect(doc).toContain('sai một lần là dừng');
    expect(doc).toContain('Không gửi bản băm MD5');
    expect(doc).toContain('chưa PASS live');
    // Đủ sáu bước quy trình bắt buộc.
    for (const step of [
      'Planning',
      'Review',
      'Development',
      'Testing',
      'Publishing',
    ]) {
      expect(doc).toContain(step);
    }
    expect(doc.match(/Review/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  });
});
