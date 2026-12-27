import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  generateTemporaryPassword,
  validateRevisePasswordPayload,
} from '@/lib/admin-password-reset';
import { validatePersonalPasswordValue } from '@/lib/personal-password';

/**
 * dot-2854 (review153 slice5 X-26/X-36):
 * X-26 residual sau dot-2764: BFF User_SubmitRevisePassword đã mở
 * gate admin + audit nhưng (a) chưa có UI caller RevisePassword,
 * (b) mật khẩu tạm chưa sinh ngẫu nhiên/hiển thị 1 lần theo
 * decisions-vn-group34 mục 2, (c) must-change lần đăng nhập kế
 * chưa có cột/cờ backend (SysUserLogOnEntity không trường tương
 * đương) nên không được trình bày là đã ép — BFF phải trả tín
 * hiệu tường minh mustChangePassword + mustChangeEnforced=false,
 * UI dặn người dùng đổi ngay ở mục Đổi mật khẩu cá nhân.
 * Trang người dùng còn ghi chú cũ "không mở qua API dịch vụ" sai
 * với BFF hiện hành.
 * X-36: nhãn Tổng 12 của User_GetGridJson (dot-2844: nhánh
 * top-org 13-1 admin=12, gồm 3 chưa gắn nhân viên; nhánh org
 * con join nhân viên=9) chưa có giải thích phạm vi cạnh lưới
 * nên 12 vs 9 vẫn gây hiểu nhầm là lệch dữ liệu.
 */
const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

describe('dot-2854 X-26 must-change / admin reset UI', () => {
  it('sinh mật khẩu tạm ngẫu nhiên đủ phức tạp, không ký tự dễ nhầm', () => {
    let seed = 7;
    const rand = (max: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed % max;
    };
    for (let i = 0; i < 50; i++) {
      const pwd = generateTemporaryPassword(rand);
      expect(pwd).toHaveLength(12);
      expect(validatePersonalPasswordValue(pwd)).toBeNull();
      expect(pwd).not.toMatch(/[0O1lI]/);
      expect(
        validateRevisePasswordPayload({ keyValue: 'u-1', userPassword: pwd }).ok,
      ).toBe(true);
    }
  });

  it('BFF reset thành công trả tín hiệu must-change theo ack backend, không echo mật khẩu', () => {
    // dot-2865: cột MustChangePassword đã nối, enforced theo ack
    // DB (thiếu ack/chưa DDL = false trung thực trong helper).
    const bff = read('src/lib/base-bff.ts');
    expect(bff).toContain('mustChangePassword: true');
    expect(bff).toContain('mustChangeEnforced: ackMustChangeEnforced(data)');
    expect(bff).not.toContain('mustChangeEnforced: false');
  });

  it('UI đặt lại mật khẩu nối đúng action, sinh tạm 1 lần, dặn đổi ngay', () => {
    const rel = 'src/app/to-chuc/nguoi-dung/AdminResetPasswordClient.tsx';
    expect(existsSync(join(appRoot, rel))).toBe(true);
    const ui = read(rel);
    expect(ui).toContain('User_SubmitRevisePassword');
    expect(ui).toContain('generateTemporaryPassword');
    expect(ui).toContain('fetchUserOptions');
    expect(ui).toContain('mustChangeEnforced');
    expect(ui).toContain('đổi mật khẩu ngay');
    expect(ui).not.toContain('localStorage');
    const page = read('src/app/to-chuc/nguoi-dung/page.tsx');
    expect(page).toContain('AdminResetPasswordClient');
    expect(page).not.toContain(
      'Đặt lại mật khẩu người khác không mở qua API dịch vụ',
    );
  });
});

describe('dot-2854 X-36 User Tổng 12 nhãn phạm vi', () => {
  it('ghi chú cạnh lưới giải thích 12 top-org vs 9 org con', () => {
    const page = read('src/app/to-chuc/nguoi-dung/page.tsx');
    expect(page).toContain('cơ sở cấp cao nhất');
    expect(page).toContain('không gồm tài khoản admin');
    expect(page).toContain('chưa gắn nhân viên');
    expect(page).toContain('cơ sở con');
  });

  it('nhãn danh sách đích reset dùng records thật + cùng giải thích phạm vi', () => {
    const ui = read('src/app/to-chuc/nguoi-dung/AdminResetPasswordClient.tsx');
    expect(ui).toContain('records');
    expect(ui).toContain('Tổng');
    expect(ui).toContain('không gồm tài khoản admin');
  });
});
