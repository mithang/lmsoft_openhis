import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 83 slice S3 web-base-web — viền tiêu điểm của các đích
 * nhận tiêu điểm chương trình trong src/app (vùng lỗi/thông báo,
 * tiêu đề panel/trang lỗi, dòng trạng thái trang, khối định
 * danh) ở forced-colors và khi mở bằng chuột.
 *
 * Quy trình 6 bước: Planning (rà mọi .focus()/tabIndex -1 ngoài
 * Shell; vòng 82 chỉ rà src/components và kết luận các đích
 * chương trình ở đó đã đủ bộ bốn lớp forced-colors, nhưng cụm
 * tương đương trong src/app chưa từng được rà — 13 đích trong 7
 * tệp vẫn chỉ có focus:outline-none + viền focus-visible, không
 * ring, không lớp forced-colors nào) → Review (đối chiếu mẫu
 * LoginForm/LogoutButton/AppOrgAuthClient/OceanConfirmDialog
 * vòng 67–82: ring focus: cho giao diện thường + đủ bốn lớp
 * focus:forced-colors:!outline/!outline-2/!outline-offset-2/
 * !outline-[Highlight]; globals.css chỉ phủ :focus-visible nên
 * không cứu tiêu điểm chương trình sau bấm chuột) →
 * Development (test đỏ trước) → Testing (targeted heap768 + hồi
 * quy a11y liên quan + tsc nếu RAM đủ) → Review (diff chỉ 7 tệp
 * src/app + test + docs + guard ghim chuỗi lớp cũ cập nhật theo
 * chuỗi mới, không Shell/globals/src/components/src/lib) →
 * Publishing (1 commit branch slice, không merge/push).
 *
 * Lỗi thật: các đích này nhận tiêu điểm bằng mã sau thao tác
 * chuột (bấm Thử lại/Gửi/phân trang tới biên/chọn chức vụ) hoặc
 * khi trang lỗi thay toàn bộ nội dung — tiêu điểm đó không phải
 * focus-visible nên chỉ nhánh focus: áp dụng: focus:outline-none
 * tắt viền và không có ring nào thay thế, phần tử đang giữ tiêu
 * điểm vô hình ở giao diện thường lẫn forced-colors (ở đó ring
 * box-shadow cũng bị loại bỏ, cần viền Highlight thật). Người
 * dùng bàn phím bấm Tab tiếp từ một vị trí không nhìn thấy.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca), kiểm
 * chứng Windows High Contrast thật hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const FULL_FOCUS =
  'focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 ' +
  'focus:forced-colors:!outline focus:forced-colors:!outline-2 ' +
  'focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight] ' +
  'focus-visible:forced-colors:outline-[Highlight]';

// [tệp, số đích nhận tiêu điểm chương trình phải có đủ bộ lớp]
const TARGETS: Array<[string, number]> = [
  // lỗi + thông báo thành công sau khi gửi
  ['src/app/doi-mat-khau/ChangePasswordClient.tsx', 2],
  // vùng lỗi thử lại + dòng trạng thái trang khi tới biên
  ['src/app/du-lieu-co-ban/CatalogClient.tsx', 2],
  // tiêu đề panel bác sĩ theo chức vụ khi mở/đổi/thử lại
  ['src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx', 1],
  // vùng lỗi + hai nhánh rỗng của liên hệ cách dùng
  ['src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx', 3],
  // tiêu đề trang lỗi khi error boundary thay nội dung
  ['src/app/error.tsx', 1],
  // vùng lỗi thử lại + dòng tổng số sau lọc/phân trang
  ['src/app/quan-tri/nguoi-dung/UsersClient.tsx', 2],
  // vùng lỗi thử lại + khối định danh sau khi tải hồ sơ
  ['src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx', 2],
];

describe('vòng 83 S3 — đích tiêu điểm chương trình src/app có ring + viền Highlight forced-colors', () => {
  it.each(TARGETS)('%s: %i đích đủ bộ lớp tiêu điểm', (rel, expected) => {
    expect(count(read(rel), FULL_FOCUS)).toBe(expected);
  });

  it('tổng 13 đích, không đích nào chỉ đặt màu Highlight cho viền đang none', () => {
    let total = 0;
    for (const [rel] of TARGETS) {
      const src = read(rel);
      total += count(src, FULL_FOCUS);
      expect(count(src, 'focus:forced-colors:!outline-[Highlight]')).toBe(
        count(src, FULL_FOCUS),
      );
    }
    expect(total).toBe(13);
  });

  it('giữ nguyên cơ chế trả tiêu điểm và vai trò live của các đích', () => {
    expect(read(TARGETS[0][0])).toContain('(errorRef.current ?? noticeRef.current)?.focus();');
    expect(read(TARGETS[1][0])).toContain('pageStatusRef.current?.focus();');
    expect(read(TARGETS[2][0])).toContain('headingRef.current?.focus();');
    expect(read(TARGETS[3][0])).toContain('(selectRef.current ?? emptyRef.current)?.focus();');
    expect(read(TARGETS[4][0])).toContain('headingRef.current?.focus();');
    expect(read(TARGETS[5][0])).toContain('countRef.current?.focus();');
    expect(read(TARGETS[6][0])).toContain('identityRef.current?.focus();');
    expect(read(TARGETS[0][0])).toContain('role="alert"');
    expect(read(TARGETS[0][0])).toContain('role="status"');
  });
});
