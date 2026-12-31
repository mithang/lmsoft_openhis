import { describe, expect, it } from 'vitest';
import { ackMustChangeEnforced } from '@/lib/must-change-password';

/**
 * Vòng 82 S1 web-base-web, nền 6c4ab5a5d — residual cực tính
 * của ack MustChangePassword: cờ hạn chế gom mọi biến thể
 * fold theo luật "một true là bật" (vòng 65/76/77) vì true ở
 * đó là hạn chế, fail-closed. Ack mustChangeEnforced bị áp
 * cùng luật "một true là đã ép" nhưng cực tính ngược lại:
 * true ở ack là lời khẳng định cột DB đã ép thật, nên payload
 * mơ hồ {mustChangeEnforced:false, biến thể:true} (cấp ngoài
 * lẫn trong result, hoặc hai biến thể result lệch nhau) bị
 * báo thành đã ép dù một phía tường minh nói chưa ép — bảo
 * đảm giả đúng họ normalizeOperator vòng 56 / clearSso vòng
 * 28 đã từ chối payload cờ lệch nhau. Backend thật chỉ phát
 * một khóa canonical duy nhất trong result; biến thể lệch
 * nhau là payload không chứng minh được. Nay ack chỉ true
 * khi có ít nhất một giá trị ack và MỌI giá trị ack gom được
 * (cấp ngoài + mọi biến thể result) đều đúng boolean true;
 * lệch nhau (false/0/null/'true'/1/[] cạnh true) -> false
 * trung thực như thiếu ack. Ack true nhất quán mọi biến thể
 * fold, false/0/null/[] thật và thiếu ack giữ nguyên.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất must-change-password + test này + test cũ stale vòng
 * 76 khóa đúng hành vi đổi, không merge/push) → Review (đối
 * chiếu cực tính cờ hạn chế vòng 65/76/77, normalizeOperator
 * vòng 56, ack backend BaseController.UserStaff) →
 * Development (test đỏ trước, sửa tối thiểu) → Testing
 * (targeted vitest + hồi quy must-change, tsc nếu RAM đủ) →
 * Review (đọc lại diff, tiếng Việt đầy đủ dấu) → Publishing
 * (chỉ commit branch slice, parent tích hợp).
 */
describe('vòng 82 S1 — ack mustChangeEnforced mơ hồ fail-closed', () => {
  it('biến thể ack lệch nhau trong result không thành đã ép', () => {
    expect(
      ackMustChangeEnforced({
        result: { mustChangeEnforced: false, 'must-change-enforced': true },
      }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({
        result: { mustChangeEnforced: true, MustChangeEnforced: false },
      }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({
        result: { mustChangeEnforced: true, 'must_change_enforced': null },
      }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({
        result: { mustChangeEnforced: true, mustChangeEnf0rced: 0 },
      }),
    ).toBe(false);
  });

  it('ack cấp ngoài lệch ack trong result / hai biến thể result lệch nhau -> false', () => {
    expect(
      ackMustChangeEnforced({
        mustChangeEnforced: true,
        result: { mustChangeEnforced: false },
      }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({
        mustChangeEnforced: false,
        result: { mustChangeEnforced: true },
      }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({
        result: { mustChangeEnforced: true },
        Result: { mustChangeEnforced: false },
      }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({
        'must-change-enforced': true,
        result: { mustChangeEnforced: 'true' },
      }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({
        mustChangeEnforced: true,
        result: { mustChangeEnforced: [] },
      }),
    ).toBe(false);
  });

  it('ack true nhất quán mọi biến thể fold vẫn true, không phá luồng hợp lệ', () => {
    expect(
      ackMustChangeEnforced({
        result: { message: 'Đặt lại mật khẩu thành công.', mustChangeEnforced: true },
      }),
    ).toBe(true);
    expect(ackMustChangeEnforced({ mustChangeEnforced: true })).toBe(true);
    expect(
      ackMustChangeEnforced({
        mustChangeEnforced: true,
        'must-change-enforced': true,
        result: { MustChangeEnforced: true },
        Result: { 'must_change_enforced': true },
      }),
    ).toBe(true);
    // Result chỉ mang message, ack cấp ngoài true tường minh.
    expect(
      ackMustChangeEnforced({
        mustChangeEnforced: true,
        result: { message: 'ok' },
      }),
    ).toBe(true);
  });

  it('false/0/null/[] thật và thiếu ack giữ false như cũ', () => {
    expect(
      ackMustChangeEnforced({ result: { mustChangeEnforced: false } }),
    ).toBe(false);
    expect(ackMustChangeEnforced({ result: { mustChangeEnforced: 0 } })).toBe(false);
    expect(
      ackMustChangeEnforced({ result: { mustChangeEnforced: null } }),
    ).toBe(false);
    expect(ackMustChangeEnforced({ result: { message: 'ok' } })).toBe(false);
    expect(ackMustChangeEnforced({ result: [] })).toBe(false);
    expect(ackMustChangeEnforced([])).toBe(false);
    expect(ackMustChangeEnforced(null)).toBe(false);
    expect(ackMustChangeEnforced('ok')).toBe(false);
    expect(ackMustChangeEnforced(undefined)).toBe(false);
  });
});
