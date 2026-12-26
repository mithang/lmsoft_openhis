import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2799 (review144 slice4 X-21): residual nêu từ dot-2685,
 * nhắc lại dot-2692/2698/2731 — AntibioticType 6 điểm lỗi
 * "chưa chọn dòng" (thêm cấp 2 chưa chọn nhóm lớn, sửa cấp 2
 * lệch nhóm cha, Sửa/Xóa cấp 1 chưa chọn nhóm lớn, Sửa/Xóa
 * cấp 2 chưa chọn nhóm con) chỉ setError banner role="alert"
 * đầu trang: không gắn panel/nút gây lỗi (aria-describedby),
 * không đưa focus tới nơi phải chọn dòng, nên bàn phím/screen
 * reader nghe lỗi nhưng vị trí thao tác vẫn ở nút toolbar xa
 * banner (WCAG 3.3.1/4.1.3, 2.4.3).
 *
 * Nghiên cứu app tương tự: GOV.UK/NHS error pattern (lỗi gắn
 * với control + focus tới nơi sửa), tiền lệ portal ModuleButton
 * failField dot-2685 (banner + inline + aria-invalid/describedby
 * + focus select), Consult/DeptWard field error. Senior UI/UX
 * tự approve: ở đây "field" là lưới chọn dòng nên lỗi inline
 * role="alert" đặt trong đúng panel cấp 1/cấp 2, panel
 * tabIndex={-1} + aria-describedby trỏ lỗi và nhận focus khi
 * lỗi (Tab tiếp theo vào toolbar/dòng chọn), 5 nút toolbar
 * liên quan aria-describedby có điều kiện tới lỗi của panel
 * mình; bỏ banner trùng cho họ lỗi này (tránh announce 2 lần),
 * chọn dòng đúng cấp thì xóa lỗi. Không đổi nhãn/flow/API.
 * Mẫu số con: 6/6 điểm banner-only -> 0/6; panel focusable +
 * describedby 0/2 -> 2/2; nút describedby 0/5 -> 5/5.
 * Residual: Shell aside (parent), registry live vẫn 0/136 —
 * sửa tĩnh không tính lượt live, X-21 giữ PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const src = readFileSync(
  join(appRoot, 'src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx'),
  'utf8',
);

describe('dot-2799 X-21 Antibiotic lỗi chưa chọn dòng gắn panel + focus', () => {
  it('6 điểm lỗi chọn dòng đi qua failSelection, không còn setError banner-only', () => {
    for (const msg of [
      "failSelection('1', 'Vui lòng chọn nhóm lớn trước')",
      "failSelection('1', 'Vui lòng chọn nhóm lớn cần sửa')",
      "failSelection('1', 'Vui lòng chọn nhóm lớn cần xóa')",
      "failSelection('2', 'Vui lòng chọn nhóm con cần sửa')",
      "failSelection('2', 'Vui lòng chọn nhóm con cần xóa')",
    ]) {
      expect(src).toContain(msg);
    }
    // Điểm thứ 6 (thêm cấp 2) + sửa cấp 2 lệch cha dùng chung
    // thông điệp nhóm lớn: tổng 2 lần failSelection cấp 1 cho nó.
    expect(
      src.split("failSelection('1', 'Vui lòng chọn nhóm lớn trước')").length - 1,
    ).toBe(2);
    expect(src).not.toContain("setError('Vui lòng chọn nhóm");
  });

  it('failSelection đặt lỗi theo panel, xóa banner trùng và focus panel đích', () => {
    expect(src).toContain('const [selectionError, setSelectionError]');
    expect(src).toContain('function failSelection(panel: AntibioticLevel, message: string)');
    expect(src).toContain('setSelectionError({ panel, message });');
    expect(src).toContain(
      "document.getElementById(panel === '1' ? 'antibiotic-group-panel' : 'antibiotic-detail-panel')?.focus()",
    );
  });

  it('2 panel focusable, aria-describedby có điều kiện tới lỗi inline role=alert của panel mình', () => {
    expect(src).toContain('id="antibiotic-group-panel"');
    expect(src).toContain('id="antibiotic-detail-panel"');
    expect(src).toContain(
      "aria-describedby={selectionError?.panel === '1' ? 'antibiotic-selection-error-1' : undefined}",
    );
    expect(src).toContain(
      "aria-describedby={selectionError?.panel === '2' ? 'antibiotic-selection-error-2' : undefined}",
    );
    expect(src).toContain('id={`antibiotic-selection-error-${panel}`}');
    expect(src).toContain('role="alert"');
    // tabIndex -1 cho cả 2 panel lưới (form/delete panel đã có từ trước)
    expect(src.split('tabIndex={-1}').length - 1).toBeGreaterThanOrEqual(4);
  });

  it('5 nút toolbar liên quan aria-describedby tới lỗi panel mình', () => {
    // edit-1/delete-1/create-2 (thêm cấp 2 cần chọn nhóm lớn) -> lỗi cấp 1 (3 nút), edit-2/delete-2 -> cấp 2 (2 nút)
    expect(
      src.split(
        "aria-describedby={selectionError?.panel === '1' ? 'antibiotic-selection-error-1' : undefined}",
      ).length - 1,
    ).toBe(4); // 1 panel + 3 nút (edit-1/delete-1/create-2)
    expect(
      src.split(
        "aria-describedby={selectionError?.panel === '2' ? 'antibiotic-selection-error-2' : undefined}",
      ).length - 1,
    ).toBe(3); // 1 panel + 2 nút (edit-2/delete-2)
  });

  it('chọn dòng đúng cấp thì xóa lỗi chọn dòng', () => {
    expect(src).toContain('function selectGroup(row: AntibioticTypeRow) {');
    expect(src).toContain('function selectDetail(row: AntibioticTypeRow) {');
    expect(src.split('setSelectionError(null);').length - 1).toBeGreaterThanOrEqual(2);
    expect(src).toContain('selectDetail,');
    expect(src).not.toContain('setSelectedDetail,\n              \'Vui lòng');
  });
});
