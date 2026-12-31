import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 90 slice S3 web-base-web — đóng residual vòng 89: ô chọn
 * của lưới CRUD dùng chung inputCls (BaseCrudClient) chưa có
 * viền focus: ở forced-colors, cùng mọi ô nhập/chọn còn sót
 * trong src/components dùng outline-none + ring box-shadow ở
 * focus: mà chưa có bộ viền hệ thống.
 *
 * Quy trình 6 bước: Planning (ưu tiên residual vòng 89 —
 * inputCls BaseCrudClient phục vụ 3 ô chọn loại từ điển/điều
 * kiện lọc/trường biểu mẫu, guard vòng 88 ghim số chuỗi viền
 * của tệp nên vòng 89 để lại; rà thêm toàn bộ src/components
 * theo lớp khuyết đích focus/ô trống dấu gạch trần: còn 11
 * chuỗi lớp ô nhập/chọn cùng khuyết trong AppOrgAuthClient/
 * BaseDot160Tools (inputCls + ô số tỉ lệ)/ChargeFeeBrowse/
 * ClientsDataPanel/DiagnoseLookup/LoginForm (2 ô)/OrgsClient/
 * ServerPagedBrowse (ô chữ/ngày)/SystemAppsClient, còn dấu
 * gạch ô trống đều đã aria-hidden kèm sr-only "Chưa có…" hoặc
 * qua EmptyCellText — không còn gạch trần; liên kết bỏ qua
 * điều hướng trong Shell.tsx cùng khuyết nhưng ngoài phạm vi
 * slice này, ghi residual cho parent) → Review (mẫu đã chốt
 * vòng 67/82/88/89 S3: ring là box-shadow bị forced-colors gỡ
 * mất, màu border bị ép về màu hệ thống như ô chưa focus,
 * focus-visible không khớp khi tiêu điểm đến bằng chuột hoặc
 * được trả về bằng mã — các ô tìm kiếm là đích trả tiêu điểm
 * sau xóa từ khóa/thử lại, ô đăng nhập nhận tiêu điểm khi lỗi
 * trường, ô chọn không có con trỏ soạn thảo; phải có đủ bộ
 * bốn lớp focus:forced-colors:!outline… Highlight thắng
 * outline-none) → Development (test đỏ trước) → Testing
 * (targeted + hồi quy a11y liên quan + tsc nếu RAM đủ) →
 * Review (diff chỉ 10 tệp src/components + test vòng 90 + cập
 * nhật pin stale vòng 88/89/79 khóa đúng số chuỗi viền đã đổi,
 * ghi rõ tại chỗ; thêm lớp ở cuối chuỗi lớp cũ, không
 * Shell.tsx/globals.css/src/app, giữ nguyên dữ liệu/aria/
 * data-testid/đích chạm 44px và giao diện thường) →
 * Publishing (1 commit branch slice, không merge/push).
 *
 * Khuyết thật: ở Windows High Contrast/forced-colors, người
 * dùng bấm chuột vào các ô này (hoặc tiêu điểm được trả về ô
 * tìm kiếm/ô đăng nhập/ô chọn sau xóa lọc, lỗi trường, tải
 * lại) thì không thấy viền tiêu điểm đâu cả — ring box-shadow
 * bị hệ thống gỡ, outline bị tắt tường minh, border bị ép màu
 * hệ thống, còn viền focus-visible Highlight chỉ hiện khi
 * điều hướng bằng bàn phím.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca),
 * Windows High Contrast thật hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const count = (src: string, needle: string) => src.split(needle).length - 1;

// Bộ bốn lớp viền hệ thống vòng 67/82/88/89: kiểu/độ dày/lệch/
// màu Highlight, kèm ! thắng outline-none ở forced-colors.
const FC_FOCUS_CLS =
  'focus:forced-colors:!outline focus:forced-colors:!outline-2 ' +
  'focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]';

// [tệp, số chuỗi viền focus forced-colors sau vòng 90]
const TARGETS: Array<[string, number]> = [
  // residual vòng 89: 3 chuỗi nút cũ + inputCls dùng chung ô chọn
  ['src/components/BaseCrudClient.tsx', 4],
  // ô tìm kiếm cơ sở/ứng dụng ủy quyền: 7 cũ + ô tìm kiếm
  ['src/components/AppOrgAuthClient.tsx', 8],
  // 2 chuỗi nút cũ + inputCls + ô số tỉ lệ BHYT
  ['src/components/BaseDot160Tools.tsx', 4],
  ['src/components/ChargeFeeBrowse.tsx', 1],
  // nút Tải lại cũ + ô tìm kiếm
  ['src/components/ClientsDataPanel.tsx', 2],
  // nút Thử tải lại cũ + ô tìm kiếm chẩn đoán
  ['src/components/DiagnoseLookup.tsx', 2],
  // hộp lỗi cũ + ô tài khoản + ô mật khẩu
  ['src/components/LoginForm.tsx', 3],
  ['src/components/OrgsClient.tsx', 1],
  // ô chọn điều kiện vòng 89 + ô chữ/ngày điều kiện
  ['src/components/ServerPagedBrowse.tsx', 2],
  ['src/components/SystemAppsClient.tsx', 1],
];

describe('vòng 90 S3 — ô nhập/chọn còn sót có viền Highlight ở forced-colors khi focus bằng chuột/trả tiêu điểm', () => {
  it.each(TARGETS)('%s: đủ %i chuỗi viền focus forced-colors', (rel, expected) => {
    expect(count(read(rel), FC_FOCUS_CLS)).toBe(expected);
  });

  it('không còn chuỗi lớp outline-none + ring nào thiếu viền forced-colors trong 10 tệp', () => {
    for (const [rel] of TARGETS) {
      for (const line of read(rel).split('\n')) {
        if (line.includes('outline-none') && line.includes('focus:ring')) {
          expect(line, rel).toContain(FC_FOCUS_CLS);
        }
      }
    }
  });

  it('ô trống dấu gạch trong components đều aria-hidden, không gạch trần cho trình đọc màn hình', () => {
    let dashes = 0;
    for (const [rel] of TARGETS) {
      const src = read(rel);
      dashes += count(src, '>—<');
      expect(count(src, 'aria-hidden="true">—<'), rel).toBe(count(src, '>—<'));
    }
    expect(dashes).toBeGreaterThan(0);
  });
});
