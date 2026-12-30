import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkSameOrigin } from '@/lib/csrf';
import {
  identitySigFields,
  stripClientIdentitySignature,
} from '@/lib/identity-sig';
import { resolveSafeNextPath } from '@/lib/safe-next';
import {
  SESSION_STORE_MAX,
  createSession,
  destroySession,
  getSession,
  sessionCookieValue,
} from '@/lib/session';

/**
 * Vòng 42 S5 web-base-web, nền V2.2 d17216eb8 — review
 * session/CSRF/identitySig: idle trượt 30 phút + trần tuyệt đối
 * 12 giờ, logout hủy phiên, CSRF same-site (Origin/Sec-Fetch),
 * đích next sau đăng nhập/nhận phiên, ký identitySig.
 *
 * Defect thật tìm thấy ở session store (lib/session.ts):
 * - Store in-memory không có trần: mỗi lần mint (đăng nhập trực
 *   tiếp hoặc nhận phiên SSO khi không trình cookie BFF) thêm
 *   một record, record chỉ mất khi hết hạn trượt/trần 12 giờ
 *   hoặc bị hủy tường minh. Một tài khoản hợp lệ gọi mint lặp
 *   lại (vd GET sso-adopt không kèm cookie BFF) làm store phình
 *   vô hạn tới khi tiến trình hết bộ nhớ — mọi phiên của cổng
 *   chết theo, thay vì chỉ phiên cũ nhất bị buộc đăng nhập lại.
 * - pruneExpiredSessions quét toàn store ở MỌI lần mint, nên
 *   chi phí mint tăng tuyến tính theo số phiên đang giữ
 *   (mint thứ n quét n record): mint lặp lại là khuếch đại CPU
 *   bậc hai ngay cả trước khi chạm giới hạn bộ nhớ. Mẫu
 *   web-base-hosp chỉ prune khi store chạm ngưỡng.
 *
 * Hợp đồng sửa (chỉ lib/session.ts, không đổi kiến trúc SSO):
 * - Trần SESSION_STORE_MAX record; chạm trần thì dọn phiên hết
 *   hạn trước, còn đầy mới loại record mint cũ nhất (thứ tự
 *   chèn của Map) — phiên mới luôn mint được, phiên bị loại
 *   đăng nhập/nhận phiên lại như hết hạn.
 * - Prune toàn store tối đa một lần mỗi 60 giây (hoặc khi chạm
 *   trần để quyết định loại bỏ trên số liệu thật); phiên hết
 *   hạn vẫn bị từ chối ngay khi trình kèm qua getSession như
 *   cũ, prune chỉ là dọn bộ nhớ nên trễ tối đa 60 giây vô hại.
 */

const TEST_SECRET = 'round42-s5-test-secret-du-32-ky-tu-xx';

function operator(code: string) {
  return { userId: `id-${code}`, userCode: code, userName: code } as never;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe('vòng 42 S5 — trần store phiên và prune có throttle', () => {
  it('mint vượt trần: store bị chặn ở SESSION_STORE_MAX, phiên cũ nhất bị loại, phiên mới sống', () => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    const ids: string[] = [];
    try {
      for (let i = 0; i < 10_000 + 25; i += 1) {
        ids.push(createSession(operator(`r42-${i}`)).id);
      }
      expect(SESSION_STORE_MAX).toBe(10_000);
      const live = ids.filter((id) => getSession(id) !== null);
      expect(live.length).toBeLessThanOrEqual(10_000);
      // 25 record mint đầu tiên bị loại khi chạm trần; record
      // ngay sau vùng bị loại và record mới nhất còn sống.
      expect(getSession(ids[0])).toBeNull();
      expect(getSession(ids[24])).toBeNull();
      expect(getSession(ids[25])).not.toBeNull();
      expect(getSession(ids[ids.length - 1])).not.toBeNull();
    } finally {
      for (const id of ids) destroySession(id);
    }
  });
});

describe('vòng 42 S5 — idle trượt và trần tuyệt đối (khóa hợp đồng)', () => {
  it('hoạt động đều dưới 30 phút giữ phiên, im lặng quá 30 phút hết hạn', () => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.useFakeTimers();
    const t0 = Date.now();
    vi.setSystemTime(t0);
    const { id } = createSession(operator('r42-idle'));
    vi.setSystemTime(t0 + 29 * 60_000);
    expect(getSession(id)).not.toBeNull();
    vi.setSystemTime(t0 + 58 * 60_000);
    expect(getSession(id)).not.toBeNull();
    vi.setSystemTime(t0 + 58 * 60_000 + 31 * 60_000);
    expect(getSession(id)).toBeNull();
  });

  it('hoạt động liên tục vẫn bị kẹp trần tuyệt đối 12 giờ từ lúc mint', () => {
    vi.stubEnv('BFF_SESSION_SECRET', '');
    vi.useFakeTimers();
    const t0 = Date.now();
    vi.setSystemTime(t0);
    const { id } = createSession(operator('r42-cap'));
    for (let step = 1; step <= 35; step += 1) {
      vi.setSystemTime(t0 + step * 20 * 60_000);
      expect(getSession(id), `bước ${step}`).not.toBeNull();
    }
    // 36 * 20 phút = 12 giờ: qua trần, trượt không cứu được.
    vi.setSystemTime(t0 + 36 * 20 * 60_000 + 1_000);
    expect(getSession(id)).toBeNull();
  });
});

describe('vòng 42 S5 — logout hủy phiên (khóa hợp đồng)', () => {
  it('destroy bằng cookie ký và bằng id trần UUID đều hủy thật', () => {
    vi.stubEnv('BFF_SESSION_SECRET', TEST_SECRET);
    const signed = createSession(operator('r42-logout-signed'));
    const cookieValue = sessionCookieValue(signed.id);
    expect(cookieValue).not.toBe(signed.id);
    destroySession(cookieValue);
    expect(getSession(cookieValue)).toBeNull();

    // Cookie cũ trước migration (id trần) vẫn hủy được dù
    // signed-only — chỉ hủy, không giả danh được.
    const bare = createSession(operator('r42-logout-bare'));
    destroySession(bare.id);
    expect(getSession(sessionCookieValue(bare.id))).toBeNull();
  });
});

describe('vòng 42 S5 — CSRF same-site và đích next (khóa hợp đồng)', () => {
  const host = '127.0.0.1:3538';

  it('POST same-site khác cổng bị chặn, cùng nguồn qua, thiếu Origin bị chặn', () => {
    const sameSite = new Headers({
      host,
      origin: 'http://127.0.0.1:9999',
      'sec-fetch-site': 'same-site',
    });
    expect(checkSameOrigin(sameSite).ok).toBe(false);
    const sameOrigin = new Headers({
      host,
      origin: `http://${host}`,
      'sec-fetch-site': 'same-origin',
    });
    expect(checkSameOrigin(sameOrigin).ok).toBe(true);
    expect(checkSameOrigin(new Headers({ host })).ok).toBe(false);
  });

  it('next lạ/vùng cấm về /, đích nội bộ hợp lệ giữ nguyên', () => {
    for (const bad of [
      '//host-la.example',
      'https://host-la.example/co-so',
      '/api/auth/logout',
      '/co-so/../api/auth/logout',
      '/login?next=/co-so',
    ]) {
      expect(resolveSafeNextPath(bad), bad).toBe('/');
    }
    expect(resolveSafeNextPath('/co-so?tab=1')).toBe('/co-so?tab=1');
  });
});

describe('vòng 42 S5 — identitySig (khóa hợp đồng)', () => {
  it('mỗi lần ký nonce mới; chưa có secret mạnh thì không ký', () => {
    vi.stubEnv('BFF_SESSION_SECRET', TEST_SECRET);
    const identity = { userCode: 'r42', userName: 'R42' };
    const a = identitySigFields(identity, 'org-1', '2026-12-31T06:00:00', 'Act', { x: 1 });
    const b = identitySigFields(identity, 'org-1', '2026-12-31T06:00:00', 'Act', { x: 1 });
    expect(a.identityNonce).toBeTruthy();
    expect(a.identityNonce).not.toBe(b.identityNonce);
    expect(a.identitySig).not.toBe(b.identitySig);

    vi.stubEnv('BFF_SESSION_SECRET', 'ngan');
    expect(
      identitySigFields(identity, 'org-1', '2026-12-31T06:00:00', 'Act', { x: 1 }),
    ).toEqual({});
  });

  it('chữ ký client tự khai bị cắt mọi cấp lồng và mọi hoa-thường', () => {
    const stripped = stripClientIdentitySignature({
      identitySig: 'gia',
      entity: { IdentityNonce: 'gia', keep: 1 },
      list: [{ IDENTITYSIG: 'gia', keep: 2 }],
    });
    expect(stripped).toEqual({ entity: { keep: 1 }, list: [{ keep: 2 }] });
  });
});
