import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 82 slice S3 web-base-web — viền tiêu điểm forced-colors
 * của hộp thoại xác nhận.
 *
 * Quy trình 6 bước: Planning (rà src/components theo lớp khuyết
 * forced-colors/trả tiêu điểm/aria-label 2.5.3/đích chạm 44px/
 * role live lồng sai; Shell đã được globals.css phủ
 * [class]:focus-visible Highlight ở forced-colors nên không sửa
 * trùng, còn sót OceanConfirmDialog) → Review (đối chiếu mẫu bộ
 * bốn lớp focus:forced-colors:!outline/!outline-2/
 * !outline-offset-2/!outline-[Highlight] ở LoginForm/
 * LogoutButton/AppOrgAuthClient vòng 67–70) → Development (test
 * đỏ trước) → Testing (targeted heap768 + hồi quy a11y hộp
 * thoại + tsc nếu RAM đủ) → Review (diff chỉ
 * OceanConfirmDialog + test + docs, không Shell/globals/src/app/
 * src/lib) → Publishing (1 commit branch slice, không merge/push).
 *
 * Lỗi thật: hộp thoại mở bằng chuột thì mã đưa tiêu điểm chương
 * trình vào nút Hủy bỏ — không phải focus-visible — nên chỉ
 * nhánh focus: áp dụng: focus:outline-none tắt viền, ring là
 * box-shadow bị forced-colors loại bỏ, còn lớp
 * focus:forced-colors:!outline-[Highlight] sẵn có chỉ đặt màu
 * cho viền đang none. Nút đang giữ tiêu điểm vô hình ở
 * forced-colors. Ba nút phải có đủ kiểu/độ dày/lệch/màu viền hệ
 * thống như mọi đích tiêu điểm chương trình khác của cổng.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca), kiểm
 * chứng Windows High Contrast thật hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const dialog = readFileSync(
  join(appRoot, 'src/components/OceanConfirmDialog.tsx'),
  'utf8',
);

const count = (src: string, needle: string) => src.split(needle).length - 1;

const FULL_FOCUS_FORCED =
  'focus:forced-colors:!outline focus:forced-colors:!outline-2 ' +
  'focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]';

describe('vòng 82 S3 — OceanConfirmDialog viền tiêu điểm forced-colors đủ bộ bốn lớp', () => {
  it('cả ba nút (Hủy bỏ, xác nhận, xác nhận phá hủy) có đủ kiểu/độ dày/lệch/màu Highlight', () => {
    expect(count(dialog, FULL_FOCUS_FORCED)).toBe(3);
  });

  it('không còn nút nào chỉ đặt màu Highlight cho viền đang none', () => {
    // Mọi lần xuất hiện lớp màu phải nằm trong bộ bốn lớp đầy đủ.
    expect(count(dialog, 'focus:forced-colors:!outline-[Highlight]')).toBe(
      count(dialog, FULL_FOCUS_FORCED),
    );
  });

  it('giữ nguyên cơ chế tiêu điểm và đích chạm: mở vào nút Hủy bỏ, 44px, alertdialog', () => {
    expect(dialog).toContain('cancelRef.current?.focus();');
    expect(count(dialog, 'min-h-[44px]')).toBe(3);
    expect(dialog).toContain('role="alertdialog"');
    expect(dialog).toContain('aria-modal="true"');
  });
});
