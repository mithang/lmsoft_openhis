import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DIRTY_FORM_MESSAGE, trapFocusIndex } from '@/lib/form-a11y';

/**
 * dot-3359 slice 5/6 web-base-web vòng 3: form + a11y tiếp nối
 * dot-3351. Trước đây: window.confirm còn ở hủy form BaseCrud +
 * ủy quyền tất cả/hủy tất cả (AppOrgAuth), đổi ứng dụng khi đang
 * sửa mất lựa chọn lặng lẽ, nút/ô nhập form BaseCrud +
 * BaseDot160Tools cao 40px, lỗi BHYT/xuất Excel chỉ banner chung
 * không gắn trường/không focus, rời trang khi form bẩn không cảnh
 * báo. Hai window.confirm còn lại thuộc hành động dòng/xóa bản
 * ghi của bảng BaseCrud (phạm vi slice 4), khóa rõ ở đây để không
 * ai tưởng đã hết. dot-3376 cập nhật theo sự thật hiện tại:
 * dot-3365 đã chuyển cả hai xác nhận còn lại sang
 * OceanConfirmDialog, nên BaseCrudClient nay còn 0
 * window.confirm; guard khóa chặt hơn thay vì giữ số 2 cũ.
 */
const read = (path: string) => readFileSync(path, 'utf8');

describe('dot-3359 form-a11y helper', () => {
  it('trapFocusIndex vòng tròn hai đầu, focus ngoài hộp thoại vào đầu/cuối', () => {
    expect(trapFocusIndex(0, 2, false)).toBe(1);
    expect(trapFocusIndex(1, 2, false)).toBe(0);
    expect(trapFocusIndex(0, 2, true)).toBe(1);
    expect(trapFocusIndex(1, 2, true)).toBe(0);
    expect(trapFocusIndex(-1, 2, false)).toBe(0);
    expect(trapFocusIndex(-1, 2, true)).toBe(1);
    expect(trapFocusIndex(5, 2, false)).toBe(0);
    expect(trapFocusIndex(0, 0, false)).toBe(-1);
    expect(trapFocusIndex(0, -1, true)).toBe(-1);
  });

  it('câu cảnh báo dirty tiếng Việt có dấu', () => {
    expect(DIRTY_FORM_MESSAGE).toContain('thay đổi chưa lưu');
  });
});

describe('dot-3359 OceanConfirmDialog', () => {
  const src = read('src/components/OceanConfirmDialog.tsx');

  it('alertdialog ocean: aria-modal/labelledby/describedby, nút 44px, Esc + trap Tab + trả focus', () => {
    expect(src).toContain('role="alertdialog"');
    expect(src).toContain('aria-modal="true"');
    expect(src).toContain('aria-labelledby={titleId}');
    expect(src).toContain('aria-describedby={messageId}');
    expect(src).toContain('var(--his-ocean-border)');
    expect(src).toContain('var(--his-gradient-primary)');
    expect(src.match(/min-h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(2);
    expect(src).toContain("e.key === 'Escape'");
    expect(src).toContain('trapFocusIndex(current, buttons.length, e.shiftKey)');
    // Mở focus nút Hủy (an toàn), đóng trả focus về nút đã mở.
    expect(src).toContain('cancelRef.current?.focus()');
    expect(src).toContain('opener.focus()');
    expect(src).not.toContain('window.confirm(');
  });
});

describe('dot-3359 AppOrgAuthClient', () => {
  const src = read('src/components/AppOrgAuthClient.tsx');

  it('không window.confirm: ủy quyền/hủy tất cả + đổi ứng dụng khi bẩn qua dialog ocean', () => {
    expect(src).not.toContain('window.confirm(');
    expect(src).toContain("setConfirmAction('all')");
    expect(src).toContain("setConfirmAction('cancel-all')");
    expect(src).toContain('setConfirmAction({ switchApp: e.target.value })');
    expect(src).toContain('<OceanConfirmDialog');
    expect(src).toContain('Bỏ thay đổi chưa lưu?');
  });

  it('label htmlFor/id, lỗi chưa chọn cơ sở gắn nhóm + focus ô tích đầu, dirty role=status', () => {
    expect(src).toContain('htmlFor={appSelectId}');
    expect(src).toContain('id={appSelectId}');
    expect(src).toContain('htmlFor={searchId}');
    expect(src).toContain('aria-describedby={groupError ? groupErrorId : undefined}');
    expect(src).toContain('data-testid="app-org-auth-group-error"');
    expect(src).toContain("'[data-testid^=\"app-org-auth-check-\"]'");
    expect(src).toContain('có thay đổi chưa lưu');
  });
});

describe('dot-3359 BaseCrudClient form + xác nhận bảng', () => {
  const src = read('src/components/BaseCrudClient.tsx');

  it('hủy form bẩn qua dialog ocean + beforeunload, nút/ô nhập form 44px', () => {
    expect(src).toContain('setConfirmDiscardForm(true)');
    expect(src).toContain('<OceanConfirmDialog');
    expect(src).toContain("window.addEventListener('beforeunload', warn)");
    expect(src).toContain(
      "const formBtnCls = btnCls.replace('min-h-[40px]', 'min-h-[44px]');",
    );
    expect(src).toContain(
      "const formInputCls = inputCls.replace('min-h-[40px]', 'min-h-[44px]');",
    );
    expect(src).toContain('className={formBtnCls}');
    expect(src).toContain('className={formBtnGhostCls}');
  });

  it('không còn window.confirm: hành động dòng + xóa qua OceanConfirmDialog (dot-3365)', () => {
    expect(src.match(/window\.confirm\(/g) ?? []).toHaveLength(0);
    expect(src).toContain("setPendingConfirm({ kind: 'action', action: a, row })");
    expect(src).toContain("setPendingConfirm({ kind: 'delete', row })");
    expect(src).toContain(
      "message: 'Xóa bản ghi này? Thao tác này ghi thật vào hệ thống.'",
    );
    expect(src).toContain("confirmLabel: 'Xóa bản ghi'");
  });
});

describe('dot-3359 BaseDot160Tools', () => {
  const src = read('src/components/BaseDot160Tools.tsx');

  it('không còn đích chạm 40px, label htmlFor/id cho mã/tên/từ khóa', () => {
    expect(src).not.toContain('min-h-[40px]');
    expect(src).toContain('htmlFor={xmbmId}');
    expect(src).toContain('htmlFor={xmmcId}');
    expect(src).toContain('htmlFor={keywordId}');
    expect(src).toContain('min-h-[44px]');
  });

  it('lỗi BHYT theo trường: aria-invalid/describedby + focus, sửa thì xóa lỗi, dirty + beforeunload', () => {
    expect(src).toContain('function failField(key: string, message: string, focusId: string)');
    expect(src).toContain("aria-invalid={fieldError?.key === 'xmbm' ? true : undefined}");
    expect(src).toContain('id="ybbl-error-xmbm"');
    expect(src).toContain('`ybbl-${i}-${f.name}`');
    expect(src).toContain('Có thay đổi chưa lưu');
    expect(src).toContain("window.addEventListener('beforeunload', warn)");
    expect(src).toContain('Vui lòng nhập Mã hạng mục phí trước khi tải tỉ lệ.');
  });

  it('xuất Excel: fieldset/legend cột xuất, lỗi gắn nhóm + focus ô đầu, nhãn tích 44px', () => {
    expect(src).toContain('<fieldset');
    expect(src).toContain('<legend');
    expect(src).toContain('Vui lòng chọn ít nhất một cột xuất.');
    expect(src).toContain('aria-describedby={colsError ? colsErrorId : undefined}');
    expect(src).toContain('flex min-h-[44px] cursor-pointer items-center');
  });
});
