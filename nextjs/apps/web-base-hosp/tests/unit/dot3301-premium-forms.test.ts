import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// dot-3301 PREMIUM form/dialog/detail (senior tự approve): lớp cuối
// globals.css + áp class his-form-*/his-dialog-*/his-detail-* vào
// biểu mẫu gửi thông báo, đổi/đặt lại mật khẩu, hộp chọn người dùng
// và 3 trang chi tiết. Chỉ trình bày — handler/API/validation/id/
// chữ tiếng Việt có dấu giữ nguyên, kiểm bằng chuỗi gốc bên dưới.
const css = readFileSync('src/app/globals.css', 'utf8');
const marker = 'dot-3301 (PREMIUM form/dialog/detail';
const layer = css.slice(css.indexOf(marker));
const read = (rel: string) => readFileSync(rel, 'utf8');
const notice = read('src/components/NoticeSendForm.tsx');
const changePw = read('src/app/to-chuc/nguoi-dung/ChangePasswordClient.tsx');
const adminReset = read('src/app/to-chuc/nguoi-dung/AdminResetPasswordClient.tsx');
const dialog = read('src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx');
const details = [
  read('src/components/MedicineDetail.tsx'),
  read('src/components/ChargeItemDetail.tsx'),
  read('src/components/SupplierDetail.tsx'),
];

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3301 premium form/dialog/detail — lớp CSS', () => {
  it('nằm sau lớp premium dot-3298, guard cũ còn nguyên', () => {
    expect(css.indexOf(marker)).toBeGreaterThan(css.indexOf('dot-3298 (PREMIUM design-system'));
    expect(css).toContain('min-height: 44px');
    expect(css).toContain('outline: 2px solid #003087');
    expect(css).toContain('overflow-x: clip');
    expect(layer).toContain('@media (forced-colors: active)');
    expect(layer).toContain('@media print');
    expect(layer).toContain('@media (max-width: 639px)');
  });

  it('đủ utility card section/field/label/hint/validation/actions/nút phụ/nguy hiểm', () => {
    for (const cls of [
      ':where(.his-form-card)',
      ':where(.his-form-section)',
      ':where(.his-form-section-head)',
      ':where(.his-form-section-title)',
      ':where(.his-form-section-note)',
      ':where(.his-form-grid)',
      ':where(.his-field)',
      ':where(.his-label)',
      ':where(.his-hint)',
      ':where(.his-field-error)',
      ':where(.his-form-actions)',
      ':where(.his-btn-secondary)',
      ':where(.his-btn-danger)',
    ]) {
      expect(layer, cls).toContain(cls);
    }
    // Validation: nền hồng + vạch trái đỏ + chữ đậm, không chỉ màu.
    expect(layer).toMatch(/:where\(\.his-field-error\) \{[\s\S]*?border-left: 3px solid #b91c1c/);
    expect(layer).toMatch(/:where\(\.his-field-error\) \{[\s\S]*?background: #fef2f2/);
    expect(layer).toMatch(/:where\(\.his-btn-secondary\) \{[\s\S]*?min-height: 44px/);
    expect(layer).toMatch(/:where\(\.his-form-grid\) \{[\s\S]*?gap: var\(--his-space-4\)/);
  });

  it('đủ utility dialog/detail, chân hộp thoại dính đáy, tile chi tiết', () => {
    for (const cls of [
      ':where(.his-dialog)',
      ':where(.his-dialog-head)',
      ':where(.his-dialog-title)',
      ':where(.his-dialog-body)',
      ':where(.his-dialog-foot)',
      ':where(.his-detail-card)',
      ':where(.his-detail-card-warning)',
      ':where(.his-detail-title)',
      ':where(.his-detail-note)',
      ':where(.his-detail-grid)',
      ':where(.his-detail-item)',
      ':where(.his-detail-item dt)',
      ':where(.his-detail-item dd)',
      ':where(.his-back-link)',
    ]) {
      expect(layer, cls).toContain(cls);
    }
    expect(layer).toMatch(/:where\(\.his-dialog-foot\) \{[\s\S]*?position: sticky/);
    expect(layer).toMatch(/:where\(\.his-back-link\) \{[\s\S]*?min-height: 44px/);
  });

  it('selector toàn portal hẹp: focus ring xanh biển/đỏ, fieldset thẻ, dialog blur, lỗi *-error', () => {
    expect(layer).toContain("main input[aria-invalid='true']:focus");
    expect(layer).toContain('box-shadow: 0 0 0 4px rgb(0 48 135 / 0.18)');
    expect(layer).toContain('box-shadow: 0 0 0 4px rgb(185 28 28 / 0.16)');
    expect(layer).toContain('main fieldset {');
    expect(layer).toContain('main legend {');
    expect(layer).toContain("main [role='dialog'][aria-modal='true']");
    expect(layer).toContain("div:has(> [role='dialog'][aria-modal='true'])");
    expect(layer).toContain('backdrop-filter: blur(3px)');
    expect(layer).toContain("main :where(span, p)[id$='-error']");
    expect(layer).toContain('main button.border-slate-300');
    // Không width cố định lớn gây tràn ngang mobile.
    expect(layer).not.toMatch(/(^|[^-])width:\s*(100vw|[5-9]\d\dpx|\d{4,}px)/m);
  });

  it('tương phản AA ≥4.5 cho lỗi/nút nguy hiểm/nhãn chi tiết (tính từ hex)', () => {
    expect(contrast('#991b1b', '#fef2f2')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#ffffff', '#b91c1c')).toBeGreaterThanOrEqual(4.5);
    // --his-text-muted trên nền tile --his-surface-tint.
    expect(contrast('#476274', '#edf5fa')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#003087', '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('dot-3301 áp class vào form/dialog/detail, logic giữ nguyên', () => {
  it('NoticeSendForm: thẻ biểu mẫu, field, lỗi, nút chính; POST/validate giữ nguyên', () => {
    expect(notice).toContain('className="his-form-card his-surface mt-8 w-full"');
    expect(notice).toContain('className="his-form-grid mt-4"');
    expect(notice.split('className="his-field"').length - 1).toBe(2);
    expect(notice.split('className="his-input mt-1.5 min-h-[48px]').length - 1).toBe(2);
    expect(notice.split('className="his-field-error"').length - 1).toBe(2);
    expect(notice).toContain('className="his-btn-primary mt-4 inline-flex min-h-[48px]');
    expect(notice).toContain("fetch('/api/hosp/notice'");
    expect(notice).toContain('noticeSendFieldError(user, message)');
    expect(notice).toContain('Gửi thông báo');
    expect(notice).toContain('Người nhận (mã)');
  });

  it('Đổi/đặt lại mật khẩu: thẻ, field, lỗi, nút chính/phụ; handler giữ nguyên', () => {
    for (const src of [changePw, adminReset]) {
      expect(src).toContain('className="his-form-card mt-6 w-full max-w-none"');
      expect(src).toContain('his-form-section-title');
      expect(src).toContain('his-field-error');
      expect(src).toContain('his-btn-primary min-h-[44px] px-5');
    }
    expect(changePw).toContain('Đổi mật khẩu cá nhân');
    expect(changePw).toContain('onClick={() => void submit()}');
    expect(adminReset).toContain('Đặt lại mật khẩu người dùng (quản trị viên)');
    expect(adminReset).toContain('his-btn-secondary min-h-[44px] px-4');
    expect(adminReset).toContain('onClick={() => void loadUsers(keyword)}');
  });

  it('UserSelectorDialog: hộp thoại/head/body/foot, nút Hủy phụ/Xác nhận chính', () => {
    expect(dialog).toContain('className="his-dialog flex max-h-[92dvh]');
    expect(dialog).toContain('className="his-dialog-head flex');
    expect(dialog).toContain('className="his-dialog-title"');
    expect(dialog.split('his-dialog-body').length - 1).toBe(2);
    expect(dialog).toContain('className="his-dialog-foot"');
    expect(dialog).toContain('his-btn-secondary min-h-[44px] px-5');
    expect(dialog).toContain('his-btn-primary min-h-[44px] px-5');
    expect(dialog).toContain('role="dialog"');
    expect(dialog).toContain('aria-modal="true"');
    expect(dialog).toContain('onClick={confirm}');
    expect(dialog).toContain('Tìm theo họ tên hoặc mã nhân viên');
  });

  it('3 trang chi tiết: thẻ trắng full ngang, cảnh báo, nút quay lại', () => {
    // Thuốc/nhà cung cấp giữ class his-detail-*; hạng mục thu phí
    // (mẫu 3 S5) dùng thẻ trắng w-full max-w-none trực tiếp.
    for (const src of [details[0], details[2]]) {
      expect(src).toContain('className="his-detail-item min-w-0"');
      expect(src).toContain('className="his-detail-card"');
      expect(src).toContain('className="his-detail-card his-detail-card-warning"');
      expect(src).toContain('className="his-detail-grid"');
      expect(src).toContain('className="his-back-link"');
    }
    expect(details[1]).toContain('className="w-full max-w-none rounded-lg border border-slate-200 bg-white p-4 sm:p-6"');
    expect(details[1]).toContain('grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4');
    for (const src of details) {
      expect(src).toContain('Chưa mở (ghi — chờ quyết)');
      expect(src).not.toContain('bg-gradient');
    }
    expect(details[0]).toContain('Dạng bào chế và liều lượng');
    expect(details[1]).toContain('Thông tin hạng mục thu phí');
    expect(details[2]).toContain('Thuốc do nhà cung cấp này cung cấp');
  });
});
