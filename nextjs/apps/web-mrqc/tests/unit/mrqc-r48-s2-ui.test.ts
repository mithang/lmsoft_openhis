import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 48 — S2 UI mẫu 3 (một xanh #003087, trắng chủ đạo,
 * không sidebar/gradient), chỉ ChamDiem/HangMuc/DonXin/SysConfig,
 * rà tại nền 319311344. Lỗi UI thật còn sót:
 * - ChamDiem/HangMuc/DonXin: ô bảng rỗng hiện gạch trần "—" —
 *   cellValueNode (gạch cho mắt + "Không có dữ liệu" cho trình
 *   đọc, SysConfig/TinNhan vòng 27) chưa áp cho ba bảng này.
 * - ChamDiem: lỗi Số lỗi/dữ liệu hạng mục nêu mã rỗng là "—";
 *   ô Số lỗi trong bảng thiếu enterKeyHint.
 * - HangMuc: hộp xác nhận xóa + thông báo đã xóa nêu tên/mã rỗng
 *   là "—"; năm ô biểu mẫu lưu thiếu enterKeyHint.
 * - DonXin: summary danh mục thiếu sàn ngang 44px; ul danh mục
 *   thiếu co ngang mobile.
 * - SysConfig: nút chọn cấu hình mã rỗng hiện "—" trần, mã đệm
 *   hiện nguyên đệm; ô Mã/Giá trị thiếu enterKeyHint; biểu mẫu
 *   tìm/lưu + khung cập nhật + khối bọc nút thiếu co ngang.
 * Mẫu 3 giữ nguyên: một xanh #003087, trắng, không gradient.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const cham = read('src/components/ChamDiemClient.tsx');
const hang = read('src/components/HangMucClient.tsx');
const don = read('src/components/DonXinClient.tsx');
const sys = read('src/components/SysConfigClient.tsx');
const count = (src: string, needle: string) => src.split(needle).length - 1;

describe('MRQC r48 S2 — ô bảng rỗng có fallback tiếng Việt có dấu cho trình đọc', () => {
  it('ChamDiem/HangMuc/DonXin có cellValueNode như SysConfig vòng 27', () => {
    for (const src of [cham, hang, don]) {
      expect(src).toContain('function cellValueNode(s: string) {');
      expect(src).toContain('<span className="sr-only">Không có dữ liệu</span>');
      expect(src).not.toContain(
        '<span className="break-words [overflow-wrap:anywhere]">{fmt(',
      );
    }
  });

  it('ChamDiem: bốn cột dữ liệu bọc cellValueNode', () => {
    for (const col of ['Code', 'Name', 'Score', 'Remark']) {
      expect(cham).toContain(`{cellValueNode(fmt(r.${col}))}`);
    }
  });

  it('HangMuc: cột mã/tên/điểm/thứ tự/ghi chú + loại kiểm soát bọc cellValueNode', () => {
    for (const col of ['Code', 'Name', 'Score', 'Px', 'Remark']) {
      expect(hang).toContain(`{cellValueNode(fmt(r.${col}))}`);
    }
    expect(hang).toContain('{cellValueNode(\n                    trimmedCode(r.zklx)');
    expect(hang).toContain(': fmt(r.zklx),\n                  )}');
  });

  it('DonXin: mọi cột dữ liệu/ngày/loại/trạng thái bọc cellValueNode', () => {
    for (const needle of [
      'cellValueNode(fmt(r.Id))',
      'cellValueNode(fmt(firstNonBlank(r.ApplyDeptName, r.ApplyDept)))',
      'cellValueNode(fmt(r.Bed))',
      'cellValueNode(fmt(r.PatName))',
      'cellValueNode(fmt(firstNonBlank(r.ApplyDoctorName, r.ApplyDoctor)))',
      'cellValueNode(fmt(r.MedicalName))',
      'cellValueNode(applyTypeLabel(r.ApplyType) ?? fmt(r.ApplyType))',
      "cellValueNode(formatCellValue(r.ApplyDate ?? '', 'ApplyDate'))",
      'cellValueNode(fmt(r.ApplyReason))',
      'cellValueNode(applyStatusLabel(r.ApplyStatus) ?? fmt(r.ApplyStatus))',
      'cellValueNode(fmt(firstNonBlank(r.ApproverName, r.Approver)))',
      "cellValueNode(formatCellValue(r.ApprovalDate ?? '', 'ApprovalDate'))",
    ]) {
      expect(don).toContain(needle);
    }
  });
});

describe('MRQC r48 S2 — fallback tên/mã rỗng trong lỗi, xác nhận, thông báo', () => {
  it('ChamDiem: lỗi Số lỗi/dữ liệu hạng mục nêu "(không rõ mã hạng mục)"', () => {
    expect(cham).toContain(
      "Trường Số lỗi hạng mục ${nameLabel(bad.Code, '(không rõ mã hạng mục)')} phải là số nguyên từ 0 đến 20",
    );
    expect(cham).toContain(
      "Dữ liệu hạng mục ${nameLabel(badEcho.Code, '(không rõ mã hạng mục)')} không hợp lệ",
    );
    expect(cham).not.toContain('hạng mục ${fmt(bad');
  });

  it('HangMuc: xác nhận xóa + thông báo đã xóa nêu fallback tên/mã', () => {
    expect(hang).toContain(
      "Xóa hạng mục “${nameLabel(row.Name, '(không rõ tên hạng mục)')}” (mã ${nameLabel(row.Code, '(không rõ mã hạng mục)')})?",
    );
    expect(hang).toContain(
      "(hạng mục ${nameLabel(row.Name, '(không rõ tên hạng mục)')})",
    );
    expect(hang).not.toContain('Xóa hạng mục “${fmt(row.Name)}”');
  });

  it('SysConfig: nút chọn cấu hình hiện mã đã trim hoặc fallback có dấu', () => {
    expect(sys).toContain(
      "{trimmedCode(row.Code) || '(không rõ mã cấu hình)'}",
    );
    expect(sys).not.toContain('\n                    {text(row.Code)}\n');
  });
});

describe('MRQC r48 S2 — enterKeyHint cho ô nhập ngoài biểu mẫu tìm kiếm', () => {
  it('ChamDiem: ô Số lỗi trong bảng có enterKeyHint="done"', () => {
    expect(count(cham, 'enterKeyHint="done"')).toBe(1);
    expect(cham).toContain('autoComplete="off" enterKeyHint="done"');
  });

  it('HangMuc: năm ô biểu mẫu lưu có enterKeyHint="done"', () => {
    expect(count(hang, 'enterKeyHint="done"')).toBe(5);
    for (const name of ['Name', 'Bllmbmc', 'Score', 'Px', 'Remark']) {
      expect(hang).toContain(`name="${name}" autoComplete="off" enterKeyHint="done"`);
    }
  });

  it('SysConfig: ô Mã/Giá trị có enterKeyHint="done"', () => {
    expect(count(sys, 'enterKeyHint="done"')).toBe(2);
    expect(sys).toContain('name="code" autoComplete="off" enterKeyHint="done"');
    expect(sys).toContain('name="value" autoComplete="off" enterKeyHint="done"');
  });
});

describe('MRQC r48 S2 — đích chạm 44px + khung co chống tràn mobile', () => {
  it('DonXin: summary sàn ngang 44px, ul danh mục co ngang', () => {
    expect(don).toContain('max-w-full min-w-[44px]">');
    expect(don).toContain('<ul className="min-w-0 max-w-full">');
  });

  it('SysConfig: biểu mẫu tìm/lưu, khung cập nhật, khối bọc nút co ngang', () => {
    expect(sys).toContain(
      'className="mb-3 grid min-w-0 max-w-full grid-cols-1 gap-2 sm:grid-cols-3"',
    );
    expect(sys).toContain(
      '<section className="mt-4 min-w-0 max-w-full rounded-md border border-slate-200 bg-white p-3">',
    );
    expect(sys).toContain(
      'className="mt-2 grid min-w-0 max-w-full grid-cols-1 gap-2 sm:grid-cols-3"',
    );
    expect(count(sys, '<div className="flex min-w-0 max-w-full items-end">')).toBe(2);
  });
});

describe('MRQC r48 S2 — mẫu 3 khóa regression', () => {
  it('một xanh #003087, không sidebar/gradient/text-xs trong bốn file', () => {
    for (const src of [cham, hang, don, sys]) {
      expect(src).toContain('#003087');
      expect(src).not.toContain('<aside');
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
      expect(src).not.toMatch(/\btext-xs\b/);
    }
  });
});
