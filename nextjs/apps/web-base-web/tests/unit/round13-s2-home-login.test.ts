import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Vòng 13 slice 2 — trang chủ / đăng nhập / giới thiệu premium ocean
// xanh biển + trắng, tiếng Việt có dấu. Khóa các khoảng trống thật
// đã đóng trong vòng này, không khóa bố cục cứng nhắc.
const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');
const home = read('src/app/page.tsx');
const loginPage = read('src/app/login/page.tsx');
const about = read('src/app/gioi-thieu/page.tsx');
const loginForm = read('src/components/LoginForm.tsx');
const chart = read('src/components/VisitNumChart.tsx');
const scope = [home, loginPage, about, loginForm, chart];

describe('vòng 13 slice 2 — trang chủ', () => {
  it('tiêu đề 4 mục có vạch nhấn #003087 mẫu 3, đầu trang trắng full màn hình', () => {
    expect(home.match(/border-l-4 border-l-\[#003087\]/g)).toHaveLength(4);
    expect(home).not.toContain('his-home-hero');
    expect(home).toContain('mb-6 w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white');
    expect(home).toContain('hover:border-[#003087]');
    expect(home).not.toContain('bg-gradient');
  });

  it('ô tìm kiếm vòng focus đặc, không ring trong suốt dưới ngưỡng tương phản', () => {
    expect(home).not.toMatch(/focus:ring-\[#003087\]\/\d+/);
    expect(home).toContain('focus:ring-2 focus:ring-[#003087]');
    expect(home).toContain('focus-visible:outline-[#003087]');
  });

  it('đang lọc có nút xóa từ khóa, phân trang là điều hướng có nhãn tiếng Việt có dấu', () => {
    expect(home).toContain('Xóa từ khóa');
    expect(home).toContain('aria-label="Phân trang cách dùng thuốc"');
    // Vòng 43 S1: nhãn trạng thái trang không phải liên kết nên
    // không gắn aria-current; trạng thái đọc qua chữ Trang x/y.
    expect(home).not.toContain('aria-current="page"');
    expect(home).toContain('Trang {formatNumber(currentPage)}/{formatNumber(totalPages)}');
  });
});

describe('vòng 13 slice 2 — đăng nhập', () => {
  it('hiện/ẩn mật khẩu tại chỗ, nhãn tiếng Việt có dấu, đích chạm 44px', () => {
    expect(loginForm).toContain("type={showPassword ? 'text' : 'password'}");
    expect(loginForm).toContain("aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}");
    expect(loginForm).toContain('aria-pressed={showPassword}');
    expect(loginForm).toContain('type="button"');
    expect(loginForm).toContain('min-h-[44px]');
    // Không gửi thêm yêu cầu: chỉ một lời gọi đăng nhập duy nhất.
    expect(loginForm.match(/fetch\('\/api\/auth\/login'/g)).toHaveLength(1);
  });

  it('ô nhập có id/name và nối lỗi bằng aria-describedby/aria-invalid', () => {
    expect(loginForm).toContain('id="ten-dang-nhap"');
    expect(loginForm).toContain('id="mat-khau"');
    expect(loginForm).toContain('id="loi-dang-nhap"');
    // Chỉ trường trống mới aria-invalid, gợi ý luôn được nối kèm lỗi.
    expect(loginForm).toContain("aria-describedby={invalidField === 'username' ? 'goi-y-ten-dang-nhap loi-dang-nhap' : 'goi-y-ten-dang-nhap'}");
    expect(loginForm).toContain("aria-describedby={invalidField === 'password' ? 'goi-y-mat-khau loi-dang-nhap' : 'goi-y-mat-khau'}");
    expect(loginForm.match(/aria-invalid=\{invalidField ===/g)).toHaveLength(2);
  });

  it('trang đăng nhập mẫu 3: thanh trên #003087, ghi chú thẻ trắng viền xám', () => {
    expect(loginPage).not.toContain('his-login-hero');
    expect(loginPage).toContain('w-full max-w-none bg-[#003087] px-4 py-3 shadow-none');
    expect(loginPage).toContain('rounded-sm border border-l-4 border-[#D0D7DE] border-l-[#003087] bg-white px-4 py-3');
    expect(loginPage).toContain('Chỉ tài khoản được cấp quyền');
  });
});

describe('vòng 13 slice 2 — giới thiệu', () => {
  it('đầu trang trắng vạch trên #003087, chấm xanh mục điểm chính, thẻ số thứ tự', () => {
    expect(about).toContain('border-t-4 border-t-[#003087] bg-white');
    expect(about).not.toContain('gradient');
    expect(about).not.toContain('var(--his-ocean-');
    expect(about.match(/h-1\.5 w-1\.5 shrink-0 rounded-full bg-\[#003087\]/g)).toHaveLength(4);
    expect(about).not.toContain('/>>');
    expect(about).toContain('border-t-2 border-t-[#003087] bg-white');
    expect(about).toContain("String(index + 1).padStart(2, '0')");
    expect(about).toContain('border-l-4 border-l-[#003087] bg-white');
  });
});

describe('vòng 13 slice 2 — biểu đồ người khám', () => {
  it('lưới ngang + nhãn trục tung định dạng số, nhãn tháng đầy đủ có dấu', () => {
    expect(chart).toContain('[0, 0.25, 0.5, 0.75, 1].map');
    expect(chart).toContain('formatNumber(Math.round(max * f))');
    expect(chart).toContain('Tháng {m.month}');
    expect(chart).not.toContain('Th{m.month}');
  });

  it('điểm dữ liệu có chú thích tiếng Việt có dấu, chú giải nét đứt khớp đường nội trú', () => {
    expect(chart).toContain('ngoại trú ${formatNumber(m.outpatient)} người, nội trú ${formatNumber(m.inpatient)} người');
    expect(chart).toContain('border-t-[3px] border-dashed border-[#768692]'); // mẫu 3: chú giải nét đứt xám
    expect(chart).toContain('strokeLinejoin="round"');
    expect(chart).toContain('ngoại trú tổng ${formatNumber(data.outpatientTotal)} người');
  });
});

describe('vòng 13 slice 2 — chuẩn chung phạm vi', () => {
  it('không teal/slate/amber, không dấu xung đột hợp nhất trong phạm vi', () => {
    for (const src of scope) {
      expect(src).not.toMatch(/\b(teal|slate|amber|emerald|cyan)-\d/);
      expect(src).not.toMatch(/^(<{7}|={7}|>{7})/m);
    }
  });
});
