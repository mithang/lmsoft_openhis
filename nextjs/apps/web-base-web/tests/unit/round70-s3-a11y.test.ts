import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 70 slice S3 web-base-web — a11y sáu component chưa làm
 * vòng 69 (TopOrgsClient, ServerPagedBrowse, ChargeFeeBrowse,
 * LoginForm, LogoutButton, OceanConfirmDialog), bốn họ lỗi
 * được giao: forced-colors Highlight/GrayText, tiêu điểm trả
 * về khi nút tự gỡ, aria khớp chữ nhìn thấy, đích chạm 44px.
 *
 * Lỗi thật còn sót sau vòng 60–68:
 *
 * 1. LoginForm + LogoutButton chưa từng có Highlight (chỉ có
 *    GrayText khi khóa vòng 62/63): mọi viền tiêu điểm màu tác
 *    giả #003087 (ô nhập, nút hiện mật khẩu, nút gửi, liên kết
 *    SSO, nút đăng xuất/về trang chủ, hộp lỗi) thiếu bản
 *    forced-colors nên chế độ tương phản cao của Windows thay
 *    màu tác giả làm viền mất dấu hệ thống. Nay ép Highlight
 *    như vòng 64–69, giữ nguyên GrayText khi khóa.
 *
 * 2. Hộp lỗi tabIndex={-1} của LoginForm/LogoutButton chỉ có
 *    focus:outline-none + viền focus-visible: gửi/đăng xuất
 *    bằng chuột rồi mã đưa tiêu điểm tới hộp lỗi thì trình
 *    duyệt không coi là focus-visible nên tiêu điểm nhảy đi vô
 *    hình. Nay thêm ring focus: thật kèm viền Highlight ép ở
 *    forced-colors (nơi bóng ring bị gỡ) như vòng 69.
 *
 * 3. ChargeFeeBrowse: bấm Tìm (pendingResultFocusRef = true)
 *    rồi bấm Xóa từ khóa trước khi tải xong thì nút xóa trả
 *    tiêu điểm về ô tìm đúng ý định vòng 22, nhưng ý định chờ
 *    cũ vẫn còn nên tải xong tiêu điểm bị kéo khỏi ô tìm về
 *    dòng đếm. Nay nút xóa xóa ý định chờ như switchApp vòng
 *    69. ServerPagedBrowse/TopOrgsClient rà lại không còn lỗi
 *    thuộc bốn họ (Highlight/GrayText/44px/nhãn trong tên đã
 *    đủ, TopOrgsClient thừa hưởng lưới dùng chung) — chỉ giữ
 *    guard chống hồi quy.
 *
 * 4. OceanConfirmDialog: cha gỡ hẳn component khi hộp thoại
 *    đang mở (không qua request -> null) thì tiêu điểm rơi về
 *    đầu trang; nút mở còn trong DOM nhưng bị ẩn (menu đóng
 *    display:none) thì focus() lặng lẽ thất bại cùng kết quả.
 *    Nay gỡ component khi đang mở vẫn trả tiêu điểm về nút mở
 *    (hoặc main nếu nút mở đã gỡ/khóa/ẩn), nút mở ẩn được coi
 *    như đã gỡ qua getClientRects.
 *
 * Guard quét tĩnh, không thay kiểm chứng trình đọc màn hình
 * thật (BLOCKED trong VM: không có NVDA/VoiceOver/Orca) hay
 * web-checker live của controller.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const count = (src: string, needle: string) => src.split(needle).length - 1;

const login = read('src/components/LoginForm.tsx');
const logout = read('src/components/LogoutButton.tsx');
const chargeFee = read('src/components/ChargeFeeBrowse.tsx');
const serverPaged = read('src/components/ServerPagedBrowse.tsx');
const topOrgs = read('src/components/TopOrgsClient.tsx');
const dialog = read('src/components/OceanConfirmDialog.tsx');

/** Mọi dòng khai viền tiêu điểm màu tác giả phải kèm Highlight. */
function focusOutlineLinesWithoutHighlight(src: string): string[] {
  return src
    .split('\n')
    .filter(
      (line) =>
        /focus(?:-visible|-within)?:outline-(?:\[#003087\]|red-700)/.test(line) &&
        !line.includes('forced-colors:'),
    )
    .map((line) => line.trim().slice(0, 120));
}

const PROGRAMMATIC_FOCUS_CLS =
  'focus:ring-2 focus:ring-[#003087] focus:ring-offset-2 focus:forced-colors:!outline focus:forced-colors:!outline-2 focus:forced-colors:!outline-offset-2 focus:forced-colors:!outline-[Highlight]';

describe('vòng 70 S3 — viền tiêu điểm có Highlight ở forced-colors', () => {
  it('LoginForm/LogoutButton không dòng viền tiêu điểm nào thiếu Highlight', () => {
    expect(focusOutlineLinesWithoutHighlight(login), 'LoginForm').toEqual([]);
    expect(focusOutlineLinesWithoutHighlight(logout), 'LogoutButton').toEqual([]);
  });

  it('LoginForm ép Highlight đủ 6 viền focus-visible, LogoutButton đủ 3', () => {
    // Hộp lỗi, 2 ô nhập, nút hiện mật khẩu, nút gửi, liên kết SSO.
    expect(count(login, 'focus-visible:forced-colors:outline-[Highlight]')).toBe(6);
    // Nút đăng xuất, liên kết về trang chủ SSO, hộp lỗi.
    expect(count(logout, 'focus-visible:forced-colors:outline-[Highlight]')).toBe(3);
  });

  it('giữ nguyên GrayText khi khóa của vòng 62/63', () => {
    expect(login).toContain('aria-disabled:forced-colors:text-[GrayText]');
    expect(logout).toContain('aria-disabled:forced-colors:border-[GrayText]');
    expect(logout).toContain('aria-disabled:forced-colors:text-[GrayText]');
  });

  it('ServerPagedBrowse/ChargeFeeBrowse/OceanConfirmDialog giữ Highlight + GrayText đã có', () => {
    for (const [name, src] of [
      ['ServerPagedBrowse', serverPaged],
      ['ChargeFeeBrowse', chargeFee],
      ['OceanConfirmDialog', dialog],
    ] as Array<[string, string]>) {
      expect(focusOutlineLinesWithoutHighlight(src), name).toEqual([]);
    }
    expect(serverPaged).toContain('aria-disabled:forced-colors:!text-[GrayText]');
    expect(chargeFee).toContain('aria-disabled:forced-colors:!text-[GrayText]');
  });
});

describe('vòng 70 S3 — đích tiêu điểm chương trình thấy được khi bấm chuột', () => {
  it('hộp lỗi LoginForm/LogoutButton có ring focus: thật kèm Highlight ép', () => {
    expect(login).toContain(PROGRAMMATIC_FOCUS_CLS);
    expect(logout).toContain(PROGRAMMATIC_FOCUS_CLS);
    // Đích vẫn là vùng tabIndex -1 nhận tiêu điểm bằng mã như vòng 28.
    expect(login).toContain('errorRef.current?.focus()');
    expect(logout).toContain('errorRef.current?.focus()');
  });

  it('ChargeFeeBrowse xóa từ khóa xóa ý định chờ cũ, tiêu điểm ở lại ô tìm', () => {
    const clearAt = chargeFee.indexOf('data-testid="charge-category-clear"');
    expect(clearAt).toBeGreaterThan(-1);
    const clearBlock = chargeFee.slice(clearAt, chargeFee.indexOf('</AppButton>', clearAt));
    expect(clearBlock).toContain('pendingResultFocusRef.current = false;');
    expect(clearBlock.indexOf('pendingResultFocusRef.current = false;')).toBeLessThan(
      clearBlock.indexOf('searchInputRef.current?.focus()'),
    );
  });

  it('OceanConfirmDialog gỡ component khi đang mở vẫn trả tiêu điểm, nút mở ẩn coi như đã gỡ', () => {
    expect(dialog).toContain('getClientRects().length > 0');
    expect(dialog).toContain('queueMicrotask');
    expect(dialog).toContain('restoreFocus()');
    // Đóng thường vẫn trả về nút mở như vòng 27.
    expect(dialog).toContain('opener.focus()');
    expect(dialog).toContain('cancelRef.current?.focus()');
  });
});

describe('vòng 70 S3 — aria khớp chữ nhìn thấy + đích chạm 44px (guard)', () => {
  it('nhãn aria mở đầu đúng chữ nhìn thấy trên nút/liên kết', () => {
    expect(login).toContain("aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}");
    expect(login).toContain("{showPassword ? 'Ẩn' : 'Hiện'}");
    expect(logout).toContain('aria-label="Về trang chủ SSO, giữ phiên đăng nhập chung"');
    expect(chargeFee).toContain('aria-label="Xóa từ khóa tìm kiếm nhóm thu phí"');
    expect(serverPaged).toContain('aria-label={`Xem chi tiết ${caption} ${code}`}');
    expect(serverPaged).toContain('aria-label={`Xóa điều kiện tìm và tải lại — ${caption}`}');
  });

  it('mọi nút/ô nhập/liên kết tự khai của sáu tệp cao tối thiểu 44px', () => {
    for (const [name, src] of [
      ['LoginForm', login],
      ['LogoutButton', logout],
      ['ChargeFeeBrowse', chargeFee],
      ['ServerPagedBrowse', serverPaged],
      ['OceanConfirmDialog', dialog],
    ] as Array<[string, string]>) {
      // Không đích chạm tự khai nào dưới 44px (min-h-[40px] trở xuống).
      const small = src.match(/min-h-\[(?:[0-3]\d|4[0-3])px\]/g) ?? [];
      expect(small, name).toEqual([]);
      expect(src, name).toContain('min-h-[44px]');
    }
    // TopOrgsClient không tự khai phần tử tương tác, thừa hưởng
    // lưới dùng chung BaseCrudClient (đã ép Highlight vòng 64–68).
    expect(topOrgs).toContain('<BaseCrudClient');
    expect(topOrgs).not.toContain('onClick');
    expect(topOrgs).not.toContain('<button');
  });
});
