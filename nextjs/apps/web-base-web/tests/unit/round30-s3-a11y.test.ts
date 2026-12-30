import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 30 slice S3 web-base-web — a11y/form, họ disjoint: trang
 * hệ thống lỗi/không tìm thấy (src/app/error.tsx +
 * src/app/not-found.tsx, lần chạm cuối vòng 15 S5 premium ocean,
 * chưa qua rà a11y riêng; vòng 21–29 đã xử lưới CRUD, phân
 * trang, tab, hộp thoại, panel chọn/cây chọn, nút tải lại/đăng
 * xuất/đăng nhập, biểu mẫu đổi mật khẩu — không chạm hai file
 * này). Tránh Shell.tsx, middleware/CSRF, catalog typed,
 * session, premium S2, docs matrix.
 * Quy trình sáu bước: (1) Planning: rà WCAG 2.2 AA — 1.3.1
 * thông tin/quan hệ (mốc landmark), 2.4.3 thứ tự tiêu điểm,
 * 2.4.6 tiêu đề/nhãn, 4.1.3 thông báo trạng thái, 1.4.3 tương
 * phản, 2.5.8 đích chạm. Lỗi thật tìm được: (a) trang lỗi gắn
 * role="alert" lên thẻ main — vai trò alert ghi đè mốc main
 * ngầm, người dùng trình đọc màn hình mất mốc nội dung chính
 * và cả hai nút hành động nằm trong vùng alert; (b) error
 * boundary thay toàn bộ nội dung khi lỗi nhưng tiêu đề không
 * nhận tiêu điểm (không ref/tabIndex/useEffect), tiêu điểm rơi
 * về đầu trang, người dùng bàn phím không biết trang vừa đổi
 * thành trang lỗi, đoạn hướng dẫn và mã lỗi không gắn
 * aria-describedby vào tiêu đề; (c) trang không tìm thấy: mốc
 * main không có tên (thiếu aria-labelledby tới h1) và đoạn
 * hướng dẫn không gắn với tiêu đề.
 * Senior tự duyệt: bỏ role="alert" khỏi main để trả mốc main,
 * h1 trang lỗi tabIndex={-1} + ref + useEffect đưa tiêu điểm
 * tới tiêu đề mỗi khi error đổi (kể cả thử lại vẫn lỗi), gắn
 * aria-describedby tới đoạn hướng dẫn và đoạn mã lỗi khi có;
 * cả hai trang main aria-labelledby tới h1 có id tường minh.
 * Không đổi logic reset/đường về trang tổng quan/giao diện,
 * không tabIndex dương, đích chạm 48px và tương phản AA giữ
 * nguyên. DOD: test đỏ trước, targeted xanh, tsc phạm vi xanh,
 * tiếng Việt có dấu.
 * (2) Review kế hoạch: 2 file mã + test này + tài liệu vòng,
 * disjoint slice khác vòng 30. (3) Development như trên.
 * (4) Testing: test này + dot-r15-s5-premium-ocean (khóa cũ
 * trang hệ thống) + tsc phạm vi app, không build/login/POST.
 * (5) Review kết quả: đối chiếu mốc main, tiêu điểm, mô tả gắn
 * đúng, không mất khóa cũ. (6) Publishing: parent merge/push,
 * worker chỉ commit trên nhánh dot-r30-baseweb-s3-a11y.
 * Residual trung thực: chưa kiểm bằng trình đọc màn hình thật
 * (NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm live
 * trong slice này; web-checker live của vòng cần xác nhận bằng
 * bàn phím thật: gây lỗi trang rồi kiểm tiêu điểm tới tiêu đề
 * "Đã xảy ra lỗi", Tab tiếp tới nút Thử lại, mốc main còn
 * nguyên; mở địa chỉ không tồn tại kiểm mốc main có tên
 * "Không tìm thấy trang".
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const errorPage = read('src/app/error.tsx');
const notFound = read('src/app/not-found.tsx');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(fg: string, bg: string): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 30 S3: trang lỗi giữ mốc main và đưa tiêu điểm tới tiêu đề', () => {
  it('main không còn role="alert" ghi đè mốc, có tên từ tiêu đề h1', () => {
    expect(errorPage).not.toMatch(/<main[^>]*role=/);
    expect(errorPage).not.toContain('his-system-page');
    expect(errorPage).toContain('<main className="flex min-h-svh w-full max-w-none items-center bg-white px-4 py-6 sm:px-6 lg:px-8" aria-labelledby="trang-loi-tieu-de">');
    expect(errorPage).toContain('id="trang-loi-tieu-de"');
  });

  it('tiêu đề nhận tiêu điểm khi error boundary hiện, kể cả thử lại vẫn lỗi', () => {
    expect(errorPage).toContain("import { useEffect, useRef } from 'react';");
    expect(errorPage).toContain('const headingRef = useRef<HTMLHeadingElement | null>(null);');
    expect(errorPage).toContain('headingRef.current?.focus();');
    expect(errorPage).toContain('}, [error]);');
    expect(errorPage).toContain('ref={headingRef}');
    expect(errorPage).toContain('tabIndex={-1}');
    // Viền tiêu điểm bàn phím vẫn nhìn thấy, theo mẫu các vòng trước.
    expect(errorPage).toContain(
      'focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]',
    );
  });

  it('đoạn hướng dẫn và mã lỗi gắn aria-describedby vào tiêu đề', () => {
    expect(errorPage).toContain('id="trang-loi-mo-ta"');
    expect(errorPage).toContain('id="trang-loi-ma"');
    expect(errorPage).toContain(
      "aria-describedby={error?.digest ? 'trang-loi-mo-ta trang-loi-ma' : 'trang-loi-mo-ta'}",
    );
  });

  it('giữ nguyên logic thử lại, đường về, đích chạm 48px, không tabIndex dương', () => {
    expect(errorPage).toContain('onClick={reset}');
    expect(errorPage).toContain('href="/"');
    expect(errorPage.match(/min-h-\[48px\]/g)).toHaveLength(2);
    expect(errorPage).not.toMatch(/tabIndex=\{[1-9]/);
    expect(errorPage).toContain('Đã xảy ra lỗi');
    expect(errorPage).toContain('Mã lỗi:');
  });
});

describe('vòng 30 S3: trang không tìm thấy có mốc main mang tên tiêu đề', () => {
  it('main aria-labelledby tới h1, hướng dẫn gắn aria-describedby', () => {
    expect(notFound).not.toContain('his-system-page');
    expect(notFound).toContain(
      '<main className="flex min-h-svh w-full max-w-none items-center bg-white px-4 py-6 sm:px-6 lg:px-8" aria-labelledby="khong-tim-thay-tieu-de">',
    );
    expect(notFound).toContain('id="khong-tim-thay-tieu-de"');
    expect(notFound).toContain('aria-describedby="khong-tim-thay-mo-ta"');
    expect(notFound).toContain('id="khong-tim-thay-mo-ta"');
  });

  it('giữ nguyên đường về, đích chạm 48px, không tabIndex dương', () => {
    expect(notFound).toContain('href="/"');
    expect(notFound).toContain('Về trang tổng quan');
    expect(notFound.match(/min-h-\[48px\]/g)).toHaveLength(1);
    expect(notFound).not.toMatch(/tabIndex=\{[1-9]/);
    expect(notFound).toContain('Không tìm thấy trang');
  });
});

describe('vòng 30 S3: tương phản AA của trang hệ thống giữ nguyên', () => {
  it('chữ phụ, nút chính đạt AA; vòng focus đạt 3:1 phi văn bản', () => {
    expect(contrast('42525E', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('768692', 'FFFFFF')).toBeGreaterThanOrEqual(3);
    expect(errorPage).toContain('text-[#42525E]');
    expect(notFound).toContain('text-[#42525E]');
    for (const src of [errorPage, notFound]) {
      expect(src).not.toContain('gradient');
      expect(src).not.toContain('var(--his-ocean-');
      expect(src).not.toContain('#476274');
    }
  });
});
