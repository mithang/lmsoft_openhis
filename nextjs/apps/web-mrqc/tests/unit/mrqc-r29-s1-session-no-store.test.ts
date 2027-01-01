import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSession,
  destroySession,
  withSessionRefresh,
  SESSION_COOKIE,
} from '@/lib/session';

/**
 * Vòng 29 S1 (session): response đã xác thực qua withSessionRefresh
 * trước đây chỉ được gắn Set-Cookie gia hạn khi qua throttle một
 * phút, còn lại không có Cache-Control nào (toàn bộ src web-mrqc
 * không đặt Cache-Control) — cache trình duyệt/trung gian được
 * phép giữ dữ liệu đã xác thực (danh tính người vận hành, dữ liệu
 * nghiệp vụ sau guard) và phát lại sau đăng xuất/đổi tài khoản
 * trên máy trạm dùng chung của bệnh viện. Nay helper bọc sau guard
 * luôn đặt Cache-Control: no-store khi cookie trình kèm đúng dạng
 * phiên của cổng này, kể cả phút throttle không phát Set-Cookie
 * và cả khi record vừa chết giữa handler (đăng xuất ở tab khác);
 * cookie thiếu/rác thì response giữ nguyên, không mint/hồi sinh.
 */
const OPERATOR = { userId: 'u-r29s1', userCode: '000000', topOrganizeId: 'org' };
const MINUTE = 60_000;
// Mỗi test một mốc nền cách nhau một ngày để trạng thái module
// (store, mốc prune) của test trước không ảnh hưởng test sau.
const base = (day: number) => Date.UTC(2027, 2, 1 + day, 0, 0, 0);

function reqWith(value: string | undefined) {
  return {
    cookies: {
      get: (name: string) =>
        name === SESSION_COOKIE && value !== undefined
          ? { value }
          : undefined,
    },
  };
}

describe('mrqc-r29-s1 response đã xác thực không bị cache giữ lại', () => {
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

  it('phút throttle không phát Set-Cookie vẫn no-store', () => {
    const t0 = setup(1);
    const s = createSession(OPERATOR);
    vi.setSystemTime(t0 + 30_000);
    const res = new Response(JSON.stringify({ userCode: '000000' }));
    expect(withSessionRefresh(reqWith(s.id), res)).toBe(res);
    expect(res.headers.get('Set-Cookie')).toBeNull();
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });

  it('qua throttle: vừa gia hạn cookie vừa no-store, không ghi đè Set-Cookie sẵn có', () => {
    const t0 = setup(2);
    const s = createSession(OPERATOR);
    vi.setSystemTime(t0 + 29 * MINUTE);
    const res = new Response(null, {
      headers: { 'Set-Cookie': 'khac=1; Path=/' },
    });
    withSessionRefresh(reqWith(s.id), res);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    const setCookie = res.headers.get('Set-Cookie') ?? '';
    expect(setCookie).toContain('khac=1');
    expect(setCookie).toContain(`${SESSION_COOKIE}=${s.id}`);
  });

  it('record chết giữa handler (đăng xuất tab khác): vẫn no-store, không hồi sinh cookie', () => {
    const t0 = setup(3);
    const s = createSession(OPERATOR);
    destroySession(s.id);
    vi.setSystemTime(t0 + 29 * MINUTE);
    const res = new Response(JSON.stringify({ userCode: '000000' }));
    withSessionRefresh(reqWith(s.id), res);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    expect(res.headers.get('Set-Cookie')).toBeNull();
  });

  it('cookie thiếu/rác: response giữ nguyên, không no-store ép, không Set-Cookie', () => {
    setup(4);
    for (const value of [undefined, '', 'rac; Domain=evil', 'co khoang trang']) {
      const res = new Response(null, {
        headers: { 'Cache-Control': 'private' },
      });
      withSessionRefresh(reqWith(value), res);
      expect(res.headers.get('Cache-Control')).toBe('private');
      expect(res.headers.get('Set-Cookie')).toBeNull();
    }
  });

  it('Cache-Control cho phép cache sẵn có bị thay bằng no-store trên response đã xác thực', () => {
    const t0 = setup(5);
    const s = createSession(OPERATOR);
    vi.setSystemTime(t0 + 30_000);
    const res = new Response(null, {
      headers: { 'Cache-Control': 'public, max-age=3600' },
    });
    withSessionRefresh(reqWith(s.id), res);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
  });
});
