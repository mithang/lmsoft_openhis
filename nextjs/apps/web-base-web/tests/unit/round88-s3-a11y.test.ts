import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 88 slice S3 web-base-web — nút/liên kết còn sót dùng
 * focus:outline-none + focus:ring (box-shadow) mà chưa có
 * viền focus: ở forced-colors.
 *
 * Quy trình 6 bước: Planning (rà src/components theo lớp khuyết
 * focus/forced-colors Highlight-GrayText/aria/sr-only/đích chạm
 * 44px/trả tiêu điểm; các lớp đó đã phủ rộng vòng 51–87 — còn
 * sót cụm chuỗi lớp nút focus:outline-none + focus:ring-2
 * trong BaseCrudClient/BaseDot160Tools/ClientsDataPanel/
 * DiagnoseLookup/LogoutButton) → Review (mẫu đã chốt vòng
 * 67/82 S3 ở OceanConfirmDialog và AppOrgAuthClient/LoginForm:
 * ring là box-shadow bị forced-colors gỡ mất, focus-visible
 * không khớp khi tiêu điểm đến bằng chuột hoặc được trả về
 * bằng mã sau hộp thoại/panel/thử tải lại, nên phải có đủ bộ
 * bốn lớp focus:forced-colors:!outline… Highlight thắng
 * focus:outline-none; ô nhập không thuộc cụm này vì còn con
 * trỏ soạn thảo, nút/liên kết thì không) → Development (test
 * đỏ trước) → Testing (targeted + hồi quy a11y liên quan +
 * tsc nếu RAM đủ) → Review (diff chỉ 5 tệp src/components +
 * test, thêm lớp ở cuối chuỗi lớp cũ đã ghim, không
 * Shell.tsx/globals.css/src/app, giữ nguyên dữ liệu/aria/
 * data-testid/đích chạm 44px và giao diện thường) →
 * Publishing (1 commit branch slice, không merge/push).
 *
 * Khuyết thật: ở Windows High Contrast/forced-colors, người
 * dùng bấm chuột vào các nút này (hoặc tiêu điểm được trả về
 * nút mở hộp thoại xác nhận xóa/sửa của lưới CRUD dùng chung,
 * nút gửi công cụ BaseDot160, nút Tải lại/Thử tải lại, liên
 * kết Về trang chủ SSO) thì không thấy viền tiêu điểm đâu cả
 * — ring box-shadow bị hệ thống gỡ, outline bị tắt tường
 * minh, còn viền focus-visible Highlight chỉ hiện khi điều
 * hướng bằng bàn phím.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca),
 * Windows High Contrast thật hay web-checker live.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const crud = read('src/components/BaseCrudClient.tsx');
const dot160 = read('src/components/BaseDot160Tools.tsx');
const clients = read('src/components/ClientsDataPanel.tsx');
const diagnose = read('src/components/DiagnoseLookup.tsx');
const logout = read('src/components/LogoutButton.tsx');

const count = (src: string, needle: string) => src.split(needle).length - 1;

// Chuỗi lớp nút tắt outline + ring box-shadow ở giao diện thường.
const RING_FOCUS_CLS = 'focus:outline-none focus:ring-2';
// Bộ bốn lớp viền hệ thống vòng 67/82: kiểu/độ dày/lệch/màu
// Highlight, kèm ! thắng focus:outline-none ở forced-colors.
const FC_FOCUS_CLS =
  'focus:forced-colors:!outline focus:forced-colors:!outline-2 ' +
  'focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]';

describe('vòng 88 S3 — nút ring focus còn sót có viền Highlight ở forced-colors', () => {
  it('BaseCrudClient: btn/btnGhost/btnDanger đủ 3, khớp số chuỗi ring', () => {
    expect(count(crud, RING_FOCUS_CLS)).toBe(3);
    // Vòng 90 S3 cập nhật pin: +1 chuỗi viền ở inputCls dùng
    // chung ô chọn (residual vòng 89), không phải chuỗi nút.
    expect(count(crud, FC_FOCUS_CLS)).toBe(4);
  });

  it('BaseDot160Tools: btn/btnGhost đủ 2, khớp số chuỗi ring', () => {
    expect(count(dot160, RING_FOCUS_CLS)).toBe(2);
    // Vòng 90 S3 cập nhật pin: +2 chuỗi viền ở inputCls và ô
    // số tỉ lệ BHYT, không phải chuỗi nút.
    expect(count(dot160, FC_FOCUS_CLS)).toBe(4);
  });

  it('ClientsDataPanel + DiagnoseLookup: nút Tải lại/Thử tải lại', () => {
    expect(count(clients, RING_FOCUS_CLS)).toBe(1);
    // Vòng 90 S3 cập nhật pin: +1 chuỗi viền ô tìm kiếm mỗi tệp.
    expect(count(clients, FC_FOCUS_CLS)).toBe(2);
    expect(count(diagnose, RING_FOCUS_CLS)).toBe(1);
    expect(count(diagnose, FC_FOCUS_CLS)).toBe(2);
  });

  it('LogoutButton: liên kết SSO thêm bộ viền, hộp lỗi cũ giữ nguyên đủ 2', () => {
    expect(count(logout, RING_FOCUS_CLS)).toBe(2);
    expect(count(logout, FC_FOCUS_CLS)).toBe(2);
  });

  it('không còn chuỗi ring nào thiếu viền forced-colors trong 5 tệp', () => {
    // Vòng 90 S3: chuỗi viền ô nhập/chọn cộng thêm ngoài chuỗi
    // nút ring (crud +1, dot160 +2, clients/diagnose +1 mỗi tệp)
    // nên viền >= ring; guard vòng 90 ghim số tuyệt đối.
    for (const src of [crud, dot160, clients, diagnose, logout]) {
      expect(count(src, FC_FOCUS_CLS)).toBeGreaterThanOrEqual(
        count(src, RING_FOCUS_CLS),
      );
    }
  });
});
