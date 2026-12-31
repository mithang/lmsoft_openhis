import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 62 slice S3 web-base-web — a11y forced-colors còn lại
 * trong component biểu mẫu (nối tiếp vòng 58 ở src/app và
 * vòng 61 ở BaseCrudClient/phân trang).
 *
 * Khuyết thật: LoginForm, AppOrgAuthClient (ủy quyền cơ sở) và
 * BaseDot160Tools (tỉ lệ BHYT, xuất Excel nhân viên) khóa điều
 * khiển bằng aria-disabled — và ô nhập bằng readOnly khi busy —
 * chỉ phân biệt trạng thái khóa bằng màu tác giả. Ở
 * forced-colors (Windows High Contrast) màu tác giả bị ép về
 * màu hệ thống của điều khiển đang dùng được và trình duyệt
 * không tự xám aria-disabled/readOnly như disabled gốc, nên
 * nút/ô đang khóa trông như đang dùng được; chỉ trình đọc màn
 * hình nghe trạng thái. Ô chọn ứng dụng còn thiếu cả chữ khóa
 * ở giao diện thường (chỉ đổi nền), nút tải lại trạng thái cũ
 * thiếu viền/nền khóa.
 *
 * Nay: mọi điều khiển khóa của ba biểu mẫu lấy chữ/viền
 * GrayText hệ thống riêng trong forced-colors (ô tích lấy
 * accent GrayText, nhãn ô tích xám theo; ô tích BaseDot160 bỏ
 * mờ opacity trong forced-colors để dấu tích không mờ thêm,
 * nhãn dùng !text thắng lớp has-[:checked] chữ đậm — đã kiểm
 * chứng Tailwind 3 sinh đúng các lớp xếp chồng này). Giao diện
 * thường, đích chạm 44px, tên truy cập khớp chữ hiện, tiêu
 * điểm sau thử lại/hộp thoại, data-testid và nghiệp vụ giữ
 * nguyên. Guard quét tĩnh, không thay kiểm chứng trình đọc màn
 * hình thật (BLOCKED trong VM) hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const login = read('src/components/LoginForm.tsx');
const appOrg = read('src/components/AppOrgAuthClient.tsx');
const dot160 = read('src/components/BaseDot160Tools.tsx');

describe('vòng 62 S3 — LoginForm nút gửi GrayText khi khóa ở forced-colors', () => {
  it('nút gửi aria-disabled có chữ GrayText, giữ nguyên điều kiện khóa và đích chạm', () => {
    expect(count(login, 'aria-disabled:forced-colors:text-[GrayText]')).toBe(1);
    expect(login).toContain('aria-disabled={loading}');
    expect(login).toContain('min-h-[48px] min-w-[44px]');
    expect(login).toContain("loading ? 'Đang đăng nhập…' : 'Đăng nhập'");
    // Tên truy cập nút hiện/ẩn mật khẩu vẫn bắt đầu bằng chữ hiện.
    expect(login).toContain("showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'");
    expect(login).toContain("{showPassword ? 'Ẩn' : 'Hiện'}");
  });
});

describe('vòng 62 S3 — AppOrgAuthClient GrayText cho mọi điều khiển khóa', () => {
  it('ô chọn, hai nút tải lại và ba nút ghi đều có chữ GrayText khi aria-disabled', () => {
    expect(count(appOrg, 'aria-disabled:forced-colors:text-[GrayText]')).toBe(6);
    // Trừ nút Lưu (không viền), năm điều khiển còn lại viền cũng GrayText.
    expect(count(appOrg, 'aria-disabled:forced-colors:border-[GrayText]')).toBe(5);
    expect(count(appOrg, 'aria-disabled:forced-colors:accent-[GrayText]')).toBe(1);
    // Nhãn ô tích cơ sở và mã cơ sở trong nhãn xám theo khi khóa.
    expect(count(appOrg, "${busy || staleAuth ? 'forced-colors:text-[GrayText]' : ''}")).toBe(1);
    expect(count(appOrg, "' forced-colors:text-[GrayText]'")).toBe(1);
  });

  it('ô chọn và nút tải lại trạng thái cũ có chữ/viền khóa ở giao diện thường', () => {
    expect(appOrg).toContain(
      'aria-disabled:bg-[#f0f4f5] aria-disabled:text-[#4c6272] aria-disabled:forced-colors:border-[GrayText]',
    );
    expect(appOrg).toContain(
      'aria-disabled:cursor-not-allowed aria-disabled:border-[#d8dde0] aria-disabled:bg-[#f0f4f5] aria-disabled:text-[#4c6272] aria-disabled:forced-colors:border-[GrayText]',
    );
  });

  it('điều kiện khóa, đích chạm 44px và chữ hiện giữ nguyên', () => {
    expect(appOrg).toContain('aria-disabled={busy || !dirty || staleAuth}');
    expect(appOrg).toContain('aria-disabled={busy || staleAuth}');
    expect(count(appOrg, 'min-h-[44px]')).toBeGreaterThanOrEqual(8);
    for (const label of ['Lưu ủy quyền', 'Ủy quyền tất cả', 'Hủy tất cả', 'Tải lại trạng thái ủy quyền']) {
      expect(appOrg).toContain(label);
    }
  });
});

describe('vòng 62 S3 — BaseDot160Tools GrayText cho nút khóa, ô readOnly và ô tích', () => {
  it('hai lớp nút dùng chung có chữ GrayText, nút phụ có thêm viền GrayText', () => {
    expect(count(dot160, 'aria-disabled:forced-colors:text-[GrayText]')).toBe(2);
    expect(count(dot160, 'aria-disabled:forced-colors:border-[GrayText]')).toBe(1);
  });

  it('ô nhập dùng chung và ô tỉ lệ trong bảng xám khi readOnly ở forced-colors', () => {
    expect(count(dot160, 'read-only:forced-colors:text-[GrayText]')).toBe(2);
    expect(count(dot160, 'read-only:forced-colors:border-[GrayText]')).toBe(2);
    expect(count(dot160, 'readOnly={busy}')).toBeGreaterThanOrEqual(3);
  });

  it('ô tích khóa lấy accent GrayText, bỏ mờ opacity; nhãn xám thắng lớp đã tích', () => {
    expect(count(dot160, 'aria-disabled:forced-colors:accent-[GrayText]')).toBe(2);
    expect(count(dot160, 'aria-disabled:forced-colors:opacity-100')).toBe(2);
    expect(count(dot160, "${busy ? 'forced-colors:!text-[GrayText]' : ''}")).toBe(2);
    expect(count(dot160, 'min-h-[44px] min-w-[44px]')).toBeGreaterThanOrEqual(4);
    for (const label of ['Tải tỉ lệ', 'Lưu tỉ lệ BHYT', 'Chọn tất cả cột', 'Bỏ chọn tất cả']) {
      expect(dot160).toContain(label);
    }
  });
});

describe('vòng 62 S3 — vệ sinh chung của ba tệp đã sửa', () => {
  it('không tệp nào chứa chữ Hán và chú thích tiếng Việt vẫn có dấu', () => {
    for (const src of [login, appOrg, dot160]) {
      expect(src).not.toMatch(/[぀-ヿ㐀-鿿]/);
      expect(src).toContain('Vòng 62 S3 a11y');
    }
  });
});
