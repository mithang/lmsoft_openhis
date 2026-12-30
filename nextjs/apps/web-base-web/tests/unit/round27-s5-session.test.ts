import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { sanitizeBasePayload } from '@/lib/base-actions';
import { parseBaseEnvelope } from '@/lib/base-api';
import {
  createSession,
  destroySession,
  getSession,
  refreshSessionCookieHeader,
  SESSION_COOKIE,
} from '@/lib/session';

/**
 * Vòng 27 slice S5 web-base-web, nền V2.2 88bd8c97c — rà soát
 * session/security BFF còn lại, không đổi kiến trúc SSO, không
 * nới quyền.
 *
 * Quy trình 6 bước: (1) Planning — rà identitySig, safe-next,
 * khóa đệm JWT, envelope schema, prototype pollution, phiên
 * trượt đối chiếu vòng 18-20/24; (2) Review — senior tự duyệt
 * phạm vi chỉ sửa defect có test đỏ dưới đây; (3) Development —
 * test đỏ trước, sửa tối thiểu fail-closed; (4) Testing —
 * targeted + hồi quy session/envelope + tsc, không đăng nhập
 * thật, không gọi upstream thật; (5) Review — đọc lại diff,
 * tiếng Việt có dấu; (6) Publishing — chỉ commit branch slice,
 * không merge/push (parent tích hợp).
 *
 * Lỗ hổng tìm thấy ở bước rà soát:
 * - createSession nhận operator danh tính trắng (userId/userCode
 *   rỗng hoặc toàn khoảng trắng) và login chỉ kiểm `user.id`
 *   truthy: CheckPwd trả id khoảng trắng hoặc account rỗng vẫn
 *   mint phiên vào được shell, trong khi validateSsoToken đã
 *   chặn danh tính trắng từ vòng 20.
 * - Phiên trượt 30 phút không trần tuyệt đối: cứ hoạt động đều
 *   là phiên sống vô hạn không xác thực lại (web-base-hosp đã
 *   có trần 12 giờ); store cũng không dọn phiên hết hạn khi
 *   mint nên danh tính hết hạn nằm lại bộ nhớ vô hạn.
 * - sanitizeBasePayload đệ quy không trần sâu (mọi strip khác
 *   đều kẹp 64 cấp): payload lồng hàng nghìn cấp hoặc vòng
 *   tham chiếu tràn ngăn xếp RangeError trước khi tới lớp strip.
 * - parseBaseEnvelope chỉ chặn trùng khóa bọc httpStatus/busData
 *   đúng hai cách viết: envelope {code:10000, Code:40004} hoặc
 *   {data, Data} trùng khác hoa-thường vẫn nhận thành công,
 *   khóa HTTPStatus=401 cạnh busData thành công bị bỏ qua.
 * - Response login/sso-adopt/logout mang Set-Cookie phiên nhưng
 *   thiếu Cache-Control no-store, trái nguyên tắc đã ghi ở
 *   withSessionRefresh cho response mang cookie phiên.
 */
const { mockCheckPwd } = vi.hoisted(() => ({ mockCheckPwd: vi.fn() }));

vi.mock('@/lib/baseapi', () => ({
  checkPwd: mockCheckPwd,
}));

const HOUR_MS = 60 * 60 * 1000;
let nowSpy: ReturnType<typeof vi.spyOn> | null = null;

function setNow(ms: number): void {
  nowSpy ??= vi.spyOn(Date, 'now');
  nowSpy.mockReturnValue(ms);
}

beforeEach(() => {
  mockCheckPwd.mockReset();
  vi.stubEnv('NODE_ENV', 'test');
  vi.stubEnv('BFF_SESSION_SECRET', '');
});

afterEach(() => {
  nowSpy?.mockRestore();
  nowSpy = null;
  vi.unstubAllEnvs();
});

describe('vòng 27 S5 — danh tính trắng không mint được phiên', () => {
  it('createSession từ chối operator thiếu cả userId lẫn userCode thật', () => {
    expect(() => createSession({ userId: ' ', userCode: '' })).toThrow(
      'thiếu mã người dùng',
    );
    expect(() => createSession({ userId: null, userCode: null })).toThrow(
      'thiếu mã người dùng',
    );
    expect(() => createSession({})).toThrow('thiếu mã người dùng');
  });

  it('createSession vẫn nhận một trong hai mã thật như hợp đồng SSO gốc', () => {
    const onlyId = createSession({ userId: 'u-1', userCode: ' ' });
    expect(getSession(onlyId.id)?.userId).toBe('u-1');
    destroySession(onlyId.id);
    const onlyCode = createSession({ userId: null, userCode: '000000' });
    expect(getSession(onlyCode.id)?.userCode).toBe('000000');
    destroySession(onlyCode.id);
  });

  it('login: CheckPwd trả account rỗng/khoảng trắng -> 401, không Set-Cookie', async () => {
    const { POST } = await import('@/app/api/auth/login/route');
    for (const user of [
      { id: 'u-1', account: '', topOrganizeId: 'org-1' },
      { id: 'u-1', account: '   ', topOrganizeId: 'org-1' },
      { id: '   ', account: '000000', topOrganizeId: 'org-1' },
    ]) {
      mockCheckPwd.mockResolvedValueOnce(user);
      const res = await POST(
        new NextRequest('http://127.0.0.1/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: '000000', password: 'x' }),
        }),
      );
      expect(res.status).toBe(401);
      expect(res.headers.get('set-cookie')).toBeNull();
      expect(res.headers.get('cache-control')).toBe('no-store');
    }
  });

  it('login hợp lệ: cắt khoảng trắng bao danh tính, cookie kèm no-store', async () => {
    const { POST } = await import('@/app/api/auth/login/route');
    mockCheckPwd.mockResolvedValueOnce({
      id: ' u-1 ',
      account: ' 000000 ',
      topOrganizeId: ' org-1 ',
    });
    const res = await POST(
      new NextRequest('http://127.0.0.1/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: '000000', password: 'x' }),
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const cookie = res.headers.get('set-cookie') ?? '';
    expect(cookie).toContain(`${SESSION_COOKIE}=`);
    const sessionId = cookie.split(';')[0].split('=')[1];
    const operator = getSession(sessionId);
    expect(operator?.userId).toBe('u-1');
    expect(operator?.userCode).toBe('000000');
    expect(operator?.topOrganizeId).toBe('org-1');
    destroySession(sessionId);
  });
});

describe('vòng 27 S5 — phiên trượt có trần tuyệt đối 12 giờ', () => {
  it('hoạt động đều vẫn không trượt qua trần 12 giờ từ lúc mint', () => {
    const t0 = 1_800_000_000_000;
    setNow(t0);
    const session = createSession({ userId: 'u-1', userCode: '000000' });
    // Hoạt động đều mỗi 20 phút giữ phiên trượt tới gần trần.
    for (let t = t0 + 20 * 60 * 1000; t < t0 + 11 * HOUR_MS + 45 * 60 * 1000; t += 20 * 60 * 1000) {
      setNow(t);
      expect(getSession(session.id)?.userCode).toBe('000000');
    }
    // Phút cuối trước trần: trượt bị kẹp tại t0+12h, không phải +30m.
    setNow(t0 + 11 * HOUR_MS + 45 * 60 * 1000);
    expect(getSession(session.id)?.userCode).toBe('000000');
    setNow(t0 + 12 * HOUR_MS + 1);
    expect(getSession(session.id)).toBeNull();
  });

  it('cookie refresh gần trần chỉ còn Max-Age tới trần, không đủ 30 phút', () => {
    const t0 = 1_800_100_000_000;
    setNow(t0);
    const session = createSession({ userId: 'u-1', userCode: '000000' });
    for (let t = t0 + 20 * 60 * 1000; t < t0 + 11 * HOUR_MS + 45 * 60 * 1000; t += 20 * 60 * 1000) {
      setNow(t);
      expect(getSession(session.id)?.userCode).toBe('000000');
    }
    setNow(t0 + 11 * HOUR_MS + 45 * 60 * 1000);
    const header = refreshSessionCookieHeader(session.id);
    expect(header).toContain('Max-Age=900');
    destroySession(session.id);
  });

  it('trượt thường trong trần giữ nguyên 30 phút và store dọn hết hạn khi mint', () => {
    const t0 = 1_800_200_000_000;
    setNow(t0);
    const session = createSession({ userId: 'u-1', userCode: '000000' });
    setNow(t0 + 20 * 60 * 1000);
    expect(getSession(session.id)?.userCode).toBe('000000');
    setNow(t0 + 49 * 60 * 1000);
    expect(getSession(session.id)?.userCode).toBe('000000');
    destroySession(session.id);
    const src = readFileSync(
      join(process.cwd(), 'src/lib/session.ts'),
      'utf8',
    );
    expect(src).toContain('pruneExpiredSessions(now)');
    expect(src).toContain('SESSION_ABSOLUTE_CAP_MS');
  });
});

describe('vòng 27 S5 — sanitize kẹp độ sâu, không tràn ngăn xếp', () => {
  it('payload lồng 5000 cấp ném lỗi tường minh, không RangeError', () => {
    let deep: Record<string, unknown> = { keyword: 'x' };
    for (let i = 0; i < 5000; i += 1) deep = { nested: deep };
    let caught: unknown = null;
    try {
      sanitizeBasePayload(deep);
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(Error);
    expect(caught).not.toBeInstanceOf(RangeError);
    expect((caught as Error).message).toContain('lồng quá sâu');
  });

  it('cấu trúc vòng tham chiếu cũng dừng ở trần sâu', () => {
    const cyclic: Record<string, unknown> = { keyword: 'x' };
    cyclic['self'] = cyclic;
    expect(() => sanitizeBasePayload(cyclic)).toThrow('lồng quá sâu');
  });

  it('payload hợp lệ trong trần giữ nguyên, trường cấm/__proto__ vẫn bị cắt', () => {
    const payload = JSON.parse(
      '{"entity":{"Name":"Khoa thật","OrganizeId":"org-la",' +
        '"__proto__":{"isAdministrator":true}},"rows":[{"code":"A1"}]}',
    ) as Record<string, unknown>;
    const out = sanitizeBasePayload(payload);
    expect(out).toEqual({
      entity: { Name: 'Khoa thật' },
      rows: [{ code: 'A1' }],
    });
    expect(
      ({} as Record<string, unknown>)['isAdministrator'],
    ).toBeUndefined();
  });
});

describe('vòng 27 S5 — envelope trùng khóa khác hoa-thường fail-closed', () => {
  const schema = z.object({ ok: z.boolean() }).passthrough();

  it('code/Code, data/Data, sub_code trùng biến thể đều bị từ chối', () => {
    for (const env of [
      { code: 10000, Code: 40004, data: { ok: true } },
      { code: 10000, data: { ok: true }, Data: { ok: false } },
      { code: 10000, sub_code: null, Sub_Code: 'TOKEN_IS_EXPIRED', data: { ok: true } },
      { code: 40004, msg: 'lỗi thật', Msg: 'lỗi giả', data: null },
    ]) {
      expect(() => parseBaseEnvelope(env, schema)).toThrow(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
  });

  it('khóa bọc viết lạ hoặc mã ngoài cạnh busData không bị bỏ qua', () => {
    for (const env of [
      {
        HTTPStatus: 401,
        busData: { code: 10000, data: { ok: true } },
      },
      {
        httpStatus: 200,
        Busdata: { code: 10000, data: { ok: true } },
      },
      {
        httpStatus: 200,
        code: 40004,
        busData: { code: 10000, data: { ok: true } },
      },
    ]) {
      expect(() => parseBaseEnvelope(env, schema)).toThrow(
        'Dữ liệu trả về không đúng định dạng',
      );
    }
  });

  it('envelope hợp lệ và dạng bọc gateway hợp lệ giữ nguyên', () => {
    expect(
      parseBaseEnvelope(
        { code: 10000, sub_code: null, sub_msg: null, data: { ok: true } },
        schema,
      ),
    ).toEqual({ ok: true });
    expect(
      parseBaseEnvelope(
        {
          httpStatus: 200,
          message: 'OK',
          busData: { code: 10000, msg: null, data: { ok: true } },
        },
        schema,
      ),
    ).toEqual({ ok: true });
    expect(() =>
      parseBaseEnvelope(
        { code: 40004, sub_code: 'FAIL_X', sub_msg: 'Lỗi nghiệp vụ thật', data: null },
        schema,
      ),
    ).toThrow('Lỗi nghiệp vụ thật');
  });
});

describe('vòng 27 S5 — response auth mang cookie kèm no-store', () => {
  it('logout trả clear-cookie kèm no-store', async () => {
    const { POST } = await import('@/app/api/auth/logout/route');
    const res = await POST(
      new NextRequest('http://127.0.0.1/api/auth/logout', {
        method: 'POST',
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toContain('Max-Age=0');
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('sso-adopt redirect về login kèm no-store, đích an toàn giữ nguyên', async () => {
    const { GET } = await import('@/app/api/auth/sso-adopt/route');
    const res = await GET(
      new NextRequest(
        'http://127.0.0.1/api/auth/sso-adopt?next=%2Fco-so',
      ),
    );
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe(
      `/login?next=${encodeURIComponent('/co-so')}`,
    );
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});
