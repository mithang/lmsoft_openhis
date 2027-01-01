import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 59 — S2 UI mẫu 3 (trắng/xám, một xanh #003087, menu
 * ngang, không sidebar), nền 529b468d1.
 * Residual vòng 53–58: StaffByDuty (Họ tên/Mã nhân viên/Khoa) còn
 * ghép fmt() trần và SsoAdminGrids (nhật ký hệ thống + vai trò)
 * còn ghép text() trần — giá trị rỗng/toàn khoảng trắng/sai kiểu
 * hiện "—", giá trị thật đệm khoảng trắng (cột char) lọt nguyên
 * văn chưa trim. Nay mọi ô qua nameLabel(): trim đệm, rỗng hiện
 * fallback tiếng Việt có dấu "(không rõ …)"; mã trạng thái vai
 * trò lạ vẫn giữ nguyên mã đã trim, không đổi API/dữ liệu thật.
 * Ô Thời gian nhật ký qua formatCellValue (không phải fmt/text
 * trần) giữ nguyên.
 * Assertion cũ cần parent cập nhật: mrqc-r50-s2-ui ghim
 * cellValueNode(fmt(r.StaffName)) + cellValueNode(fmt(r.StaffGh));
 * mrqc-r27-s3-a11y ghim cellValueNode(text(r.account)) +
 * cellValueNode(text(r.name)); dot1876-mrqc-residual ghim nhánh
 * cuối ": text(r.zt)" của cột Trạng thái vai trò.
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const staff = read('src/components/StaffByDuty.tsx');
const sso = read('src/components/SsoAdminGrids.tsx');

describe('MRQC r59 S2 — StaffByDuty + SsoAdminGrids hết fmt()/text() trần', () => {
  it('StaffByDuty: Họ tên/Mã nhân viên/Khoa fallback có dấu, trim đệm', () => {
    expect(staff).toContain(
      "{ key: 'name', header: 'Họ tên', render: (r: Row) => cellValueNode(nameLabel(r.StaffName, '(không rõ họ tên)')) }",
    );
    expect(staff).toContain(
      "{ key: 'gh', header: 'Mã nhân viên', render: (r: Row) => cellValueNode(nameLabel(r.StaffGh, '(không rõ mã nhân viên)')) }",
    );
    expect(staff).toContain(
      "{ key: 'dept', header: 'Khoa', render: (r: Row) => cellValueNode(nameLabel(firstNonBlank(r.ksmc, r.ks), '(không rõ khoa)')) }",
    );
    expect(staff).not.toContain('cellValueNode(fmt(');
  });

  it('SsoAdminGrids nhật ký: tài khoản/họ tên/mô-đun/loại/IP/mô tả fallback có dấu, trim đệm', () => {
    for (const cell of [
      "{ key: 'account', header: 'Tài khoản', render: (r: SysLogRow) => cellValueNode(nameLabel(r.account, '(không rõ tài khoản)')) }",
      "{ key: 'nickName', header: 'Họ tên', render: (r: SysLogRow) => cellValueNode(nameLabel(r.nickName, '(không rõ họ tên)')) }",
      "{ key: 'moduleName', header: 'Mô-đun', render: (r: SysLogRow) => cellValueNode(nameLabel(r.moduleName, '(không rõ mô-đun)')) }",
      "{ key: 'type', header: 'Loại', render: (r: SysLogRow) => cellValueNode(nameLabel(r.type, '(không rõ loại)')) }",
      "{ key: 'ip', header: 'Địa chỉ IP', render: (r: SysLogRow) => cellValueNode(nameLabel(r.ipAddress, '(không rõ địa chỉ IP)')) }",
      "{ key: 'desc', header: 'Mô tả', render: (r: SysLogRow) => cellValueNode(nameLabel(r.description, '(không rõ mô tả)')) }",
    ]) {
      expect(sso).toContain(cell);
    }
    expect(sso).not.toContain('cellValueNode(text(r.');
  });

  it('SsoAdminGrids nhật ký: Kết quả không rõ true/false hiện fallback thay "—" trần', () => {
    expect(sso).toContain(
      "{ key: 'result', header: 'Kết quả', render: (r: SysLogRow) => cellValueNode(r.result === true ? 'Thành công' : r.result === false ? 'Thất bại' : '(không rõ kết quả)') }",
    );
  });

  it('SsoAdminGrids vai trò: tên/mã/mô tả/thứ tự fallback có dấu; trạng thái mã lạ giữ mã đã trim', () => {
    for (const cell of [
      "{ key: 'name', header: 'Tên vai trò', render: (r: RoleRow) => cellValueNode(nameLabel(r.name, '(không rõ tên vai trò)')) }",
      "{ key: 'code', header: 'Mã', render: (r: RoleRow) => cellValueNode(nameLabel(r.code, '(không rõ mã vai trò)')) }",
      "{ key: 'desc', header: 'Mô tả', render: (r: RoleRow) => cellValueNode(nameLabel(r.description, '(không rõ mô tả)')) }",
      "{ key: 'px', header: 'Thứ tự', render: (r: RoleRow) => cellValueNode(nameLabel(r.px, '(không rõ thứ tự)')) }",
      ": nameLabel(r.zt, '(không rõ trạng thái)')",
    ]) {
      expect(sso).toContain(cell);
    }
    expect(sso).not.toContain(': text(r.zt)');
  });

  it('nameLabel hai component: rỗng/sai kiểu (fmt/text trả "—") thành fallback, thật thì trim', () => {
    expect(staff).toContain(
      "function nameLabel(v: unknown, fallback: string): string {\n  const text = fmt(v);\n  return text === '—' ? fallback : text.trim();\n}",
    );
    expect(sso).toContain(
      "function nameLabel(v: unknown, fallback: string): string {\n  const value = text(v);\n  return value === '—' ? fallback : value.trim();\n}",
    );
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
