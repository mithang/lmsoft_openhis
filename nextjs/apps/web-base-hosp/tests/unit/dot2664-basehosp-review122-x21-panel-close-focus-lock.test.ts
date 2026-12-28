import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2664 (review122 X-21, slice2): residual dot-2661 — đóng
 * panel Consult/Report focus rơi về BODY (nút Đóng/Lưu unmount
 * cùng panel, tiền lệ Orgs/SystemApps dot-2655 +
 * UserSelectorDialog dot-2578). Audit tĩnh tại base 7c556ba37
 * cùng họ panel bespoke ngoài BaseCrudClient/Shell:
 * ModuleButtonClient panel form (Hủy/Lưu) + panel ủy quyền
 * (Đóng) cũng mất focus, nút mở ủy quyền/form còn thiếu
 * aria-expanded/aria-controls + announcer; nút dòng Consult
 * ("Phòng khám chuyên gia/thường", mã khoa) lặp mọi dòng
 * không aria-label định danh khoa.
 * Mẫu senior tự approve (APG disclosure: đóng trả focus về
 * nút mở; GOV.UK/NHS status như dot-2655/2658/2661): ghi id
 * nút mở vào ref khi mở từ dòng/nút chính (nút Thử lại trong
 * panel không ghi đè), đóng/hủy/lưu-thành-công trả focus về
 * id đó sau render (requestAnimationFrame, fallback nút chính
 * nếu dòng đã biến mất); chỉ trả focus khi focus đang trong
 * panel sắp unmount (lưu qua runAction Report không cướp
 * focus của thao tác dòng khác). aria-controls chỉ khai khi
 * panel đích đang hiện (IDREF luôn tồn tại), announcer
 * sr-only role="status" thường trực cho panel ModuleButton.
 * Residual: BaseCrudClient 4 panel phụ (emp/qx/dosage/auth)
 * đóng mất focus — component dùng chung nhiều route, vòng
 * riêng; Shell aside region (parent); registry live
 * docs/x21-live-coverage.md vẫn 0/136 — sửa tĩnh không tính
 * lượt live, X-21 giữ PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');

// dot-2964 (review168 slice5): id nut dong Consult doi deptIdx -> dept.code
// (on dinh khi tim khoa luc panel mo, focus ve dung khoa); khoa cu cap nhat.
describe('dot-2664 X-21 panel-close focus return + ModuleButton disclosure', () => {
  it('ConsultClient: id nút dòng + aria-label khoa, đóng/lưu trả focus về nút mở', () => {
    const src = read('src/app/he-thong/tu-van/ConsultClient.tsx');
    expect(src).toContain('const panelOpenerRef = useRef<string | null>(null);');
    expect(src).toContain('function closePanel() {');
    expect(src).toContain('id={`consult-expert-btn-${dept.code}`}');
    expect(src).toContain('id={`consult-normal-btn-${dept.code}`}');
    expect(src).toContain(
      'aria-label={`Tạo phòng khám chuyên gia cho khoa ${dept.name || dept.code}`}',
    );
    expect(src).toContain(
      'aria-label={`Tạo phòng khám thường cho khoa ${dept.name || dept.code}`}',
    );
    expect(src).toContain(
      'aria-label={`Chọn khoa ${dept.name || dept.code} (${dept.code})`}',
    );
    expect(src).toContain('void openExpert(dept, `consult-expert-btn-${dept.code}`)');
    expect(src).toContain('void openNormal(dept, `consult-normal-btn-${dept.code}`)');
    // 2 nút Đóng + 2 lưu thành công đều qua closePanel, không setPanel none trần trong panel
    expect(src.match(/onClick=\{closePanel\}/g)).toHaveLength(2);
    expect(src.match(/closePanel\(\);/g)?.length).toBeGreaterThanOrEqual(2);
    expect(src).not.toContain("onClick={() => setPanel({ kind: 'none' })}");
  });

  it('ReportClient: id nút dòng theo kind, Đóng + lưu trong panel trả focus, không cướp focus dòng khác', () => {
    const src = read('src/app/he-thong/bao-cao/ReportClient.tsx');
    expect(src).toContain('const panelOpenerRef = useRef<string | null>(null);');
    expect(src).toContain('id={`report-main-btn-${rowIdx}`}');
    expect(src).toContain('id={`report-detail-add-btn-${rowIdx}`}');
    expect(src).toContain('id={`report-detail-update-btn-${rowIdx}`}');
    expect(src).toContain("void openPanel({ kind: 'main', row }, `report-main-btn-${rowIdx}`)");
    expect(src).toContain(
      "void openPanel({ kind: 'detail-add', row }, `report-detail-add-btn-${rowIdx}`)",
    );
    expect(src).toContain(
      "void openPanel({ kind: 'detail-update', row }, `report-detail-update-btn-${rowIdx}`)",
    );
    expect(src).toContain('onClick={closePanel}');
    expect(src).not.toContain("onClick={() => void openPanel({ kind: 'none' })}");
    // runAction chỉ trả focus khi focus đang trong panel sắp unmount
    expect(src).toMatch(
      /document\s*\.getElementById\('report-panel'\)\s*\?\.contains\(document\.activeElement\)/,
    );
  });

  it('ModuleButtonClient: form + ủy quyền expanded/controls/announcer, hủy/đóng/lưu trả focus', () => {
    const src = read('src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx');
    expect(src).toContain('id="module-button-create-btn"');
    expect(src).toContain('id={`module-button-edit-btn-${rowIdx}`}');
    expect(src).toContain('id={`module-button-auth-btn-${rowIdx}`}');
    expect(src).toContain('aria-expanded={form !== null && form.keyValue === null}');
    expect(src).toContain('aria-expanded={form?.keyValue === row.id}');
    expect(src).toContain('aria-expanded={authButton?.id === row.id}');
    expect(src).toContain(
      "aria-controls={form !== null && form.keyValue === null ? 'module-button-form-panel' : undefined}",
    );
    expect(src).toContain(
      "aria-controls={form?.keyValue === row.id ? 'module-button-form-panel' : undefined}",
    );
    expect(src).toContain(
      "aria-controls={authButton?.id === row.id ? 'module-button-auth-panel' : undefined}",
    );
    expect(src).toContain('id="module-button-form-panel"');
    expect(src).toContain('id="module-button-auth-panel"');
    expect(src).toMatch(/<p role="status" className="sr-only">\s*\{details/); // dot2852 announcer chi tiet truoc form
    expect(src).toContain('const formOpenerRef = useRef<string | null>(null);');
    expect(src).toContain('const authOpenerRef = useRef<string | null>(null);');
    expect(src).toContain('onClick={closeForm}');
    expect(src).toContain('onClick={closeAuth}');
  });

  it('registry live vẫn trung thực 0/136 (sửa tĩnh không tính lượt)', () => {
    const doc = read('docs/x21-live-coverage.md');
    expect(doc).toContain('0/136');
    expect(doc).toContain('dot-2664');
    const matrix = read('docs/a11y-responsive-matrix.md');
    expect(matrix).toContain('dot-2664');
  });
});
