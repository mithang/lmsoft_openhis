import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2667 (review123 X-21, slice2): residual dot-2664 —
 * BaseCrudClient (component dùng chung nhiều route danh mục)
 * 4 panel phụ emp/qx/dosage/auth + panel form Thêm/Sửa đóng
 * mất focus về BODY, nút mở thiếu aria-expanded/aria-controls,
 * panel là <div> trần không landmark có tên, không announcer
 * khi panel hiện bên dưới bảng (WCAG 4.1.3), nút Đóng lặp
 * không định danh khi nhiều panel cùng mở, đếm đã chọn
 * emp/dosage/auth không aria-live.
 * Mẫu senior tự approve (APG disclosure + GOV.UK/NHS status,
 * tiền lệ dot-2655/2658/2661/2664): id tiền tố useId theo
 * instance (nhiều client cùng trang không trùng), ghi id nút
 * mở vào ref khi mở từ dòng/nút Thêm (Tìm/phân trang trong
 * panel qx không ghi đè), Đóng/Hủy trả focus về nút mở sau
 * render (fallback nút Tìm kiếm luôn hiện khi dòng biến mất
 * do đổi trang/lọc; trang gán quyền không có nút Thêm mới),
 * lưu form thành công chỉ trả focus khi focus đang trong
 * panel (không cướp focus thao tác khác), lưu panel phụ giữ
 * panel mở nên không trả focus. aria-controls chỉ khai khi
 * panel đích đang hiện cho đúng dòng (IDREF luôn tồn tại),
 * panel thành <section aria-labelledby> tiêu đề, announcer
 * sr-only role="status" thường trực liệt kê panel đang mở.
 * Residual: Shell aside region (parent); registry live
 * docs/x21-live-coverage.md vẫn 0/136 — sửa tĩnh không tính
 * lượt live, X-21 giữ PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const src = () => read('src/components/BaseCrudClient.tsx');

describe('dot-2667 X-21 BaseCrudClient panel disclosure + focus return', () => {
  it('nút mở form/panel phụ: id theo instance + expanded/controls đúng dòng', () => {
    const s = src();
    expect(s).toContain('id={`${datalistIdPrefix}-search-btn`}');
    expect(s).toContain('id={`${datalistIdPrefix}-add-btn`}');
    expect(s).toContain('aria-expanded={form !== null && !editingId}');
    expect(s).toContain('id={`${datalistIdPrefix}-edit-btn-${i}`}');
    expect(s).toContain(
      'aria-expanded={form !== null && editingId !== \'\' && editingId === identityText(row[idField])}',
    );
    for (const kind of ['emp', 'dosage', 'qx', 'auth']) {
      expect(s).toContain(`id={\`\${datalistIdPrefix}-${kind}-btn-\${i}\`}`);
      expect(s).toContain(
        `aria-controls={${kind}Row !== null &&`,
      );
    }
    expect(s).toContain('identityText(empRow[idField]) === identityText(row[idField])');
    expect(s).toContain('identityText(dosageRow.jxCode) === identityText(row.jxCode)');
    expect(s).toContain('identityText(qxRow.gh) === identityText(row.gh)');
    expect(s).toContain('identityText(authRow.gh) === identityText(row.gh)');
    // mở từ dòng ghi opener; thao tác trong panel qx không qua openAuthorityGrid
    expect(s).toContain('void openEdit(row, `${datalistIdPrefix}-edit-btn-${i}`)');
    expect(s).toContain('void openEmpowerment(row, `${datalistIdPrefix}-emp-btn-${i}`)');
    expect(s).toContain('void openDosageTree(row, `${datalistIdPrefix}-dosage-btn-${i}`)');
    expect(s).toContain('openAuthorityGrid(row, `${datalistIdPrefix}-qx-btn-${i}`)');
    expect(s).toContain('void openAuthorityAssignment(row, `${datalistIdPrefix}-auth-btn-${i}`)');
  });

  it('panel là section landmark có tên + announcer thường trực', () => {
    const s = src();
    for (const kind of ['emp', 'qx', 'dosage', 'auth', 'form']) {
      expect(s).toContain(`id={\`\${datalistIdPrefix}-${kind}-panel\`}`);
      expect(s).toContain(
        `aria-labelledby={\`\${datalistIdPrefix}-${kind}-panel-title\`}`,
      );
      expect(s).toContain(`id={\`\${datalistIdPrefix}-${kind}-panel-title\`}`);
    }
    expect(s).toMatch(/<p role="status" className="sr-only">/);
    expect(s).toContain('Đang mở panel ủy quyền khoa dược');
    expect(s).toContain('Đang mở panel quyền đã gán');
    expect(s).toContain('Đang mở panel cách dùng liên quan');
    expect(s).toContain('Đang mở panel gán quyền');
    expect(s).toContain('Đang mở biểu mẫu');
  });

  it('đóng/hủy/lưu form trả focus về nút mở, fallback nút Tìm kiếm', () => {
    const s = src();
    expect(s).toContain('const panelOpenerRef = useRef<Record<string, string | null>>({});');
    expect(s).toContain('function returnPanelFocus(kind: string) {');
    expect(s).toContain('document.getElementById(`${datalistIdPrefix}-search-btn`)');
    for (const fn of [
      'closeFormPanel',
      'closeEmpPanel',
      'closeQxPanel',
      'closeDosagePanel',
      'closeAuthPanel',
    ]) {
      expect(s).toContain(`function ${fn}() {`);
      expect(s).toContain(`onClick={${fn}}`);
    }
    // không còn đóng trần trong JSX panel
    expect(s).not.toContain('setEmpRow(null);\n              }}');
    expect(s).not.toContain('setQxRow(null);\n                setQxRows([]);');
    expect(s).not.toContain('setDosageRow(null);\n                setDosageLoaded(false);');
    expect(s).not.toContain('setAuthRow(null);\n                setAuthLoaded(false);');
    // lưu form: chỉ trả focus khi focus đang trong panel sắp unmount
    expect(s).toMatch(
      /getElementById\(`\$\{datalistIdPrefix\}-form-panel`\)\s*\?\.contains\(document\.activeElement\)/,
    );
    expect(s).toContain("if (focusInForm) returnPanelFocus('form');");
  });

  it('nút Đóng/Hủy định danh panel + đếm đã chọn aria-live + rỗng role=status', () => {
    const s = src();
    expect(s).toContain('aria-label={`Đóng panel ủy quyền khoa dược');
    expect(s).toContain('aria-label={`Đóng panel quyền đã gán');
    expect(s).toContain('aria-label={`Đóng panel cách dùng liên quan');
    expect(s).toContain('aria-label={`Đóng panel gán quyền');
    expect(s).toContain('aria-label={`Hủy biểu mẫu');
    expect(s).toContain('Đã chọn {empSelected.length} khoa dược.');
    expect(s).toContain('Đã chọn {dosageSelected.length} cách dùng.');
    expect(s).toContain('Đã chọn {authSelected.length} quyền.');
    expect(s).toContain('<p role="status" className="mt-2 text-sm text-slate-600">Chưa có khoa dược hiệu lực.</p>');
    expect(s).toContain('Chưa có cách dùng hiệu lực.');
    expect(s).toContain('Không có cách dùng khớp từ khóa lọc.');
    expect(s).toContain('Chưa có quyền ủy quyền hiệu lực.');
  });

  it('registry live vẫn trung thực 0/136 (sửa tĩnh không tính lượt)', () => {
    const doc = read('docs/x21-live-coverage.md');
    expect(doc).toContain('0/136');
    expect(doc).toContain('dot-2667');
    const matrix = read('docs/a11y-responsive-matrix.md');
    expect(matrix).toContain('dot-2667');
  });
});
