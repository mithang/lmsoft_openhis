import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2692 (review127 X-21 disclosure, slice2): kế hoạch từ
 * dot-2674 blocked (không đụng wt blocked) — AntibioticType +
 * Role là 2 client bespoke duy nhất còn form thay lưới
 * (`form ? panel : lưới`) chưa disclosure APG tại base
 * 5cdaa104e: nút Thêm/Sửa/Xóa (Antibiotic 2 cấp), Tạo mới/Sửa
 * dòng/Gán người dùng/Xóa dòng (Role) không id/aria-expanded/
 * aria-controls, panel form/xóa/gán không id, mở sửa focus rơi
 * BODY (nút mở unmount cùng lưới, autoFocus chỉ thêm mới
 * Antibiotic), Hủy/lưu/xóa xong đóng panel focus rơi BODY,
 * bước wizard Role đổi nút focus rơi BODY, không announcer
 * mở panel (WCAG 2.4.3/4.1.2/4.1.3). Panel gán người dùng
 * Role hiện dưới lưới (nút mở còn nguyên) cũng chưa
 * expanded/controls/announcer/trả focus khi Hủy.
 *
 * Nghiên cứu app tương tự: WAI-ARIA APG disclosure (nút mở
 * aria-expanded + aria-controls tới panel, đóng trả focus về
 * nút mở) + GOV.UK/NHS status announcer, tiền lệ trong portal
 * Orgs/SystemApps dot-2655, Report/Consult dot-2661/2664,
 * ModuleButton dot-2664, BaseCrud dot-2667. Senior UI/UX tự
 * approve: giữ nguyên layout thay-lưới (parity gốc form riêng)
 * nên aria-controls chỉ khai khi panel đích đang mounted
 * (IDREF không treo, mẫu dot-2655/2664) và trọng tâm là quản
 * trị focus — mở thêm focus ô đầu, mở sửa/xác-nhận-xóa focus
 * tiêu đề/panel (aria-labelledby/describedby), Hủy/lưu/xóa
 * trả focus nút mở (fallback nút Thêm/Tạo mới khi dòng biến
 * mất; lưu chỉ trả khi focus đang trong panel, không cướp
 * focus thao tác khác — mẫu dot-2667), wizard đổi bước focus
 * nút bước đối diện + announcer bước, gán người dùng giữ
 * focus ở nút mở (disclosure dưới lưới) + announcer, Hủy
 * panel gán trả focus nút mở dòng. Xóa inline Role focus nút
 * Hủy xóa (mặc định an toàn, không focus nút phá hủy).
 * Không đổi nhãn/flow/nghiệp vụ/API/payload.
 * Residual: Antibiotic lỗi chọn-nhóm (6 điểm) chỉ banner
 * role="alert" chưa gắn field/focus (dot-2685 nêu), Shell
 * aside (parent), registry live docs/x21-live-coverage.md
 * vẫn 0/136 — sửa tĩnh không tính lượt live, X-21 PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const antibiotic = () =>
  read('src/app/du-lieu-co-ban/loai-khang-sinh/AntibioticTypeClient.tsx');
const role = () => read('src/app/to-chuc/vai-tro/RoleClient.tsx');
const roleUsers = () => read('src/app/to-chuc/vai-tro/RoleUsersPanel.tsx');

describe('dot-2692 X-21 AntibioticType disclosure', () => {
  it('6 nút mở 2 cấp có id + aria-expanded/controls có điều kiện tới panel form/xóa', () => {
    const src = antibiotic();
    for (const id of [
      'antibiotic-create-1-btn',
      'antibiotic-edit-1-btn',
      'antibiotic-delete-1-btn',
      'antibiotic-create-2-btn',
      'antibiotic-edit-2-btn',
      'antibiotic-delete-2-btn',
    ]) {
      expect(src).toContain(`id="${id}"`);
    }
    expect(src).toContain("id=\"antibiotic-form-panel\"");
    expect(src).toContain("id=\"antibiotic-delete-panel\"");
    expect(src).toContain(
      "aria-expanded={form !== null && !form.keyValue && form.level === '1'}",
    );
    expect(src).toContain(
      "aria-expanded={form !== null && !!form.keyValue && form.level === '2'}",
    );
    expect(src).toContain(
      "aria-expanded={confirmDelete?.typelevel === '1'}",
    );
    // controls chỉ khi panel mounted — không IDREF treo.
    expect(src).toContain("? 'antibiotic-form-panel'");
    expect(src).not.toContain('aria-controls="antibiotic-form-panel"');
    expect(src).not.toContain('aria-controls="antibiotic-delete-panel"');
  });

  it('mở sửa focus tiêu đề form, mở xóa focus panel kèm mô tả cảnh báo', () => {
    const src = antibiotic();
    expect(src).toContain('id="antibiotic-form-heading"');
    expect(src).toContain('aria-labelledby="antibiotic-form-heading"');
    expect(src).toContain(
      "document.getElementById('antibiotic-form-heading')?.focus()",
    );
    expect(src).toContain('aria-describedby="antibiotic-delete-warning"');
    expect(src).toContain('id="antibiotic-delete-warning"');
    expect(src).toContain(
      "document.getElementById('antibiotic-delete-panel')?.focus()",
    );
  });

  it('Hủy/lưu/xóa trả focus nút mở (fallback Thêm mới cấp 1), lưu chỉ khi focus trong panel', () => {
    const src = antibiotic();
    expect(src).toContain(
      'const panelOpenerRef = useRef<string | null>(null);',
    );
    expect(src).toContain('function returnFocusToOpener()');
    expect(src).toContain(
      "document.getElementById('antibiotic-create-1-btn')",
    );
    expect(src).toContain('function closeForm()');
    expect(src).toContain('function closeDelete()');
    expect(src).toContain("closest('#antibiotic-form-panel')");
    expect(src).toContain("closest('#antibiotic-delete-panel')");
    // dblclick dòng sửa cũng ghi opener nút Sửa của cấp đó.
    expect(src).toContain(
      "`antibiotic-edit-${row.typelevel}-btn`",
    );
  });

  it('announcer sr-only thường trực báo mở form/xác nhận xóa, giữ announcer chọn nhóm dot-2661', () => {
    const src = antibiotic();
    expect(src).toContain('Đã mở biểu mẫu');
    expect(src).toContain('Đã mở xác nhận xóa phân loại kháng sinh');
    expect(src).toContain('Đã chọn nhóm lớn');
    expect(src.match(/role="status" className="sr-only"/g)).toHaveLength(2);
  });
});

describe('dot-2692 X-21 Role disclosure', () => {
  it('Tạo mới/Sửa/Gán/Xóa dòng có id + aria-expanded/controls có điều kiện', () => {
    const src = role();
    expect(src).toContain('id="role-create-btn"');
    expect(src).toContain('id={`role-edit-btn-${rowIdx}`}');
    expect(src).toContain('id={`role-assign-btn-${rowIdx}`}');
    expect(src).toContain('id={`role-delete-btn-${rowIdx}`}');
    expect(src).toContain('id="role-form-panel"');
    expect(src).toContain(
      'aria-expanded={form !== null && !form.keyValue}',
    );
    expect(src).toContain('aria-expanded={form?.keyValue === row.Id}');
    expect(src).toContain('aria-expanded={assignRole?.Id === row.Id}');
    expect(src).toContain(
      "assignRole?.Id === row.Id ? 'role-users-panel' : undefined",
    );
    expect(src).toContain('aria-expanded={confirmDeleteId === row.Id}');
    expect(src).not.toContain('aria-controls="role-form-panel"');
    expect(src).not.toContain('aria-controls="role-users-panel"');
  });

  it('panel gán người dùng có id đích controls + Hủy trả focus nút mở dòng', () => {
    expect(roleUsers()).toContain('id="role-users-panel"');
    const src = role();
    expect(src).toContain(
      'const assignOpenerRef = useRef<string | null>(null);',
    );
    expect(src).toContain('function closeAssign()');
    expect(src).toContain('onClose={closeAssign}');
  });

  it('mở tạo focus ô Tên, mở sửa focus tiêu đề, Hủy/lưu trả focus nút mở (fallback Tạo mới)', () => {
    const src = role();
    expect(src).toContain('id="role-form-heading"');
    expect(src).toContain('aria-labelledby="role-form-heading"');
    expect(src).toContain(
      "document.getElementById('role-form-heading')?.focus()",
    );
    expect(src).toContain(
      'const formOpenerRef = useRef<string | null>(null);',
    );
    expect(src).toContain('function closeForm()');
    expect(src).toContain("closest('#role-form-panel')");
    expect(src).toContain("document.getElementById('role-create-btn')");
  });

  it('wizard đổi bước focus nút đối diện + announcer bước/panel; xóa inline focus Hủy xóa rồi trả focus nút Xóa', () => {
    const src = role();
    expect(src).toContain('id="role-step-next-btn"');
    expect(src).toContain('id="role-step-prev-btn"');
    expect(src).toContain(
      "document.getElementById('role-step-prev-btn')?.focus()",
    );
    expect(src).toContain(
      "document.getElementById('role-step-next-btn')?.focus()",
    );
    expect(src).toContain('id={`role-cancel-delete-btn-${rowIdx}`}');
    expect(src).toContain('function openConfirmDelete(');
    expect(src).toContain('function cancelConfirmDelete(');
    expect(src).toContain('Đã mở biểu mẫu');
    expect(src).toContain('Đã mở panel gán người dùng');
    expect(src).toContain('role="status" className="sr-only"');
  });
});
