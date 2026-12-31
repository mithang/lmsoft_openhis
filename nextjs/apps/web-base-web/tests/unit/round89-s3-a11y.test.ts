import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 89 slice S3 web-base-web — ô chọn (select) còn sót dùng
 * outline-none + ring box-shadow/border khi focus: mà chưa có
 * viền focus: ở forced-colors.
 *
 * Quy trình 6 bước: Planning (rà src theo lớp khuyết
 * focus/forced-colors Highlight-GrayText/aria/sr-only/đích chạm
 * 44px/trả tiêu điểm; các lớp đó đã phủ rộng vòng 51–88, nút
 * ring focus đóng ở vòng 88 — còn sót cụm ô chọn: ô chọn dạng
 * bào chế FormulationUsageLink, ô chọn khoa/số dòng UsersClient,
 * ô chọn ứng dụng AppOrgAuthClient, ô chọn điều kiện
 * ServerPagedBrowse; ô chọn của lưới CRUD dùng chung
 * inputCls với ô nhập chữ và guard vòng 88 ghim số chuỗi
 * viền của tệp đó nên để lại residual, không nới guard cũ
 * ngoài phạm vi slice này) → Review
 * (mẫu đã chốt vòng 67/82/88 S3: ring là box-shadow bị
 * forced-colors gỡ mất, màu border bị ép về màu hệ thống như ô
 * chưa focus, focus-visible không khớp khi tiêu điểm đến bằng
 * chuột hoặc được trả về bằng mã sau tải lại/thử lại — các ô
 * chọn trên đều là đích trả tiêu điểm chương trình
 * (selectRef/deptSelectRef/pageSizeSelectRef) và ô chọn không
 * có con trỏ soạn thảo như ô nhập chữ để lộ vị trí; phải có đủ
 * bộ bốn lớp focus:forced-colors:!outline… Highlight thắng
 * outline-none) → Development (test đỏ trước) → Testing
 * (targeted + hồi quy a11y liên quan + tsc nếu RAM đủ) →
 * Review (diff chỉ 4 tệp hiển thị + test, thêm lớp ở cuối
 * chuỗi lớp cũ đã ghim, không Shell.tsx/globals.css, giữ
 * nguyên dữ liệu/aria/data-testid/đích chạm 44px và giao diện
 * thường; riêng ô chọn dạng bào chế còn thiếu cả ring focus:
 * và viền focus-visible Highlight như các ô chọn khác nên bổ
 * sung cùng chuẩn) → Publishing (1 commit branch slice,
 * không merge/push).
 *
 * Khuyết thật: ở Windows High Contrast/forced-colors, người
 * dùng bấm chuột vào các ô chọn này (hoặc tiêu điểm được trả
 * về ô chọn sau khi tải lại danh sách khoa/ứng dụng, thử lại
 * liên hệ dạng bào chế) thì không thấy viền tiêu điểm đâu cả
 * — ring box-shadow bị hệ thống gỡ, outline bị tắt tường
 * minh, border bị ép màu hệ thống, còn viền focus-visible
 * Highlight chỉ hiện khi điều hướng bằng bàn phím.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca),
 * Windows High Contrast thật hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const formulation = read('src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx');
const users = read('src/app/quan-tri/nguoi-dung/UsersClient.tsx');
const appOrgAuth = read('src/components/AppOrgAuthClient.tsx');
const serverPaged = read('src/components/ServerPagedBrowse.tsx');

const count = (src: string, needle: string) => src.split(needle).length - 1;

// Bộ bốn lớp viền hệ thống vòng 67/82/88: kiểu/độ dày/lệch/màu
// Highlight, kèm ! thắng outline-none ở forced-colors.
const FC_FOCUS_CLS =
  'focus:forced-colors:!outline focus:forced-colors:!outline-2 ' +
  'focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]';

describe('vòng 89 S3 — ô chọn có viền Highlight ở forced-colors khi focus bằng chuột/trả tiêu điểm', () => {
  it('FormulationUsageLink: ô chọn dạng bào chế đủ ring focus, viền focus-visible Highlight và bộ viền focus forced-colors', () => {
    expect(formulation).toContain(
      'focus:border-[#003087] focus:ring-2 focus:ring-[#003087] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087] focus-visible:forced-colors:outline-[Highlight] ' +
        FC_FOCUS_CLS,
    );
    // 2 hộp lỗi/rỗng cũ (3 chuỗi) + ô chọn.
    expect(count(formulation, FC_FOCUS_CLS)).toBe(4);
  });

  it('UsersClient: chuỗi lớp ô tìm kiếm + ô chọn khoa + ô chọn số dòng đều có bộ viền focus forced-colors', () => {
    // 2 chuỗi cũ + 3 chuỗi ô tìm kiếm/ô chọn.
    expect(count(users, FC_FOCUS_CLS)).toBe(5);
  });

  it('AppOrgAuthClient: ô chọn ứng dụng có bộ viền focus forced-colors', () => {
    // 6 chuỗi cũ + ô chọn ứng dụng; vòng 90 S3 cập nhật pin
    // +1 chuỗi viền ô tìm kiếm cơ sở.
    expect(count(appOrgAuth, FC_FOCUS_CLS)).toBe(8);
  });

  it('ServerPagedBrowse: ô chọn điều kiện có bộ viền focus forced-colors', () => {
    // Vòng 90 S3 cập nhật pin: +1 chuỗi viền ô chữ/ngày điều kiện.
    expect(count(serverPaged, FC_FOCUS_CLS)).toBe(2);
  });

});
