import { describe, expect, it } from 'vitest';
import { ackMustChangeEnforced } from '@/lib/must-change-password';

/**
 * Vòng 83 S1 web-base-web, nền 199cbc496 — residual của vòng
 * 82: ack mustChangeEnforced đã fail-closed khi các giá trị
 * ack gom được lệch nhau, nhưng biến thể fold của `result`
 * không phải object (null/mảng/chuỗi/số/boolean) bị bỏ qua
 * lặng lẽ khi gom ack. Payload mơ hồ
 * {result:null, Result:{mustChangeEnforced:true}} hay
 * {mustChangeEnforced:true, result:[]} vì thế vẫn báo DB đã
 * ép thật, dù một biến thể result tường minh không mang hình
 * dạng result của backend ({result:{message,
 * mustChangeEnforced}}) và phía bind không phân biệt
 * hoa-thường có thể hiểu chính biến thể hỏng đó. Ack true là
 * khẳng định bảo đảm, không phải cờ hạn chế, nên result hỏng
 * cạnh ack true phải là false trung thực như thiếu ack.
 * Backend thật chỉ phát một result object duy nhất; ack true
 * nhất quán, ack cấp ngoài không result, result object chỉ
 * mang message kèm ack cấp ngoài true (khóa vòng 82) và
 * false/0/null/[] thật giữ nguyên.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất must-change-password + test này, không merge/push) →
 * Review (đối chiếu vòng 82 và hình dạng ack backend) →
 * Development (test đỏ trước, sửa tối thiểu) → Testing
 * (targeted vitest + hồi quy must-change) → Review (đọc lại
 * diff, tiếng Việt đầy đủ dấu) → Publishing (chỉ commit
 * branch slice, parent tích hợp).
 */
describe('vòng 83 S1 — biến thể result hỏng cạnh ack true fail-closed', () => {
  it('result hỏng cạnh biến thể result mang ack true -> false', () => {
    expect(
      ackMustChangeEnforced({
        result: null,
        Result: { mustChangeEnforced: true },
      }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({
        result: { mustChangeEnforced: true },
        'r\u0435sult': [],
      }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({
        'result ': 'đã ép',
        Result: { mustChangeEnforced: true },
      }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({
        result: 1,
        Result: { mustChangeEnforced: true },
      }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({
        result: true,
        Result: { mustChangeEnforced: true },
      }),
    ).toBe(false);
  });

  it('ack cấp ngoài true cạnh result hỏng -> false', () => {
    expect(
      ackMustChangeEnforced({ mustChangeEnforced: true, result: null }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({ mustChangeEnforced: true, result: [] }),
    ).toBe(false);
    expect(
      ackMustChangeEnforced({
        'must-change-enforced': true,
        'ｒｅｓｕｌｔ': false,
      }),
    ).toBe(false);
  });

  it('ack true hợp lệ giữ nguyên, không phá luồng thật', () => {
    expect(
      ackMustChangeEnforced({
        result: {
          message: 'Đặt lại mật khẩu thành công.',
          mustChangeEnforced: true,
        },
      }),
    ).toBe(true);
    expect(ackMustChangeEnforced({ mustChangeEnforced: true })).toBe(true);
    // Khóa vòng 82: result object chỉ mang message, ack cấp
    // ngoài true tường minh vẫn là đã ép.
    expect(
      ackMustChangeEnforced({
        mustChangeEnforced: true,
        result: { message: 'ok' },
      }),
    ).toBe(true);
    expect(
      ackMustChangeEnforced({
        result: { mustChangeEnforced: true },
        Result: { 'must_change_enforced': true },
      }),
    ).toBe(true);
  });

  it('false/0/null/[] thật và thiếu ack giữ false như cũ', () => {
    expect(
      ackMustChangeEnforced({ result: { mustChangeEnforced: false } }),
    ).toBe(false);
    expect(ackMustChangeEnforced({ result: { mustChangeEnforced: 0 } })).toBe(
      false,
    );
    expect(ackMustChangeEnforced({ result: null })).toBe(false);
    expect(ackMustChangeEnforced({ result: [] })).toBe(false);
    expect(ackMustChangeEnforced({ result: { message: 'ok' } })).toBe(false);
    expect(ackMustChangeEnforced(null)).toBe(false);
    expect(ackMustChangeEnforced(undefined)).toBe(false);
  });
});
