import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 58 slice S3 web-base-web — a11y trong src/app/** (trang,
 * không components/lib): trạng thái điều khiển ở forced-colors.
 *
 * Khuyết thật: trạng thái chọn/khóa trong src/app chỉ phân biệt
 * bằng màu tác giả (tab đang chọn nền #003087 chữ trắng, nút biên
 * phân trang và nút gửi đổi mật khẩu aria-disabled chữ xám/mờ).
 * Ở forced-colors (Windows High Contrast) nền/chữ tác giả bị ép
 * về màu hệ thống nên tab đang chọn trông giống tab thường, còn
 * aria-disabled không phải disabled gốc nên trình duyệt không tự
 * xám như điều khiển bị khóa — người dùng nhìn màn hình không
 * phân biệt được trạng thái, chỉ trình đọc màn hình nghe được
 * aria-selected/aria-disabled.
 *
 * Nay: tab đang chọn dùng cặp màu hệ thống Highlight/
 * HighlightText kèm gạch chân (dấu hiệu không chỉ màu) và viền
 * tiêu điểm Highlight; 5 nút aria-disabled (phân trang
 * CatalogClient x2, UsersClient x2, gửi đổi mật khẩu x1) lấy
 * chữ/viền GrayText riêng trong forced-colors, nút gửi bỏ mờ
 * opacity để không làm mờ thêm màu hệ thống. Giao diện thường,
 * đích chạm 44px, nhãn tiếng Việt có dấu, data-testid và nghiệp
 * vụ giữ nguyên. Guard quét tĩnh, không thay kiểm chứng trình
 * đọc màn hình thật (BLOCKED trong VM) hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const tabs = read('src/app/du-lieu-co-ban/dang-bao-che/DrugFormulationTabs.tsx');
const catalog = read('src/app/du-lieu-co-ban/CatalogClient.tsx');
const users = read('src/app/quan-tri/nguoi-dung/UsersClient.tsx');
const changePassword = read('src/app/doi-mat-khau/ChangePasswordClient.tsx');

describe('vòng 58 S3 — tab đang chọn phân biệt được ở forced-colors', () => {
  it('tab đang chọn dùng Highlight/HighlightText kèm gạch chân, tab thường không', () => {
    // Nhánh đang chọn: màu hệ thống + gạch chân, vẫn giữ lớp thường cũ.
    expect(tabs).toContain("'border-[#003087] bg-[#003087] text-white shadow-none'");
    expect(tabs).toContain(
      "' forced-colors:border-[Highlight] forced-colors:bg-[Highlight] " +
        'forced-colors:text-[HighlightText] forced-colors:underline ' +
        "forced-colors:underline-offset-4'",
    );
    // Nhánh thường không mang dấu hiệu đang chọn.
    expect(tabs).toContain(
      "'border-[#768692] bg-white text-[#003087] shadow-none hover:bg-[#f0f4f5]'",
    );
    expect(count(tabs, 'forced-colors:bg-[Highlight]')).toBe(1);
    expect(count(tabs, 'forced-colors:underline ')).toBe(1);
  });

  it('viền tiêu điểm tab ép về Highlight ở forced-colors, đích chạm vẫn 44px', () => {
    expect(tabs).toContain('min-h-[44px] min-w-[44px]');
    expect(tabs).toContain('focus-visible:outline-2 focus-visible:outline-offset-2');
    expect(tabs).toContain('focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight]');
    // Ngữ nghĩa tab giữ nguyên cho trình đọc màn hình.
    expect(tabs).toContain('role="tab"');
    expect(tabs).toContain('aria-selected={tab === t.key}');
    expect(tabs).toContain('aria-controls={`panel-dang-bao-che-${t.key}`}');
    expect(tabs).toContain('role="tabpanel"');
  });
});

describe('vòng 58 S3 — nút aria-disabled lấy GrayText ở forced-colors', () => {
  it('phân trang CatalogClient: cả hai nút biên xám hệ thống khi bị khóa', () => {
    expect(count(catalog, 'aria-disabled:forced-colors:text-[GrayText]')).toBe(2);
    expect(count(catalog, 'aria-disabled:forced-colors:border-[GrayText]')).toBe(2);
    // Lớp thường cũ và nhãn tiếng Việt có dấu giữ nguyên.
    expect(count(catalog, 'aria-disabled:bg-[#F0F4F5] aria-disabled:text-[#4c6272]')).toBe(2);
    expect(catalog).toContain('Trang trước — đã ở trang đầu tiên');
    expect(catalog).toContain('Trang sau — đã ở trang cuối cùng');
    expect(count(catalog, 'min-h-[44px] min-w-[44px]')).toBeGreaterThanOrEqual(2);
  });

  it('phân trang UsersClient: cả hai nút biên xám hệ thống khi bị khóa', () => {
    expect(count(users, 'aria-disabled:forced-colors:text-[GrayText]')).toBe(2);
    expect(count(users, 'aria-disabled:forced-colors:border-[GrayText]')).toBe(2);
    expect(count(users, 'aria-disabled:bg-[#F0F4F5] aria-disabled:text-[#5A6B76]')).toBe(2);
    expect(users).toContain('Trang trước — đã ở trang đầu tiên');
    expect(users).toContain('Trang sau — đã ở trang cuối cùng');
  });

  it('nút gửi đổi mật khẩu: GrayText và bỏ mờ opacity ở forced-colors', () => {
    expect(changePassword).toContain(
      'aria-disabled:cursor-not-allowed aria-disabled:opacity-70 ' +
        'aria-disabled:forced-colors:text-[GrayText] ' +
        'aria-disabled:forced-colors:opacity-100',
    );
    expect(count(changePassword, 'aria-disabled:forced-colors:text-[GrayText]')).toBe(1);
    // Trạng thái bận vẫn đọc thành chữ, đích chạm vẫn 48px.
    expect(changePassword).toContain("busy ? 'Đang đổi…' : 'Xác nhận đổi mật khẩu'");
    expect(changePassword).toContain('min-h-[48px]');
  });

  it('không tệp nào còn trạng thái aria-disabled trong src/app thiếu GrayText', () => {
    // 5 nút aria-disabled đã rà: Catalog x2 + Users x2 + đổi mật khẩu x1.
    const total =
      count(catalog, 'aria-disabled:forced-colors:text-[GrayText]') +
      count(users, 'aria-disabled:forced-colors:text-[GrayText]') +
      count(changePassword, 'aria-disabled:forced-colors:text-[GrayText]');
    expect(total).toBe(5);
    for (const src of [tabs, catalog, users, changePassword]) {
      expect(src).not.toMatch(/[぀-ヿ㐀-鿿]/);
    }
  });
});
