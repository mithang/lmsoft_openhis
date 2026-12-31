import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { focusRestoreTarget, trapFocusIndex } from '@/lib/form-a11y';

/**
 * Vòng 44 slice S3 web-base-web — a11y hộp thoại xác nhận +
 * biểu mẫu đăng nhập. Quy trình sáu bước ghi ở
 * docs/round44-s3-workflow.md.
 *
 * Lỗi thật: OceanConfirmDialog nghe Esc/Tab ở pha capture trên
 * document và chỉ preventDefault, không stopPropagation. Shell
 * cũng nghe Escape trên document (pha bubble) để đóng menu thả
 * xuống, nên một lần Esc khi hộp thoại aria-modal đang mở vừa
 * hủy hộp thoại vừa đóng menu ở nền sau lưng hộp thoại — phím
 * Esc phải chỉ tác động lớp trên cùng. Tab bị giữ trong hộp
 * thoại cũng không được lan xuống bộ nghe phím ở nền.
 * Phần còn lại (focus trap/trả tiêu điểm, aria-modal/labelledby,
 * nhãn hủy tiếng Việt, đích chạm ≥44px, autocomplete, lỗi đăng
 * nhập role=alert, tương phản chữ lỗi) đã đạt tại nền và được
 * khóa guard ở đây. Residual: nút Hiện/Ẩn mật khẩu vừa có
 * aria-pressed vừa đổi aria-label (mẫu ARIA xung đột) nhưng hai
 * khóa cũ round13-s2/round19-s3b đang khóa aria-pressed và ba
 * khóa cũ khóa nhãn động, ngoài phạm vi slice — parent xử lý
 * cùng khóa cũ nếu muốn đổi.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const dialog = read('src/components/OceanConfirmDialog.tsx');
const login = read('src/components/LoginForm.tsx');
const appAlert = readFileSync(
  join(appRoot, '..', '..', 'packages/ui-web/src/AppAlert.tsx'),
  'utf8',
);

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 44 S3 — hộp thoại xác nhận', () => {
  it('Esc chỉ hủy lớp trên cùng, không lan xuống bộ nghe phím ở nền', () => {
    const escapeBranch = dialog.slice(
      dialog.indexOf("if (e.key === 'Escape')"),
      dialog.indexOf("if (e.key !== 'Tab')"),
    );
    expect(escapeBranch).toContain('e.stopPropagation()');
    expect(escapeBranch.indexOf('e.stopPropagation()')).toBeLessThan(
      escapeBranch.indexOf('onCancelRef.current()'),
    );
  });

  it('Tab bị giữ trong hộp thoại cũng không lan xuống nền', () => {
    const tabBranch = dialog.slice(dialog.indexOf("if (e.key !== 'Tab')"));
    expect(tabBranch).toContain('e.stopPropagation()');
    expect(tabBranch.indexOf('e.stopPropagation()')).toBeLessThan(
      tabBranch.indexOf('buttons[next]?.focus()'),
    );
  });

  it('aria-modal + labelledby/describedby trỏ đúng tiêu đề/nội dung', () => {
    expect(dialog).toContain('role="alertdialog"');
    expect(dialog).toContain('aria-modal="true"');
    expect(dialog).toContain('aria-labelledby={titleId}');
    expect(dialog).toContain('aria-describedby={messageId}');
    expect(dialog).toContain('id={titleId}');
    expect(dialog).toContain('id={messageId}');
  });

  it('mở thì vào nút Hủy an toàn, đóng thì trả tiêu điểm (lùi về main)', () => {
    expect(dialog).toContain('cancelRef.current?.focus()');
    expect(dialog).toContain('focusRestoreTarget({');
    expect(focusRestoreTarget({ connected: true, disabled: false, isBody: false, hasMain: true })).toBe('opener');
    expect(focusRestoreTarget({ connected: false, disabled: false, isBody: false, hasMain: true })).toBe('main');
    expect(focusRestoreTarget({ connected: true, disabled: true, isBody: false, hasMain: false })).toBe('none');
  });

  it('Tab vòng tròn hai nút, tiêu điểm ngoài hộp thoại thì vào đầu/cuối', () => {
    expect(trapFocusIndex(0, 2, false)).toBe(1);
    expect(trapFocusIndex(1, 2, false)).toBe(0);
    expect(trapFocusIndex(0, 2, true)).toBe(1);
    expect(trapFocusIndex(-1, 2, false)).toBe(0);
    expect(trapFocusIndex(-1, 2, true)).toBe(1);
    expect(trapFocusIndex(0, 0, false)).toBe(-1);
  });

  it('nút hủy/xác nhận đích chạm ≥44px, nhãn hủy tiếng Việt có dấu', () => {
    expect(dialog.match(/min-h-\[44px\] w-full min-w-\[44px\]/g)).toHaveLength(3);
    expect(dialog).toContain("request.cancelLabel ?? 'Hủy bỏ'");
    expect(dialog).toContain('Nhấn phím Esc để hủy bỏ và quay lại màn hình trước.');
  });

  it('bấm nền chỉ hủy khi bấm đúng nền, không hủy khi bấm trong thẻ', () => {
    expect(dialog).toContain('if (e.target === e.currentTarget) onCancel()');
  });
});

describe('vòng 44 S3 — biểu mẫu đăng nhập', () => {
  it('autocomplete đúng chuẩn trình duyệt/trình quản lý mật khẩu', () => {
    expect(login).toContain('autoComplete="username"');
    expect(login).toContain('autoComplete="current-password"');
    expect(login).toContain('autoCapitalize="none"');
    expect(login).toContain('spellCheck={false}');
  });

  it('nhãn gắn đúng trường, lỗi trường trống có aria-invalid/describedby', () => {
    expect(login).toContain('htmlFor="ten-dang-nhap"');
    expect(login).toContain('id="ten-dang-nhap"');
    expect(login).toContain('htmlFor="mat-khau"');
    expect(login).toContain('id="mat-khau"');
    expect(login).toContain("aria-invalid={invalidField === 'username' ? true : undefined}");
    expect(login).toContain("aria-invalid={invalidField === 'password' ? true : undefined}");
    expect(login).toContain("'goi-y-ten-dang-nhap loi-dang-nhap'");
    expect(login).toContain("'goi-y-mat-khau loi-dang-nhap'");
  });

  it('lỗi đăng nhập là vùng cảnh báo được đọc ngay (role=alert)', () => {
    expect(login).toContain('id="loi-dang-nhap"');
    expect(login).toContain('<AppAlert tone="danger" title="Đăng nhập thất bại">');
    // AppAlert của ui-web khai role="alert" (aria-live assertive ngầm).
    expect(appAlert).toContain('role="alert"');
    expect(appAlert).toContain("danger: 'border-red-300 bg-red-50 text-red-800'");
  });

  it('đích chạm ≥44px: ô nhập/nút gửi/liên kết 48px, nút Hiện/Ẩn 44px', () => {
    expect(login.match(/min-h-\[48px\]/g)?.length).toBeGreaterThanOrEqual(4);
    expect(login).toContain('min-h-[44px] min-w-[44px]');
    expect(login).not.toMatch(/min-h-\[(?:[0-3]\d|4[0-3])px\]/);
    expect(dialog).not.toMatch(/min-h-\[(?:[0-3]\d|4[0-3])px\]/);
  });

  it('tương phản chữ lỗi/gợi ý/nút chính đạt AA ≥4,5:1', () => {
    // Chữ lỗi red-800 #991B1B trên nền red-50 #FEF2F2 của AppAlert.
    expect(contrast('991B1B', 'FEF2F2')).toBeGreaterThanOrEqual(4.5);
    // Chữ gợi ý/placeholder #5A6B76 trên trắng.
    expect(contrast('5A6B76', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    // Chữ trắng trên nút chính #003087 và nút phá hủy red-700 #B91C1C.
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', 'B91C1C')).toBeGreaterThanOrEqual(4.5);
    // Chữ gợi ý Esc trong hộp thoại #4C6272 trên trắng.
    expect(contrast('4C6272', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
});
