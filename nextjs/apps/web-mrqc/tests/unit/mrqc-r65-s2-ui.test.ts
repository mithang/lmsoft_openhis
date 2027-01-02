import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 65 — S2 UI mẫu 3 (trắng/xám, một xanh #003087, menu
 * ngang, không sidebar, không gradient/màu mè), nền cb1d0f15a.
 * Residual họ nameLabel vòng 59/64 ở StaffByDuty + SsoAdminGrids:
 * nameLabel chỉ chặn gạch dài "—" nên gạch trần "-" (kể cả đệm
 * khoảng trắng " - ", cột char hệ gốc) hiện nguyên gạch ở Họ tên/
 * Mã nhân viên/Khoa + mọi ô nhật ký/vai trò thay fallback tiếng
 * Việt có dấu — vòng 64 đã chốt "-" là placeholder ở
 * BlockedPanel/OrgSwitchList/HangMucTypes. Thêm hai chỗ cùng họ:
 * - StaffByDuty ô Khoa: tên khoa placeholder "—"/"-" vẫn là
 *   "không trắng" nên firstNonBlank giữ nó và chặn mã khoa thật
 *   ở ks — hiện "(không rõ khoa)" dù có mã; nay bỏ qua placeholder
 *   để hiện mã khoa thật đã trim, cả hai placeholder/rỗng mới
 *   fallback.
 * - SsoAdminGrids ô Thời gian: date đệm/gạch trần (" - ") truthy
 *   nên formatCellValue trả nguyên đệm + gạch trần; nay qua
 *   nameLabel như các ô anh em, rỗng/gạch thành
 *   "(không rõ thời gian)", ngày thật đã định dạng giữ nguyên.
 * Không đổi API/dữ liệu thật; mã trạng thái vai trò lạ giữ mã trim.
 * Assertion cũ cần parent cập nhật: mrqc-r59-s2-ui ghim thân
 * nameLabel hai component dạng chỉ chặn "—" và ô Khoa
 * nameLabel(firstNonBlank(r.ksmc, r.ks), …);
 * dot1960-mrqc-residual ghim 'firstNonBlank(r.ksmc, r.ks)'.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const staff = read('src/components/StaffByDuty.tsx');
const sso = read('src/components/SsoAdminGrids.tsx');

describe('MRQC r65 S2 — StaffByDuty + SsoAdminGrids hết gạch trần "-"', () => {
  it('nameLabel hai component: "-" đệm cũng thành fallback có dấu, thật thì trim', () => {
    expect(staff).toContain(
      "function nameLabel(v: unknown, fallback: string): string {\n  const text = fmt(v).trim();\n  return text === '—' || text === '-' ? fallback : text;\n}",
    );
    expect(sso).toContain(
      "function nameLabel(v: unknown, fallback: string): string {\n  const value = text(v).trim();\n  return value === '—' || value === '-' ? fallback : value;\n}",
    );
  });

  it('StaffByDuty ô Khoa: tên khoa placeholder không chặn mã khoa thật', () => {
    expect(staff).toContain(
      "function deptLabel(r: Row): string {\n  for (const v of [r.ksmc, r.ks]) {\n    const label = nameLabel(v, '');\n    if (label) return label;\n  }\n  return '(không rõ khoa)';\n}",
    );
    expect(staff).toContain(
      "{ key: 'dept', header: 'Khoa', render: (r: Row) => cellValueNode(deptLabel(r)) }",
    );
    expect(staff).not.toContain('firstNonBlank(r.ksmc');
    // Họ tên/Mã nhân viên giữ fallback vòng 59.
    expect(staff).toContain("nameLabel(r.StaffName, '(không rõ họ tên)')");
    expect(staff).toContain("nameLabel(r.StaffGh, '(không rõ mã nhân viên)')");
  });

  it('SsoAdminGrids ô Thời gian: date đệm/gạch trần thành fallback, ngày thật giữ nguyên', () => {
    expect(sso).toContain(
      "{ key: 'date', header: 'Thời gian', render: (r: SysLogRow) => cellValueNode(nameLabel(r.date ? formatCellValue(r.date, 'date') : '—', '(không rõ thời gian)')) }",
    );
    expect(sso).not.toContain("cellValueNode(r.date ? formatCellValue(r.date, 'date') : '—')");
    // Các ô anh em + mã trạng thái lạ giữ nguyên vòng 59.
    expect(sso).toContain("nameLabel(r.account, '(không rõ tài khoản)')");
    expect(sso).toContain(": nameLabel(r.zt, '(không rõ trạng thái)')");
  });

  it('giữ mẫu 3: trắng, một xanh #003087, chống tràn chuỗi liền, không gradient/sidebar', () => {
    for (const src of [staff, sso]) {
      expect(src).toContain('bg-white');
      expect(src).toContain('#003087');
      expect(src).toContain('[overflow-wrap:anywhere]');
      expect(src).not.toMatch(/linear-gradient|radial-gradient/);
      expect(src).not.toContain('<aside');
    }
  });
});
