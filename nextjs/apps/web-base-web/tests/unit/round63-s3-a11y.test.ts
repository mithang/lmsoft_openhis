import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 63 slice S3 web-base-web — a11y forced-colors cho họ
 * residual vòng 62: LogoutButton, ClientsDataPanel,
 * DiagnoseLookup (nối tiếp vòng 58 ở src/app, vòng 61 ở
 * BaseCrudClient/phân trang, vòng 62 ở ba biểu mẫu).
 *
 * Khuyết thật: ba nơi này khóa điều khiển bằng aria-disabled
 * và chỉ phân biệt trạng thái khóa bằng màu tác giả
 * (chữ/viền xám #425466/#d0d7de, nền #f0f4f5/#e5e9ec). Ở
 * forced-colors (Windows High Contrast) trình duyệt không tự
 * xám aria-disabled như disabled gốc: màu tác giả bị ép về
 * màu hệ thống của điều khiển đang dùng được (ButtonText),
 * còn quy tắc chung [aria-disabled='true'] trong globals.css
 * thua độ đặc hiệu của lớp Tailwind aria-disabled:text-[...]
 * nên nút đang khóa trông như đang dùng được, chỉ trình đọc
 * màn hình nghe trạng thái. Riêng DiagnoseLookup, lớp khóa
 * dùng !text/!border nên lớp GrayText cũng phải mang dấu !
 * như ServerPagedBrowse/ChargeFeeBrowse vòng 61, nếu không
 * màu tác giả !important vẫn thắng.
 *
 * Nay: nút Đăng xuất và nút phân trang chẩn đoán lấy
 * chữ/viền GrayText hệ thống riêng trong forced-colors; nút
 * Tải lại dữ liệu khởi tạo (nút chính không viền) lấy chữ
 * GrayText. Giao diện thường, điều kiện khóa, guard, đích
 * chạm 44px, tên truy cập, data-testid và nghiệp vụ giữ
 * nguyên. Guard quét tĩnh, không thay kiểm chứng trình đọc
 * màn hình thật (BLOCKED trong VM) hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const logout = read('src/components/LogoutButton.tsx');
const clients = read('src/components/ClientsDataPanel.tsx');
const diagnose = read('src/components/DiagnoseLookup.tsx');

describe('vòng 63 S3 — LogoutButton GrayText khi khóa ở forced-colors', () => {
  it('nút Đăng xuất aria-disabled có chữ và viền GrayText, giữ điều kiện khóa', () => {
    expect(count(logout, 'aria-disabled:forced-colors:text-[GrayText]')).toBe(1);
    expect(count(logout, 'aria-disabled:forced-colors:border-[GrayText]')).toBe(1);
    expect(logout).toContain('aria-disabled={busy}');
    expect(logout).toContain('aria-busy={busy || undefined}');
    expect(logout).toContain('min-h-[44px] min-w-[44px]');
    expect(logout).toContain("busy ? 'Đang đăng xuất…' : 'Đăng xuất'");
  });
});

describe('vòng 63 S3 — ClientsDataPanel GrayText khi khóa ở forced-colors', () => {
  it('nút Tải lại aria-disabled có chữ GrayText, giữ điều kiện khóa và tên truy cập', () => {
    expect(count(clients, 'aria-disabled:forced-colors:text-[GrayText]')).toBe(1);
    expect(clients).toContain('aria-disabled={loading}');
    expect(clients).toContain('aria-busy={loading || undefined}');
    expect(clients).toContain(
      "loading ? 'Đang tải… — dữ liệu khởi tạo phía máy khách' : 'Tải lại dữ liệu khởi tạo phía máy khách'",
    );
    expect(clients).toContain("{loading ? 'Đang tải…' : 'Tải lại'}");
  });
});

describe('vòng 63 S3 — DiagnoseLookup GrayText khi khóa ở forced-colors', () => {
  it('lớp khóa phân trang có chữ/viền GrayText mang dấu ! thắng màu tác giả', () => {
    expect(count(diagnose, 'aria-disabled:forced-colors:!text-[GrayText]')).toBe(1);
    expect(count(diagnose, 'aria-disabled:forced-colors:!border-[GrayText]')).toBe(1);
    expect(diagnose).toContain('aria-disabled={page <= 1}');
    expect(diagnose).toContain('aria-disabled={page >= totalPages}');
    expect(diagnose).toContain('data-testid="chan-doan-prev"');
    expect(diagnose).toContain('data-testid="chan-doan-next"');
    expect(diagnose).toContain('Trang trước');
    expect(diagnose).toContain('Trang sau');
  });
});

describe('vòng 63 S3 — vệ sinh chung của ba tệp đã sửa', () => {
  it('không tệp nào chứa chữ Hán và chú thích tiếng Việt vẫn có dấu', () => {
    for (const src of [logout, clients, diagnose]) {
      expect(src).not.toMatch(/[぀-ヿ㐀-鿿]/);
      expect(src).toContain('Vòng 63 S3 a11y');
    }
  });
});
