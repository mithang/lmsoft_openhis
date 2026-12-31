import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 39 slice S5 web-base-web — accessibility + tiếng Việt có
 * dấu, sửa ở component (không đụng globals.css của slice khác).
 * Quy trình sáu bước: (1) Planning: rà toàn bộ src theo WCAG 2.2
 * AA — đích chạm <44px, thiếu label/aria, tương phản thấp, chuỗi
 * hiển thị thiếu dấu/CJK. Kết quả rà: 0 CJK, 0 chuỗi hiển thị
 * thiếu dấu, mọi ô nhập có label/aria-label, mọi nút/liên kết
 * ≥44px; còn các điểm thật sau. (a) Trạng thái aria-disabled làm
 * mờ opacity-50/60: chữ #003087 (hoặc trắng trên nền #003087) pha
 * trên nền trắng chỉ còn tương phản 2,92:1 (50%) / 3,82:1 (60%),
 * dưới AA 4,5:1 cho chữ thường — người thị lực kém không đọc
 * được nút phân trang biên/nút đang bận dù nút vẫn nhận tiêu
 * điểm và đọc được bằng trình đọc màn hình; nâng lên opacity-70
 * (5,08:1, đạt AA) vẫn phân biệt được trạng thái khóa kèm
 * cursor-not-allowed và chữ trạng thái. (b) Chữ 11px ở huy hiệu
 * "Đang xem"/"Cổng quản trị"/số mục, huy hiệu trang chủ và nhãn
 * trục biểu đồ — nâng tối thiểu 12px (text-xs/fontSize 12).
 * (c) Breadcrumb mục đang xem bị truncate cắt mất tên trang dài
 * trên điện thoại, title không thay được chữ nhìn thấy — bỏ
 * truncate, cho xuống dòng break-words. (d) Nhấn Escape đóng
 * danh mục điều hướng khi tiêu điểm đang ở liên kết trong danh
 * mục thì tiêu điểm rơi về body vì phần tử bị ẩn — trả tiêu
 * điểm về summary của danh mục vừa đóng. (e) Liên kết đăng nhập
 * chung mở thẻ mới (target=_blank) không báo trước trong tên
 * truy cập — thêm chữ sr-only "(mở trong thẻ mới)". (f) Hai
 * khung lỗi có aria-label trên div generic (tên bị cấm theo
 * ARIA, trình đọc màn hình bỏ qua) — thêm role="group" để nhãn
 * có hiệu lực khi khung nhận tiêu điểm. (g) Ô số/chỉ-chữ-số/
 * thập phân của lưới CRUD dùng chung chưa khai inputMode nên
 * điện thoại mở bàn phím chữ — khai numeric/decimal đúng loại
 * trường. Senior tự duyệt: chỉ đổi trình bày/ngữ nghĩa truy
 * cập, không đổi API/nghiệp vụ/data-testid/điều kiện khóa.
 * (2) Review kế hoạch: cập nhật tương đương khóa cũ khóa chuỗi
 * opacity-50/60 và text-[11px] (round19-s3b, round25-s4b,
 * round28-s4, round29-s3), không nới điều kiện chặn nào.
 * (3) Development như trên. (4) Testing: test này đỏ trước,
 * xanh sau cùng các khóa cũ đã cập nhật, targeted vitest; không
 * build/login/POST thật trong slice. (5) Review kết quả: đếm
 * lại opacity/text-[11px]/CJK/thiếu dấu toàn src bằng chính
 * test này. (6) Publishing: worker chỉ commit trên nhánh
 * dot-r39-baseweb-s5-a11y, parent merge/push.
 * Residual trung thực: chưa kiểm bằng trình đọc màn hình thật
 * (NVDA/VoiceOver/Orca không có trong VM) và chưa kiểm live;
 * web-checker live của vòng cần xác nhận bằng bàn phím thật:
 * Escape trong danh mục trả tiêu điểm về summary, nút phân
 * trang biên đọc rõ chữ, breadcrumb tên dài xuống dòng không
 * tràn ngang trên điện thoại.
 */

const appRoot = join(__dirname, '..', '..');
const srcRoot = join(appRoot, 'src');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const tsxFiles = walk(srcRoot).filter((f) => f.endsWith('.tsx'));
const tsFiles = walk(srcRoot).filter((f) => f.endsWith('.ts'));
const read = (rel: string) => readFileSync(join(srcRoot, rel), 'utf8');
const allTsx = tsxFiles.map((f) => readFileSync(f, 'utf8')).join('\n');

/** Tương phản chữ #003087 pha opacity trên nền trắng (AA ≥ 4,5). */
function blendedContrast(opacity: number): number {
  const fg = [0, 48, 135].map((c) => Math.round(c * opacity + 255 * (1 - opacity)));
  const linear = fg.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  return 1.05 / (lum + 0.05);
}

describe('vòng 39 S5 a11y — tương phản trạng thái aria-disabled', () => {
  it('opacity-50/60 không đạt AA, opacity-70 đạt AA (căn cứ chọn mức)', () => {
    expect(blendedContrast(0.5)).toBeLessThan(4.5);
    expect(blendedContrast(0.6)).toBeLessThan(4.5);
    expect(blendedContrast(0.7)).toBeGreaterThanOrEqual(4.5);
  });

  it('không còn làm mờ 50/60; vòng 53 S4 chuyển nút khóa sang màu xám tường minh', () => {
    expect(allTsx).not.toContain('aria-disabled:opacity-50');
    expect(allTsx).not.toContain('aria-disabled:opacity-60');
    expect(allTsx).not.toContain('disabled:opacity-60');
    // Vòng 54 S1: đếm đúng hiện tại thay sàn cũ 14 — còn 5 điểm
    // opacity-70 (1 nút đổi mật khẩu, 4 ô tích) và 1 điểm
    // disabled:opacity-70; nút khóa còn lại dùng chữ #425466
    // tường minh, 9 điểm thường và 5 điểm quan trọng.
    expect(allTsx.match(/aria-disabled:opacity-70/g) ?? []).toHaveLength(5);
    expect(allTsx.match(/(?<!aria-)disabled:opacity-70/g) ?? []).toHaveLength(1);
    expect(allTsx.match(/aria-disabled:text-\[#425466\]/g) ?? []).toHaveLength(9);
    expect(allTsx.match(/aria-disabled:!text-\[#425466\]/g) ?? []).toHaveLength(5);
  });
});

describe('vòng 39 S5 a11y — cỡ chữ tối thiểu và breadcrumb', () => {
  it('không còn chữ 11px trong component, nhãn trục biểu đồ 12px', () => {
    expect(allTsx).not.toContain('text-[11px]');
    const chart = read('components/VisitNumChart.tsx');
    expect(chart).not.toContain('fontSize="11"');
    expect(chart.match(/fontSize="12"/g) ?? []).toHaveLength(2);
  });

  it('breadcrumb mục đang xem không truncate, xuống dòng được', () => {
    const shell = read('components/Shell.tsx');
    expect(shell).not.toContain('truncate');
    expect(shell).toContain(
      '<li aria-current="page" title={crumb.label} className="min-w-0 break-words font-semibold text-[#212b32]">',
    );
  });

  it('Escape đóng danh mục thì trả tiêu điểm về summary của nó', () => {
    const shell = read('components/Shell.tsx');
    expect(shell).toContain("event.key !== 'Escape'");
    expect(shell).toContain('(summary as HTMLElement | null)?.focus()');
  });
});

describe('vòng 39 S5 a11y — tên truy cập và vai trò', () => {
  it('liên kết mở thẻ mới báo trước trong tên truy cập', () => {
    const login = read('components/LoginForm.tsx');
    expect(login).toContain('target="_blank"');
    expect(login).toContain('rel="noreferrer"');
    expect(login).toContain('<span className="sr-only"> (mở trong thẻ mới)</span>');
  });

  it('không div generic mang aria-label; hai khung lỗi có role group', () => {
    for (const file of tsxFiles) {
      const text = readFileSync(file, 'utf8');
      for (const m of text.matchAll(/<div\b[^>]*aria-label/g)) {
        expect(m[0], file).toContain('role=');
      }
    }
    expect(read('app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx')).toContain(
      'role="group" aria-label="Lỗi tải liên hệ dạng bào chế – cách dùng"',
    );
    expect(read('app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx')).toContain(
      'role="group" aria-label="Lỗi tải hồ sơ người dùng"',
    );
  });

  it('ô số của lưới CRUD khai inputMode đúng loại trường', () => {
    const crud = read('components/BaseCrudClient.tsx');
    expect(crud).toContain(
      "inputMode={f.digitsOnly ? 'numeric' : f.decimalOnly || f.type === 'number' ? 'decimal' : undefined}",
    );
  });
});

describe('vòng 39 S5 — tiếng Việt có dấu, không CJK', () => {
  it('toàn bộ src không có ký tự CJK', () => {
    const cjk = /[\u3400-\u4dbf\u4e00-\u9fff]/;
    for (const file of [...tsxFiles, ...tsFiles]) {
      expect(readFileSync(file, 'utf8'), file).not.toMatch(cjk);
    }
  });

  it('không chuỗi hiển thị thiếu dấu thường gặp', () => {
    const undiacritized = [
      'Vui long',
      'Khong tim thay',
      'Dang tai du lieu',
      'nguoi dung',
      'mat khau',
      'dang nhap',
      'thong tin',
      'chuc nang',
      'quan tri du lieu',
      'he thong goc',
      'tai khoan',
      'tim kiem',
      'trang thai hieu luc',
      'danh muc',
    ];
    for (const phrase of undiacritized) {
      expect(allTsx, phrase).not.toContain(phrase);
    }
  });
});
