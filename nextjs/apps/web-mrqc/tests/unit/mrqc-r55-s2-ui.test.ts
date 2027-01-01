import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 55 — S2 UI mẫu 3 (trắng, một xanh #003087, menu ngang,
 * không sidebar, content full-screen), nền ee9f5d128.
 * Lỗi UI thật còn sót: PatientSearch (nhóm hồ sơ) dòng chi tiết hồ
 * sơ đang chọn còn ghép fmt() trần cho Khoa/Giường/Bác sĩ/Trạng
 * thái bệnh án — rỗng, toàn khoảng trắng (cột char đệm) hoặc sai
 * kiểu hiện "Khoa — · Giường — · Bác sĩ — · Trạng thái bệnh án —",
 * trình đọc màn hình đọc "gạch ngang" thay vì fallback tiếng Việt
 * có dấu như tiêu đề/aria-label đã sửa vòng 54; giá trị thật đệm
 * khoảng trắng cũng lọt nguyên văn. Ô bảng qua cellValueNode đã có
 * sr-only "Không có dữ liệu" nên giữ nguyên.
 * Assertion cũ cần parent cập nhật: không có (không test nào ghim
 * dòng chi tiết fmt() trần này).
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const patient = read('src/components/PatientSearch.tsx');

describe('MRQC r55 S2 — PatientSearch dòng chi tiết fallback tiếng Việt có dấu, không gạch trần', () => {
  it('Khoa + Giường dùng nameLabel với fallback có dấu', () => {
    expect(patient).toContain(
      "Khoa {nameLabel(firstNonBlank(selected.DeptName, selected.DeptCode), '(không rõ khoa)')} · Giường {nameLabel(firstNonBlank(selected.BedName, selected.BedCode), '(không rõ giường)')}",
    );
    expect(patient).not.toContain('Khoa {fmt(');
    expect(patient).not.toContain('Giường {fmt(');
  });

  it('Bác sĩ + Trạng thái bệnh án dùng nameLabel với fallback có dấu', () => {
    expect(patient).toContain(
      "{nameLabel(firstNonBlank(selected.ZYYS, selected.RyysGh), '(không rõ bác sĩ)')} · Trạng thái bệnh án {nameLabel(selected.Bazt, '(không rõ trạng thái)')}",
    );
    expect(patient).not.toContain('fmt(firstNonBlank(selected.ZYYS');
    expect(patient).not.toContain('Trạng thái bệnh án {fmt(selected.Bazt)}');
  });

  it('giữ chống tràn chuỗi liền + một xanh #003087, không gradient/sidebar (mẫu 3)', () => {
    expect(patient).toContain('[overflow-wrap:anywhere]');
    expect(patient).toContain('border-[#003087]');
    expect(patient).not.toMatch(/linear-gradient|radial-gradient/);
    expect(patient).not.toContain('<aside');
  });
});
