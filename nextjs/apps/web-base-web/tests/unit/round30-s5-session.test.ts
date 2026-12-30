import { NextRequest, NextResponse } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { resolveSafeNextPath } from '@/lib/safe-next';
import {
  SESSION_COOKIE,
  createSession,
  destroySession,
  getSession,
  sessionCookieValue,
  withSessionRefresh,
} from '@/lib/session';
import { validateSsoToken } from '@/lib/sso-adopt';

/**
 * Vòng 30 slice S5 web-base-web, nền V2.2 1983409d3 — rà soát
 * session/auth fail-open còn lại ngoài CSRF (S1) và
 * MustChangePassword (đã làm vòng 28): identity/JWT cache/
 * envelope/safe-next/cookie/no-store/absolute expiry.
 *
 * Quy trình 6 bước: (1) Planning — rà session.ts, sso-adopt,
 * safe-next, identity-sig, user-token/manage-api/base-api token
 * cache, envelope-strip/parseBaseEnvelope, auth route đối chiếu
 * vòng 18-20/24/27; (2) Review — senior tự duyệt phạm vi chỉ
 * sửa defect có test đỏ dưới đây, không đổi kiến trúc SSO,
 * không nới quyền; (3) Development — test đỏ trước, sửa tối
 * thiểu fail-closed; (4) Testing — targeted + hồi quy
 * session/sso/safe-next + tsc, không đăng nhập thật, không gọi
 * upstream thật; (5) Review — đọc lại diff, tiếng Việt có dấu;
 * (6) Publishing — chỉ commit branch slice, không merge/push
 * (parent tích hợp).
 *
 * Lỗ hổng tìm thấy ở bước rà soát:
 * - validateSsoToken nhận mọi chuỗi làm hậu tố khóa Redis
 *   `OHIS:<token>` trong khi token SSO thật luôn là GUID
 *   (OperatorProvider.AddCurrent: Guid.NewGuid().ToString()).
 *   Cookie SSO tự chế trỏ tới khóa OHIS khác chứa JSON giống
 *   operator vẫn được nhận phiên, và expire() gia hạn TTL của
 *   khóa đó — BFF không được tra/gia hạn khóa ngoài họ phiên.
 * - Đăng nhập thành công không hủy phiên BFF cũ trình kèm:
 *   đổi tài khoản trên cùng trình duyệt thì id phiên cũ vẫn
 *   sống trong store tới hết hạn trượt/trần 12 giờ, ai giữ id
 *   cũ (log/cache/máy dùng chung) vẫn dùng được danh tính cũ
 *   song song phiên mới.
 * - withSessionRefresh chỉ gắn Cache-Control no-store khi tới
 *   hạn throttle phát lại cookie; response dữ liệu đã xác thực
 *   qua guard (/api/base, visit-num...) ở các phút còn lại
 *   không có no-store, trái nguyên tắc response sau guard
 *   phiên không để cache giữ/phát lại.
 * - resolveSafeNextPath không trần độ dài: đích `next` hàng
 *   chục nghìn ký tự đi nguyên văn vào Location/router sau
 *   đăng nhập/nhận phiên (header phình, một số proxy cắt cụt
 *   thành đích khác) thay vì về `/` fail-closed.
 */
const { mockCheckPwd } = vi.hoisted(() => ({ mockCheckPwd: vi.fn() }));

vi.mock('@/lib/baseapi', () => ({
  checkPwd: mockCheckPwd,
  resolveMustChangePasswordFlag: vi.fn(async () => undefined),
}));

const SSO_GUID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

function redisOperatorJson(): string {
  return JSON.stringify({
    UserId: 'b245a633-1976-4dae-9153-58afed9d2b70',
    UserCode: '000000',
    UserName: 'Quản trị',
    TopOrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
  });
}

beforeEach(() => {
  mockCheckPwd.mockReset();
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('vòng 30 S5 — token SSO phải đúng dạng GUID mới tra Redis', () => {
  it('hậu tố khóa lạ chứa JSON operator vẫn bị từ chối, không tra/gia hạn Redis', async () => {
    const get = vi.fn().mockResolvedValue(redisOperatorJson());
    const expire = vi.fn().mockResolvedValue(1);
    for (const token of [
      'tok-1',
      'list:Token_WithUser_His.SSO_x_000000',
      ` ${SSO_GUID} `,
      `${SSO_GUID}:extra`,
      SSO_GUID.replace(/-/g, ''),
    ]) {
      expect(await validateSsoToken(token, { get, expire })).toBeNull();
    }
    expect(get).not.toHaveBeenCalled();
    expect(expire).not.toHaveBeenCalled();
  });

  it('GUID thật vẫn nhận phiên và gia hạn đúng khóa OHIS:<guid>', async () => {
    const get = vi.fn().mockResolvedValue(redisOperatorJson());
    const expire = vi.fn().mockResolvedValue(1);
    const op = await validateSsoToken(SSO_GUID, { get, expire });
    expect(op?.userCode).toBe('000000');
    expect(get).toHaveBeenCalledWith(`OHIS:${SSO_GUID}`);
    expect(expire).toHaveBeenCalledWith(`OHIS:${SSO_GUID}`, 1800);
  });
});

describe('vòng 30 S5 — đăng nhập thành công hủy phiên BFF cũ trình kèm', () => {
  it('id phiên cũ không dùng lại được sau khi đăng nhập tài khoản mới', async () => {
    const old = createSession({
      userId: 'user-cu',
      userCode: 'NV-CU',
      userName: 'Người cũ',
    });
    mockCheckPwd.mockResolvedValue({
      id: 'user-moi',
      account: 'NV-MOI',
      topOrganizeId: 'org-1',
      mustChangePassword: false,
    });
    const req = new NextRequest('http://127.0.0.1:3538/api/auth/login', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: `${SESSION_COOKIE}=${sessionCookieValue(old.id)}`,
      },
      body: JSON.stringify({ username: 'NV-MOI', password: 'mat-khau' }),
    });
    const res = await loginPost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toContain(SESSION_COOKIE);
    expect(getSession(sessionCookieValue(old.id))).toBeNull();
  });

  it('đăng nhập thất bại không hủy phiên đang sống', async () => {
    const old = createSession({
      userId: 'user-cu-2',
      userCode: 'NV-CU-2',
      userName: 'Người cũ hai',
    });
    mockCheckPwd.mockResolvedValue(null);
    const req = new NextRequest('http://127.0.0.1:3538/api/auth/login', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: `${SESSION_COOKIE}=${sessionCookieValue(old.id)}`,
      },
      body: JSON.stringify({ username: 'NV-CU-2', password: 'sai' }),
    });
    const res = await loginPost(req);
    expect(res.status).toBe(401);
    expect(getSession(sessionCookieValue(old.id))?.userCode).toBe('NV-CU-2');
    destroySession(old.id);
  });
});

describe('vòng 30 S5 — response sau guard phiên luôn no-store', () => {
  it('chưa tới hạn throttle phát lại cookie vẫn gắn no-store, không Set-Cookie thừa', () => {
    const { id } = createSession({
      userId: 'user-nostore',
      userCode: 'NV-NOSTORE',
      userName: 'Người kiểm no-store',
    });
    const req = {
      cookies: {
        get: (name: string) =>
          name === SESSION_COOKIE ? { value: sessionCookieValue(id) } : undefined,
      },
    };
    const res = withSessionRefresh(req, NextResponse.json({ ok: true }));
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('set-cookie')).toBeNull();
    destroySession(id);
  });
});

describe('vòng 30 S5 — đích next có trần độ dài', () => {
  it('đích nội bộ hợp lệ trong trần giữ nguyên, vượt trần về trang chủ', () => {
    const within = `/co-so?k=${'a'.repeat(2000)}`;
    expect(resolveSafeNextPath(within)).toBe(within);
    expect(resolveSafeNextPath(`/co-so?k=${'a'.repeat(5000)}`)).toBe('/');
  });
});
