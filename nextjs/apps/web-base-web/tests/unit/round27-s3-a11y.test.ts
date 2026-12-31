import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { focusRestoreTarget } from '@/lib/form-a11y';

/**
 * Vòng 27 slice S3 web-base-web — accessibility/form.
 * Quy trình sáu bước: (1) Planning: rà soát WCAG 2.2 AA (2.4.3
 * thứ tự tiêu điểm, 2.4.7 tiêu điểm nhìn thấy, 2.5.8 đích chạm,
 * 1.4.3 tương phản) trên component dùng chung còn khoảng trống
 * sau vòng 26 S4 (BaseCrudClient). Defect thật còn lại:
 *  a) OceanConfirmDialog chỉ nghe Esc/Tab khi tiêu điểm còn
 *     trong nền hộp thoại — bấm vào chữ trong thẻ làm tiêu điểm
 *     rơi về body, Esc chết và Tab đi ra nền sau lưng aria-modal;
 *     đóng hộp thoại khi nút mở đã bị vô hiệu (đang ghi) hoặc đã
 *     gỡ khỏi DOM (xóa dòng/hủy biểu mẫu) thì focus() lặng lẽ
 *     không tác dụng, tiêu điểm rơi về đầu trang.
 *  b) AppOrgAuthClient: Lưu/Ủy quyền tất cả/Hủy tất cả đặt
 *     busy làm nút đang giữ tiêu điểm (hoặc nút mở hộp thoại)
 *     bị vô hiệu, ghi xong không đưa tiêu điểm tới thông báo/
 *     lỗi; ba nút thử tải lại tự gỡ khỏi DOM khi bắt đầu tải/
 *     tải xong nên tiêu điểm rơi về đầu trang cả khi thành công
 *     lẫn khi lỗi lại.
 * Senior tự duyệt: chỉ sửa quản lý tiêu điểm ở hai component
 * trên + helper thuần form-a11y, không đổi nghiệp vụ/API/route,
 * không tabIndex dương, tránh file premium S2 (Shell/globals/
 * trang chủ). (2) Review kế hoạch: phạm vi không chồng S2,
 * test đỏ trước. (3) Development: nghe phím toàn cục khi hộp
 * thoại mở + trả tiêu điểm có lùi về main, pending-focus cho
 * ghi/tải lại ủy quyền. (4) Testing: test này + a11y vòng
 * 22/25/26 liên quan + tsc phạm vi, không build/login/POST.
 * (5) Review kết quả: đối chiếu đích chạm 44px, focus-visible
 * ocean, tương phản AA. (6) Publishing: parent merge/push,
 * worker chỉ commit trên nhánh, không merge/push.
 * Residual trung thực: chưa kiểm bằng trình đọc màn hình thật
 * (NVDA/VoiceOver/Orca không có trong VM) — chỉ khóa logic
 * tiêu điểm/nhãn bằng test đơn vị và đọc mã.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const dialog = read('src/components/OceanConfirmDialog.tsx');
const appOrgAuth = read('src/components/AppOrgAuthClient.tsx');

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 27 S3: đích trả tiêu điểm khi đóng hộp thoại', () => {
  it('nút mở còn dùng được thì trả về nút mở', () => {
    expect(
      focusRestoreTarget({ connected: true, disabled: false, isBody: false, hasMain: true }),
    ).toBe('opener');
  });
  it('nút mở bị vô hiệu khi đang ghi thì lùi về main, không rơi về đầu trang', () => {
    expect(
      focusRestoreTarget({ connected: true, disabled: true, isBody: false, hasMain: true }),
    ).toBe('main');
  });
  it('nút mở đã gỡ khỏi DOM hoặc vốn là body thì lùi về main', () => {
    expect(
      focusRestoreTarget({ connected: false, disabled: false, isBody: false, hasMain: true }),
    ).toBe('main');
    expect(
      focusRestoreTarget({ connected: true, disabled: false, isBody: true, hasMain: true }),
    ).toBe('main');
  });
  it('không có main dự phòng thì không bịa đích', () => {
    expect(
      focusRestoreTarget({ connected: false, disabled: true, isBody: true, hasMain: false }),
    ).toBe('none');
  });
});

describe('vòng 27 S3: OceanConfirmDialog giữ phím và tiêu điểm', () => {
  it('nghe Esc/Tab toàn cục khi mở, không phụ thuộc tiêu điểm trong nền', () => {
    expect(dialog).toContain("document.addEventListener('keydown', onDocumentKeyDown, true)");
    expect(dialog).toContain("document.removeEventListener('keydown', onDocumentKeyDown, true)");
    expect(dialog).not.toContain('onKeyDown={onKeyDown}');
  });
  it('đóng thì trả tiêu điểm theo helper, có lùi về main tabIndex -1 của Shell', () => {
    expect(dialog).toContain('focusRestoreTarget({');
    expect(dialog).toContain("document.querySelector<HTMLElement>('main[tabindex=\"-1\"]')");
    expect(dialog).not.toMatch(/tabIndex=\{[1-9]/);
  });
  it('đổi request khi đang mở không ghi đè nút mở gốc, vẫn vào nút Hủy an toàn', () => {
    expect(dialog).toContain('if (!openerRef.current) openerRef.current = document.activeElement;');
    expect(dialog).toContain('cancelRef.current?.focus();');
    // request inline đổi danh tính mỗi render: chỉ vào nút Hủy
    // khi chuyển đóng->mở, không kéo tiêu điểm khi cha render lại.
    expect(dialog).toContain('if (!wasOpenRef.current) {');
    expect(dialog).toContain('wasOpenRef.current = true;');
  });
  it('nút hộp thoại giữ đích chạm 44px và focus-visible #003087 mẫu 3/đỏ phá hủy', () => {
    expect(dialog).toContain('min-h-[44px] w-full min-w-[44px]');
    expect(dialog).toContain('focus-visible:outline-[#003087]');
    expect(dialog).toContain('focus-visible:outline-red-700');
  });
});

describe('vòng 27 S3: AppOrgAuthClient không làm rơi tiêu điểm khi ghi/tải lại', () => {
  it('ghi xong đưa tiêu điểm tới thông báo hoặc lỗi, không ở nút bị vô hiệu', () => {
    expect(appOrgAuth).toContain("pendingFocusRef.current = 'write-result';");
    expect(appOrgAuth).toContain('focusFirst([noticeRef.current, errorRef.current, mainTarget()]);');
    expect(appOrgAuth).toContain('ref={noticeRef} tabIndex={-1}');
  });
  it('thử tải lại cơ sở/trạng thái cũ xong về dòng đếm hoặc lỗi', () => {
    expect(appOrgAuth).toContain("pendingFocusRef.current = 'orgs-result';");
    expect(appOrgAuth).toContain('focusFirst([countRef.current, errorRef.current, mainTarget()]);');
    expect(appOrgAuth).toContain('ref={countRef} tabIndex={-1}');
  });
  it('thử tải lại danh sách ứng dụng xong về ô chọn ứng dụng hoặc lỗi', () => {
    expect(appOrgAuth).toContain("pendingFocusRef.current = 'apps-result';");
    expect(appOrgAuth).toContain('const appSelect = apps ? document.getElementById(appSelectId) : null;');
    expect(appOrgAuth).toContain('ref={errorRef} tabIndex={-1}');
  });
  it('tải đầu và tải do đổi ứng dụng không cướp tiêu điểm', () => {
    // pending chỉ đặt trong ba nút thử tải lại + runWrite; switchApp
    // và effect tải đầu không đặt pending.
    const pendingSets = appOrgAuth.match(/pendingFocusRef\.current = '/g) ?? [];
    expect(pendingSets).toHaveLength(4);
    expect(appOrgAuth).not.toMatch(/tabIndex=\{[1-9]/);
  });
  it('vùng nhận tiêu điểm có viền focus-visible #003087 mẫu 3, nút giữ 44px', () => {
    expect(appOrgAuth).toContain(
      'focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]',
    );
    expect(appOrgAuth).toContain('min-h-[44px] min-w-[44px]');
    expect(appOrgAuth).toContain('aria-busy={busy || undefined}');
  });
});

describe('vòng 27 S3: tương phản AA của vùng thông báo/lỗi/tiêu điểm', () => {
  it('chữ thông báo, đếm và lỗi đạt 4.5:1; viền tiêu điểm đạt 3:1', () => {
    expect(contrast('#0a4d73', '#edf5fa')).toBeGreaterThanOrEqual(4.5); // header/tint
    expect(contrast('#476274', '#ffffff')).toBeGreaterThanOrEqual(4.5); // muted/trắng
    expect(contrast('#991b1b', '#fef2f2')).toBeGreaterThanOrEqual(4.5); // red-800/red-50
    expect(contrast('#0a5c8c', '#ffffff')).toBeGreaterThanOrEqual(3); // primary/trắng
    expect(contrast('#0a5c8c', '#edf5fa')).toBeGreaterThanOrEqual(3); // primary/tint
    expect(contrast('#b91c1c', '#ffffff')).toBeGreaterThanOrEqual(3); // red-700/trắng
  });
});
