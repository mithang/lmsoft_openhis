import { describe, expect, it } from 'vitest';
import {
  validatePersonalPassword,
  validatePersonalPasswordValue,
} from '@/lib/personal-password';

/**
 * Vòng 87 S1 web-base-web, nền faf0c6cae — residual chốt độ
 * phức tạp mật khẩu cá nhân (MustChangePassword vòng 28 S2,
 * mẫu hosp dot-2801 đã đóng toàn-số/toàn-chữ toàn chiều và ký
 * tự điều khiển): regex gốc \S{6,16} đếm cả ký tự định dạng
 * vô hình (ZWSP U+200B, word joiner U+2060, dấu gạch mềm
 * U+00AD, biến thể U+FE0F) và dấu tổ hợp đứng riêng (U+0301)
 * như ký tự mật khẩu thật, nên mật khẩu nhìn thấy chỉ 2 ký tự
 * 'a1' đệm 4 ký tự vô hình vẫn qua chốt 6-16 kèm chữ+số ở cả
 * hai đường tự đổi mật khẩu (route /api/doi-mat-khau và
 * dispatch /api/base) — phiên hạn chế buộc đổi mật khẩu tạm
 * đặt được mật khẩu hiệu dụng 2 ký tự, ngược mục đích ép đổi.
 * Nay độ dài hiệu dụng chỉ đếm ký tự thật (bỏ định dạng vô
 * hình/biến thể/dấu tổ hợp khi đếm, giữ nguyên trần regex gốc
 * 6-16 đơn vị): đệm vô hình/dấu tổ hợp không còn thổi độ dài,
 * mật khẩu tiếng Việt có dấu dạng tổ hợp đủ ký tự gốc, mật
 * khẩu thật 6 ký tự và []/0/false/null thật (không phải chuỗi
 * -> lỗi nhập như cũ) giữ nguyên hành vi.
 *
 * Quy trình: Planning (worktree/branch riêng, phạm vi duy
 * nhất src/lib/personal-password.ts + test này, không
 * merge/push, không HO71) → Review (đối chiếu vòng 28 S2 và
 * chốt trắng vô hình vòng 85) → Development (test đỏ trước,
 * sửa tối thiểu fail-closed) → Testing (targeted vitest +
 * hồi quy MustChangePassword, tsc nếu RAM đủ) → Review (đọc
 * lại diff, tiếng Việt đầy đủ dấu) → Publishing (chỉ commit
 * branch slice, parent tích hợp).
 */
describe('vòng 87 S1 — đệm vô hình không thổi độ dài mật khẩu cá nhân', () => {
  it('mật khẩu hiệu dụng dưới 6 ký tự đệm vô hình/dấu tổ hợp bị từ chối', () => {
    for (const padded of [
      'a1\u200b\u200b\u200b\u200b',
      'a1\u2060\u2060\u2060\u2060',
      'a1\u00ad\u00ad\u00ad\u00ad',
      'a1\ufe0f\ufe0f\ufe0f\ufe0f',
      'a1\u0301\u0301\u0301\u0301',
      'abc12\u200b',
      'ab12\u0301\u0301',
    ]) {
      expect(validatePersonalPassword(padded, padded), JSON.stringify(padded)).toContain(
        'chưa đủ phức tạp',
      );
      expect(validatePersonalPasswordValue(padded), JSON.stringify(padded)).toContain(
        'chưa đủ phức tạp',
      );
    }
  });

  it('mật khẩu thật đủ ký tự giữ nguyên, []/0/false/null thật không đổi', () => {
    expect(validatePersonalPassword('abc123', 'abc123')).toBeNull();
    // Tiếng Việt dạng tổ hợp: 7 ký tự gốc + dấu tổ hợp vẫn hợp lệ.
    expect(
      validatePersonalPassword('ma\u0302\u0323tkha\u0302\u0309u1', 'ma\u0302\u0323tkha\u0302\u0309u1'),
    ).toBeNull();
    expect(validatePersonalPasswordValue('mậtkhẩu1')).toBeNull();
    for (const notString of [[], 0, false, null]) {
      expect(validatePersonalPassword(notString, notString)).toContain(
        'Vui lòng nhập',
      );
      expect(validatePersonalPasswordValue(notString)).toContain(
        'Vui lòng nhập',
      );
    }
  });
});
