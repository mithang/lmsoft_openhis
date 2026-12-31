import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createSession,
  destroySession,
  getSession,
  SESSION_ABSOLUTE_CAP_MS,
  SESSION_STORE_MAX,
} from '@/lib/session';

/**
 * Vòng 2 S1 (session): phiên BFF MRQC trước đây trượt 30 phút vô hạn
 * (hoạt động đều dưới 30 phút là sống mãi, kể cả khi phiên SSO gốc đã
 * hết hạn/bị đá từ lâu), record hết hạn chỉ bị xóa khi đúng id đó trình
 * lại nên store chỉ tăng, và mint nhận cả operator rỗng/sai dạng.
 * Mẫu web-base-web vòng 27/42/48 + web-base-hosp: trần tuyệt đối 12 giờ
 * từ lúc mint, prune record hết hạn khi mint (throttle một phút), trần
 * store với loại bỏ LRU theo hoạt động, mọi mốc thời gian hỏng/lệch
 * tương lai đều fail-closed (xóa record, trả null).
 */
const OPERATOR = { userId: 'u-r2s1', userCode: '000000', topOrganizeId: 'org' };
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
// Mỗi test một mốc nền cách nhau một ngày để trạng thái module
// (store, mốc prune) của test trước không ảnh hưởng test sau.
const base = (day: number) => Date.UTC(2027, 0, 1 + day, 0, 0, 0);

function at(ms: number): void {
  vi.setSystemTime(ms);
}

describe('mrqc-r2-s1 trần phiên 12 giờ + prune + fail-closed', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  function setup(day: number): number {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.stubEnv('BFF_SESSION_SECRET', '');
    const t0 = base(day);
    at(t0);
    return t0;
  }

  it('hằng số trần: 12 giờ tuyệt đối, store có trần hữu hạn', () => {
    expect(SESSION_ABSOLUTE_CAP_MS).toBe(12 * HOUR);
    expect(SESSION_STORE_MAX).toBeGreaterThan(0);
    expect(Number.isFinite(SESSION_STORE_MAX)).toBe(true);
  });

  it('hoạt động liên tục vẫn chết đúng trần 12 giờ, không trượt qua trần', () => {
    const t0 = setup(1);
    const s = createSession(OPERATOR);
    // Hoạt động mỗi 29 phút: idle không bao giờ quá 30 phút.
    for (let elapsed = 29 * MINUTE; elapsed < 12 * HOUR; elapsed += 29 * MINUTE) {
      at(t0 + elapsed);
      expect(getSession(s.id)?.userCode).toBe('000000');
    }
    at(t0 + 12 * HOUR - MINUTE);
    expect(getSession(s.id)?.userCode).toBe('000000');
    // Đúng trần: fail-closed dù mới hoạt động một phút trước.
    at(t0 + 12 * HOUR);
    expect(getSession(s.id)).toBeNull();
    // Record đã bị xóa, không hồi sinh khi đồng hồ lùi lại trong trần.
    at(t0 + 11 * HOUR);
    expect(getSession(s.id)).toBeNull();
  });

  it('trượt idle 30 phút giữ nguyên dưới trần; idle quá 30 phút hết hạn', () => {
    const t0 = setup(2);
    const s = createSession(OPERATOR);
    at(t0 + 29 * MINUTE);
    expect(getSession(s.id)?.userCode).toBe('000000');
    at(t0 + 58 * MINUTE);
    expect(getSession(s.id)?.userCode).toBe('000000');
    at(t0 + 58 * MINUTE + 31 * MINUTE);
    expect(getSession(s.id)).toBeNull();
  });

  it('prune khi mint: record hết hạn bị dọn khỏi store, không chỉ bị từ chối', () => {
    const t0 = setup(3);
    const a = createSession(OPERATOR);
    at(t0 + 31 * MINUTE); // a hết hạn idle
    createSession(OPERATOR); // mint mới kích hoạt prune
    // Lùi đồng hồ về lúc a còn hạn: nếu chỉ bị từ chối theo hạn thì
    // giờ phải sống lại; đã prune thì vẫn null.
    at(t0 + 10 * MINUTE);
    expect(getSession(a.id)).toBeNull();
  });

  it('createdAt ở tương lai xa (đồng hồ lùi) fail-closed và xóa record', () => {
    const t0 = setup(4);
    const s = createSession(OPERATOR);
    at(t0 - 2 * HOUR);
    expect(getSession(s.id)).toBeNull();
    at(t0 + 5 * MINUTE);
    expect(getSession(s.id)).toBeNull();
    // Lệch đồng hồ nhỏ (dưới một phút) không đá phiên đang dùng.
    at(t0 + 10 * MINUTE);
    const s2 = createSession(OPERATOR);
    at(t0 + 10 * MINUTE - 30_000);
    expect(getSession(s2.id)?.userCode).toBe('000000');
  });

  it('mint operator rỗng/sai dạng throw fail-closed, không tạo phiên', () => {
    setup(5);
    expect(() => createSession(null as never)).toThrow();
    expect(() => createSession(undefined as never)).toThrow();
    expect(() => createSession('000000' as never)).toThrow();
    expect(() => createSession(42 as never)).toThrow();
  });

  it('chạm trần store: prune hết hạn trước, còn đầy loại LRU lâu không hoạt động nhất', () => {
    const t0 = setup(6);
    // Dọn sạch record còn lại của các test trước bằng một lần mint
    // sau khi mọi record cũ đã hết hạn, rồi hủy chính record đó.
    const trigger = createSession(OPERATOR);
    destroySession(trigger.id);

    const victim = createSession(OPERATOR);
    const fillers: string[] = [];
    for (let i = 0; i < SESSION_STORE_MAX - 1; i++) {
      fillers.push(createSession(OPERATOR).id);
    }
    // victim hoạt động gần nhất nên không phải LRU dù mint sớm nhất.
    at(t0 + MINUTE);
    expect(getSession(victim.id)?.userCode).toBe('000000');
    const extra = createSession(OPERATOR);
    expect(getSession(fillers[0])).toBeNull();
    expect(getSession(victim.id)?.userCode).toBe('000000');
    expect(getSession(extra.id)?.userCode).toBe('000000');
  });
});
