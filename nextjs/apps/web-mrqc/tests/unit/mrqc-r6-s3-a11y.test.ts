import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * MRQC vòng 6 — S3 tiếp cận (a11y) trong src/components (nền 2941c4430).
 * Khuyết thật còn lại sau vòng 1–5 S3 (44px, focus-visible một xanh
 * #003087, aria-expanded/pressed, role alert/status, forced-colors
 * Highlight ở globals.css đã có nên không lặp lại tại chỗ):
 * (1) Đăng nhập: lỗi đã gắn aria-describedby (vòng 5) nhưng hai ô nhập
 *     không khai aria-invalid nên trình đọc màn hình không báo ô đang
 *     sai khi quay lại ô.
 * (2) Tên truy cập theo dòng còn trùng/thiếu ngữ cảnh: ô kiểm chọn đơn
 *     xin chỉ đọc số đơn (không họ tên/hồ sơ), nút Hủy sửa hạng mục
 *     không nói đang hủy sửa hạng mục nào. (Tên Sửa/Xóa hạng mục thêm
 *     mã và teal thông báo cấu hình bị test vòng 1/4 khóa chuỗi chính
 *     xác ngoài phạm vi slice này — để vòng sau/parent cập nhật test.)
 * (3) Cấu hình hệ thống: lỗi lưu (role alert) không gắn id +
 *     aria-describedby/aria-invalid vào ô Mã/Giá trị; dòng bảng hover
 *     teal ngoài mẫu 3 một xanh.
 * (4) Vùng tabpanel thông báo không nhận focus được (mẫu ARIA tabs:
 *     tabpanel tabIndex=0 khi nội dung đầu vùng không phải điều khiển),
 *     và không có vòng focus-visible một xanh khi nhận focus.
 * (5) Thông báo thành công còn nền/chữ teal (Chấm điểm, Hạng mục,
 *     Tin nhắn) ngoài mẫu 3 trắng + một xanh; role=status giữ.
 * Giữ nguyên nghiệp vụ/payload/điều hướng/testid, tiếng Việt có dấu.
 * Residual: trình đọc màn hình thật (NVDA/VoiceOver/Orca) BLOCKED —
 * không có trong VM; test này chỉ khóa cấu trúc ARIA/focus/44px.
 */

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const comp = (name: string) => read(`src/components/${name}`);

const login = comp('LoginForm.tsx');
const donXin = comp('DonXinClient.tsx');
const hangMuc = comp('HangMucClient.tsx');
const sysConfig = comp('SysConfigClient.tsx');
const noticeTabs = comp('NoticeTabs.tsx');
const chamDiem = comp('ChamDiemClient.tsx');
const tinNhan = comp('TinNhanClient.tsx');

describe('MRQC r6 S3 a11y — components', () => {
  it('đăng nhập: aria-invalid đúng ô trống, không cả hai ô (r10 S3)', () => {
    expect(login).toContain("aria-invalid={fieldError === 'username' ? true : undefined}");
    expect(login).toContain("aria-invalid={fieldError === 'password' ? true : undefined}");
  });

  it('tên truy cập theo dòng: ô kiểm đơn xin đọc họ tên + hồ sơ, Hủy sửa đọc mã hạng mục', () => {
    expect(donXin).toContain(
      'aria-label={`Chọn đơn ${fmt(r.Id)} của ${fmt(r.PatName)}, hồ sơ ${fmt(r.MedicalName)}`}',
    );
    expect(hangMuc).toContain('aria-label={`Hủy sửa hạng mục #${form.Id}`}');
  });

  it('cấu hình hệ thống: lỗi gắn aria-describedby + aria-invalid đúng ô trống (r10 S3), hover dòng hết teal', () => {
    expect(sysConfig).toContain('id="mrqc-sysconfig-error"');
    expect(sysConfig).toContain("aria-describedby={fieldError === 'code' ? 'mrqc-sysconfig-error' : undefined}");
    expect(sysConfig).toContain("aria-describedby={fieldError === 'value' ? 'mrqc-sysconfig-error' : undefined}");
    expect(sysConfig).toContain("aria-invalid={fieldError === 'code' ? true : undefined}");
    expect(sysConfig).toContain("aria-invalid={fieldError === 'value' ? true : undefined}");
    expect(sysConfig).not.toContain('hover:bg-teal-50');
    expect(sysConfig).toContain('hover:bg-slate-100');
  });

  it('thông báo: cả hai tabpanel nhận focus được với vòng focus-visible một xanh', () => {
    expect(noticeTabs.split('tabIndex={0}').length - 1).toBe(2);
    expect(
      noticeTabs.split(
        'className="focus-visible:outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#003087]"',
      ).length - 1,
    ).toBe(2);
  });

  it('thông báo thành công hết teal, về trắng viền một xanh mẫu 3, vẫn role status', () => {
    for (const src of [chamDiem, hangMuc, tinNhan]) {
      expect(src).not.toContain('bg-teal-50');
      expect(src).not.toContain('text-teal-900');
      expect(src).toContain('border border-[#003087] bg-white');
      expect(src).toContain('role="status"');
    }
  });
});
