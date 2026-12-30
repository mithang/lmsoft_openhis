import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 42 slice S4 web-base-web — khả năng tiếp cận trên các màn
 * trong src/app chưa được rà ở vòng 40 (vòng 40 chỉ rà
 * src/components, trừ Shell.tsx). Quy trình sáu bước:
 * (1) Planning: rà vùng bấm dưới 44px, nhãn/aria, focus và tương
 * phản mẫu 3 (trắng/xanh đậm #003087, nội dung full màn hình)
 * trên các màn cơ sở, lỗi hệ thống, không tìm thấy, từ điển,
 * đăng nhập, đổi mật khẩu và đầu trang danh mục dùng chung. Kết
 * quả rà: vùng bấm đều tối thiểu 44px, chữ thường đạt AA (trắng
 * trên #003087 là 11,85:1; #5A6B76 trên trắng 5,53:1; #42525E
 * trên trắng trên 7:1), nhãn/aria đầy đủ; còn một họ lỗi thật:
 * 12 nút/liên kết/summary chỉ có focus-visible:outline-none (hoặc
 * focus:outline-none) kèm ring (bóng hộp). Ở chế độ forced-colors
 * (Windows High Contrast) bóng bị hệ thống bỏ và outline-none
 * của Tailwind (độ đặc hiệu 0,2,0) thắng quy tắc
 * `html body :focus-visible` outline Highlight trong globals.css
 * (0,1,2), nên tiêu điểm biến mất hoàn toàn — đúng lỗi vòng 40
 * đã sửa trong components nhưng còn sót ở các màn src/app này.
 * Ngoài ra liên kết quay lại của PremiumCatalogHero và ô nhập
 * đổi mật khẩu chỉ có outline-none trơn kèm ring, phải dựa vào
 * quy tắc globals mới có outline ở forced-colors — khai outline
 * tường minh như các ô nhập đăng nhập đã làm. Senior tự duyệt:
 * chỉ đổi trình bày tiêu điểm, không đổi API/nghiệp vụ/
 * data-testid/điều hướng; giữ ring cũ, thêm outline đặc 2px
 * #003087 (tương phản trên trắng 11,85:1, trên #F0F4F5 trên
 * 10:1, vượt ngưỡng phi văn bản 3:1). Riêng summary hướng dẫn
 * trang cơ sở nằm sát mép khung overflow-hidden nên outline
 * lệch vào trong (-2px) để không bị cắt.
 * (2) Review kế hoạch: không khóa cũ nào khóa các chuỗi
 * outline-none ở tám tệp này (đã grep tests/unit); trang chủ
 * src/app/page.tsx còn 13 chỗ cùng họ lỗi, trong đó một chỗ bị
 * khóa cũ dot3390 khóa nguyên chuỗi — ngoài phạm vi slice này
 * (chỉ sửa component liên quan + test round42-s4), ghi residual
 * để parent xử lý cùng khóa cũ. Shell.tsx không đụng theo phân
 * công. (3) Development như trên. (4) Testing: test này đỏ
 * trước, xanh sau, chạy targeted vitest; không build/login/POST
 * thật trong slice. (5) Review kết quả: đếm lại outline-none
 * không kèm outline-2 trong tám tệp bằng chính test này.
 * (6) Publishing: worker chỉ commit trên nhánh
 * dot-r42-baseweb-s4-a11y, parent merge/push.
 * Residual trung thực: chưa kiểm bằng trình đọc màn hình thật
 * hay forced-colors thật (không có trong VM) và chưa kiểm live;
 * web-checker live của vòng cần xác nhận bằng bàn phím thật:
 * Tab qua liên kết cơ sở/nút thử lại/liên kết từ điển/bỏ qua tới
 * biểu mẫu đăng nhập/nút đổi mật khẩu thấy vòng focus rõ, và
 * trang chủ còn 13 chỗ ring-only chờ xử lý cùng khóa dot3390.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const FILES = {
  coSo: 'src/app/co-so/page.tsx',
  error: 'src/app/error.tsx',
  notFound: 'src/app/not-found.tsx',
  tuDien: 'src/app/tu-dien/page.tsx',
  login: 'src/app/login/page.tsx',
  doiMatKhauPage: 'src/app/doi-mat-khau/page.tsx',
  doiMatKhauClient: 'src/app/doi-mat-khau/ChangePasswordClient.tsx',
  catalogHero: 'src/app/du-lieu-co-ban/PremiumCatalogHero.tsx',
} as const;

const sources = Object.fromEntries(
  Object.entries(FILES).map(([key, rel]) => [key, read(rel)]),
) as Record<keyof typeof FILES, string>;

/** Dòng có outline-none theo focus mà không kèm outline đặc 2px. */
function focusOutlineNoneLines(source: string): string[] {
  return source
    .split('\n')
    .filter(
      (line) =>
        /(?:focus|focus-visible):outline-none/.test(line) &&
        !line.includes('focus-visible:outline-2'),
    );
}

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 42 S4 a11y — focus outline đặc ở các màn src/app', () => {
  it('không còn focus/focus-visible:outline-none chỉ kèm ring trong tám tệp', () => {
    for (const [key, source] of Object.entries(sources)) {
      expect(focusOutlineNoneLines(source), key).toEqual([]);
    }
  });

  it('mỗi màn khai đủ outline 2px #003087 cho các control đã sửa', () => {
    const outline2 = 'focus-visible:outline-2';
    const outlineColor = 'focus-visible:outline-[#003087]';
    const count = (source: string, needle: string) =>
      source.split(needle).length - 1;
    // Trang cơ sở: 2 liên kết hero + summary + 2 liên kết hướng dẫn.
    expect(count(sources.coSo, outline2)).toBeGreaterThanOrEqual(5);
    // Trang lỗi: tiêu đề (đã có) + nút thử lại + liên kết về tổng quan.
    expect(count(sources.error, outline2)).toBeGreaterThanOrEqual(3);
    expect(count(sources.notFound, outline2)).toBeGreaterThanOrEqual(1);
    expect(count(sources.tuDien, outline2)).toBeGreaterThanOrEqual(1);
    // Đăng nhập: liên kết bỏ qua tới biểu mẫu.
    expect(count(sources.login, outline2)).toBeGreaterThanOrEqual(1);
    expect(count(sources.doiMatKhauPage, outline2)).toBeGreaterThanOrEqual(1);
    // Đổi mật khẩu: ô nhập dùng chung + nút gửi (+ thông báo đã có).
    expect(count(sources.doiMatKhauClient, outline2)).toBeGreaterThanOrEqual(4);
    // Đầu trang danh mục: liên kết quay lại.
    expect(count(sources.catalogHero, outline2)).toBeGreaterThanOrEqual(1);
    for (const source of Object.values(sources)) {
      expect(count(source, outlineColor)).toBeGreaterThanOrEqual(
        count(source, outline2),
      );
    }
  });

  it('summary hướng dẫn trang cơ sở outline lệch vào trong, không bị khung cắt', () => {
    expect(sources.coSo).toContain(
      'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#003087]',
    );
  });

  it('liên kết quay lại và ô nhập đổi mật khẩu không còn outline-none trơn chỉ kèm ring', () => {
    for (const source of [sources.catalogHero, sources.doiMatKhauClient]) {
      const bare = source
        .split('\n')
        .filter(
          (line) =>
            /(?:^|[\s'"])outline-none(?:[\s'"]|$)/.test(line) &&
            !line.includes('focus-visible:outline-2'),
        );
      expect(bare).toEqual([]);
    }
  });

  it('tương phản mẫu 3 đạt AA cho chữ và ngưỡng phi văn bản cho vòng focus', () => {
    // Chữ trắng trên xanh đậm và chữ phụ trên trắng (AA chữ thường 4,5:1).
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('5A6B76', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('42525E', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    // Outline focus #003087 trên trắng và trên nền xám nhạt (phi văn bản 3:1).
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(3);
    expect(contrast('003087', 'F0F4F5')).toBeGreaterThanOrEqual(3);
  });

  it('control đã sửa giữ vùng bấm tối thiểu 44px', () => {
    expect(sources.coSo).toContain('min-h-[44px]');
    expect(sources.error).toContain('min-h-[48px]');
    expect(sources.notFound).toContain('min-h-[48px]');
    expect(sources.tuDien).toContain('min-h-[44px] min-w-[44px]');
    expect(sources.login).toContain('focus:min-h-[44px]');
    expect(sources.doiMatKhauPage).toContain('min-h-[48px] min-w-[44px]');
    expect(sources.doiMatKhauClient).toContain('min-h-[48px]');
    expect(sources.catalogHero).toContain('min-h-[44px]');
  });
});
