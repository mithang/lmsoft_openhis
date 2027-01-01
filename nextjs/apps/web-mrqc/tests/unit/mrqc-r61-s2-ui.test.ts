import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 61 — S2 UI mẫu 3 (trắng/xám, một xanh #003087, menu
 * ngang, không sidebar), nền 6f60060a5.
 * Residual vòng 60: DonXinClient (Số đơn/Khoa đăng ký/Số giường/
 * Họ tên/Bác sĩ đăng ký/Tên hồ sơ đăng ký/Lý do đăng ký/Người phê
 * duyệt + nhánh mã lạ Loại đơn/Trạng thái) và PatientSearch (Họ
 * tên/Số nhập viện/Số giường/Khoa) còn ghép cellValueNode(fmt())
 * trần — giá trị rỗng/toàn khoảng trắng/sai kiểu hiện "—", giá trị
 * thật đệm khoảng trắng (cột char) lọt nguyên văn chưa trim. Nay
 * mọi ô qua nameLabel(): trim đệm, rỗng hiện fallback tiếng Việt
 * có dấu "(không rõ …)"; mã loại đơn/trạng thái lạ vẫn giữ nguyên
 * mã đã trim, không đổi API/dữ liệu thật. Cột ngày giữ
 * formatCellValue (cellValueNode đã có chữ sr-only cho "—").
 * Assertion cũ cần parent cập nhật: mrqc-r48-s2-ui ghim các chuỗi
 * cellValueNode(fmt(...)) của DonXinClient (kể cả nhánh
 * applyTypeLabel/applyStatusLabel ?? fmt(...)); mrqc-r50-s2-ui
 * ghim cellValueNode(fmt(r.Xm/Zyh/firstNonBlank Bed/Dept)) của
 * PatientSearch; mrqc-r3-s2-clients-data-ui ghim
 * applyStatusLabel(r.ApplyStatus) ?? fmt(r.ApplyStatus) và
 * applyTypeLabel(r.ApplyType) ?? fmt(r.ApplyType).
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const donXin = read('src/components/DonXinClient.tsx');
const patient = read('src/components/PatientSearch.tsx');

describe('MRQC r61 S2 — DonXinClient + PatientSearch hết fmt() trần ở ô bảng', () => {
  it('DonXinClient: số đơn/khoa/giường/họ tên/bác sĩ/hồ sơ fallback có dấu, trim đệm', () => {
    for (const cell of [
      "{ key: 'id', header: 'Số đơn', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(r.Id, '(không rõ số đơn)'))}</span> }",
      "{ key: 'dept', header: 'Khoa đăng ký', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(firstNonBlank(r.ApplyDeptName, r.ApplyDept), '(không rõ khoa đăng ký)'))}</span> }",
      "{ key: 'bed', header: 'Số giường', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(r.Bed, '(không rõ số giường)'))}</span> }",
      "{ key: 'name', header: 'Họ tên', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(r.PatName, '(không rõ họ tên)'))}</span> }",
      "{ key: 'doctor', header: 'Bác sĩ đăng ký', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(firstNonBlank(r.ApplyDoctorName, r.ApplyDoctor), '(không rõ bác sĩ đăng ký)'))}</span> }",
      "{ key: 'medical', header: 'Tên hồ sơ đăng ký', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(r.MedicalName, '(không rõ tên hồ sơ đăng ký)'))}</span> }",
      "{ key: 'reason', header: 'Lý do đăng ký', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(r.ApplyReason, '(không rõ lý do đăng ký)'))}</span> }",
      "{ key: 'approver', header: 'Người phê duyệt', render: (r: Row) => <span className=\"break-words [overflow-wrap:anywhere]\">{cellValueNode(nameLabel(firstNonBlank(r.ApproverName, r.Approver), '(không rõ người phê duyệt)'))}</span> }",
    ]) {
      expect(donXin).toContain(cell);
    }
    expect(donXin).not.toContain('cellValueNode(fmt(');
  });

  it('DonXinClient: loại đơn/trạng thái mã lạ giữ mã đã trim, rỗng hiện fallback thay "—" trần', () => {
    expect(donXin).toContain(
      "cellValueNode(applyTypeLabel(r.ApplyType) ?? nameLabel(r.ApplyType, '(không rõ loại đơn)'))",
    );
    expect(donXin).toContain(
      "cellValueNode(applyStatusLabel(r.ApplyStatus) ?? nameLabel(r.ApplyStatus, '(không rõ trạng thái)'))",
    );
    expect(donXin).not.toContain('?? fmt(');
  });

  it('PatientSearch: họ tên/số nhập viện/giường/khoa fallback có dấu, trim đệm', () => {
    for (const cell of [
      "{ key: 'name', header: 'Họ tên', render: (r: Row) => cellValueNode(nameLabel(r.Xm, '(không rõ họ tên)')) }",
      "{ key: 'zyh', header: 'Số nhập viện', render: (r: Row) => cellValueNode(nameLabel(r.Zyh, '(không rõ số nhập viện)')) }",
      "{ key: 'bed', header: 'Số giường', render: (r: Row) => cellValueNode(nameLabel(firstNonBlank(r.BedName, r.BedCode), '(không rõ số giường)')) }",
      "{ key: 'dept', header: 'Khoa', render: (r: Row) => cellValueNode(nameLabel(firstNonBlank(r.DeptName, r.DeptCode), '(không rõ khoa)')) }",
    ]) {
      expect(patient).toContain(cell);
    }
    expect(patient).not.toContain('cellValueNode(fmt(');
  });

  it('nameLabel hai component: rỗng/sai kiểu (fmt trả "—") thành fallback, thật thì trim', () => {
    for (const src of [donXin, patient]) {
      expect(src).toContain(
        "function nameLabel(v: unknown, fallback: string): string {\n  const text = fmt(v);\n  return text === '—' ? fallback : text.trim();\n}",
      );
    }
  });

  it('cột ngày giữ formatCellValue + sr-only "Không có dữ liệu" cho ô trống', () => {
    expect(donXin).toContain("cellValueNode(formatCellValue(r.ApplyDate ?? '', 'ApplyDate'))");
    expect(donXin).toContain("cellValueNode(formatCellValue(r.ApprovalDate ?? '', 'ApprovalDate'))");
    expect(patient).toContain("cellValueNode(formatCellValue(r.Ryrq ?? '', 'Ryrq'))");
    for (const src of [donXin, patient]) {
      expect(src).toContain('<span className="sr-only">Không có dữ liệu</span>');
    }
  });

  it('giữ mẫu 3: trắng, một xanh #003087, chống tràn chuỗi liền, không gradient/sidebar', () => {
    for (const src of [donXin, patient]) {
      expect(src).toContain('bg-white');
      expect(src).toContain('#003087');
      expect(src).toContain('[overflow-wrap:anywhere]');
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
      expect(src).not.toContain('<aside');
    }
  });
});
