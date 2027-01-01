import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 54 — S2 UI mẫu 3 (trắng, một xanh #003087, menu ngang,
 * không sidebar, content full-screen), nền 94b0401c8.
 * Lỗi UI thật còn sót: PatientSearch (nhóm hồ sơ) còn ghép fmt()
 * trần vào aria-label nút Chọn/Đang chọn, aria-label các link chức
 * năng theo hồ sơ và tiêu đề hồ sơ đang chọn — họ tên/số nhập viện
 * rỗng, toàn khoảng trắng (cột char đệm) hoặc sai kiểu hiện "—"
 * (tiêu đề thành "Hồ sơ — — số nhập viện …"), trình đọc màn hình
 * đọc "gạch ngang" thay vì fallback tiếng Việt có dấu như
 * ChamDiem/HangMuc/DonXin đã dùng ở vòng 53; giá trị thật đệm
 * khoảng trắng cũng lọt nguyên văn vào nhãn/tiêu đề.
 * Assertion cũ cần parent cập nhật (ghép fmt() trần):
 * mrqc-r2-s3-a11y (Chọn hồ sơ ${fmt(r.Xm)}…),
 * mrqc-r8-s3-a11y (cho hồ sơ ${fmt(selected.Xm)}…).
 */

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const patient = read('src/components/PatientSearch.tsx');

describe('MRQC r54 S2 — PatientSearch fallback tiếng Việt có dấu, không gạch trần', () => {
  it('có nameLabel như ChamDiem/HangMuc: gạch trần thành fallback, giá trị thật trim đệm', () => {
    expect(patient).toContain('function nameLabel(v: unknown, fallback: string): string {');
    expect(patient).toContain("return text === '—' ? fallback : text.trim();");
  });

  it('nút Chọn/Đang chọn dùng nameLabel cho họ tên + số nhập viện', () => {
    expect(patient).toContain(
      "aria-label={`${selected === r ? 'Đang chọn' : 'Chọn hồ sơ'} ${nameLabel(r.Xm, '(không rõ họ tên)')}, số nhập viện ${nameLabel(r.Zyh, '(không rõ số nhập viện)')}`}",
    );
    expect(patient).not.toContain("'Chọn hồ sơ'} ${fmt(r.Xm)}");
  });

  it('link chức năng + tiêu đề hồ sơ đang chọn dùng nameLabel cho họ tên', () => {
    expect(patient).toContain(
      "aria-label={`${l.label} cho hồ sơ ${nameLabel(selected.Xm, '(không rõ họ tên)')}, số nhập viện ${zyh}`}",
    );
    expect(patient).toContain("Hồ sơ {nameLabel(selected.Xm, '(không rõ họ tên)')} — số nhập viện {zyh}");
    expect(patient).not.toContain('cho hồ sơ ${fmt(selected.Xm)}');
    expect(patient).not.toContain('Hồ sơ {fmt(selected.Xm)}');
  });

  it('giữ đích chạm 44px + chống tràn chuỗi liền, một xanh #003087, không gradient/sidebar (mẫu 3)', () => {
    expect(patient).toContain('min-h-[44px]');
    expect(patient).toContain('[overflow-wrap:anywhere]');
    expect(patient).toContain('border-[#003087]');
    expect(patient).not.toMatch(/linear-gradient|radial-gradient/);
    expect(patient).not.toContain('<aside');
  });
});
