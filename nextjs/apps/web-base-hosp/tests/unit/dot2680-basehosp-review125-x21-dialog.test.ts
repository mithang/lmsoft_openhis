import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2680 (review125 slice2, X-21 dialog/modal/drawer).
 * Audit tĩnh tại base ab890e1df:
 *  - src/components/ (trừ BaseCrudClient.tsx, Shell.tsx — slice khác):
 *    0 role="dialog"/aria-modal/fixed-inset-0, tức không có
 *    modal/drawer nào; panel chi tiết Orgs/SystemApps/WardBed là
 *    section inline không modal, đã aria-labelledby + (Orgs/SystemApps)
 *    đóng trả focus về nút mở (dot-2655/2664). Không ép role=dialog
 *    lên panel inline (APG: dialog chỉ cho hộp tương tác tách lớp).
 *  - Component dialog chuyên biệt duy nhất toàn portal:
 *    UserSelectorDialog (role=dialog/aria-modal, focus trap dot-2569,
 *    trả focus dot-2578, Escape/nền/Hủy đóng, nút đóng có tên).
 * Residual thật còn ở dialog duy nhất đó:
 *  1. Tên hộp lấy từ aria-label={title} trùng lặp h2 nhìn thấy,
 *     không aria-labelledby trỏ vào heading, không aria-describedby
 *     cho dòng hướng dẫn chọn một/nhiều (APG dialog pattern).
 *  2. Mở modal không khóa cuộn nền: trang sau hộp vẫn cuộn (đặc biệt
 *     sheet đáy màn hình mobile), khác modal chuẩn Ant Design/MUI
 *     mà comment gốc đã viện dẫn.
 *  3. Focus trap lọc phần tử nhìn thấy bằng offsetParent — phần tử
 *     position:fixed (và một số trường hợp transform) có
 *     offsetParent=null nên bị loại khỏi vòng Tab dù đang hiện;
 *     selector viết [tabIndex] hoa thay vì [tabindex] chuẩn HTML.
 *  4. Escape đóng hộp không preventDefault.
 * Senior tự approve: vá đúng 4 điểm trên trong UserSelectorDialog,
 * id heading/mô tả bằng useId (duy nhất theo instance, không trùng
 * khi hai hộp cùng mount), giữ nguyên nghiệp vụ/flow/nhãn nhìn thấy,
 * giữ khóa confirming (Esc/nền/Hủy/Đóng khi đang ghi) và id tĩnh
 * user-selector-confirm-error mà dot-2628 đã khóa.
 * Residual giữ nguyên: nền chưa inert (screen-reader virtual cursor),
 * window.confirm ở các trang gọi (ngoài phạm vi dialog component),
 * BaseCrudClient/Shell (slice khác), live desktop/mobile +
 * screen-reader (web-checker), registry live 0/136, X-21 PARTIAL.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');

const DIALOG = 'src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx';

describe('dot2680 X-21 audit dialog/modal/drawer components', () => {
  it('components (trừ BaseCrudClient/Shell) không có modal/drawer ẩn', () => {
    const dir = join(appRoot, 'src/components');
    const files = readdirSync(dir).filter(
      (f) => f.endsWith('.tsx') && f !== 'BaseCrudClient.tsx' && f !== 'Shell.tsx',
    );
    expect(files.length).toBeGreaterThanOrEqual(20);
    for (const f of files) {
      const src = readFileSync(join(dir, f), 'utf8');
      expect(src, f).not.toContain('role="dialog"');
      expect(src, f).not.toContain('aria-modal');
      expect(src, f).not.toContain('fixed inset-0');
    }
  });

  it('panel chi tiết inline giữ aria-labelledby, không bị ép thành dialog', () => {
    for (const rel of [
      'src/components/OrgsClient.tsx',
      'src/components/SystemAppsClient.tsx',
      'src/components/WardBedClient.tsx',
    ]) {
      const src = read(rel);
      expect(src, rel).toContain('aria-labelledby=');
      expect(src, rel).not.toContain('aria-modal');
    }
  });
});

describe('dot2680 X-21 UserSelectorDialog labelledby/describedby', () => {
  const src = read(DIALOG);

  it('role=dialog/aria-modal duy nhất, tên từ heading qua aria-labelledby', () => {
    expect(src.match(/role="dialog"/g)).toHaveLength(1);
    expect(src).toContain('aria-modal="true"');
    expect(src).toContain('aria-labelledby={titleId}');
    expect(src).toContain('<h2 id={titleId}');
    expect(src).not.toContain('aria-label={title}');
  });

  it('mô tả hộp qua aria-describedby trỏ dòng hướng dẫn, id useId duy nhất', () => {
    expect(src).toContain('aria-describedby={descriptionId}');
    expect(src).toContain('<p id={descriptionId}');
    expect(src).toContain('useId');
    expect(src).toContain('const titleId = useId();');
    expect(src).toContain('const descriptionId = useId();');
  });

  it('nút đóng có tên, Escape/nền/Hủy đóng, confirming vẫn khóa đóng', () => {
    expect(src).toContain('aria-label="Đóng hộp chọn người dùng"');
    expect(src).toContain("e.key === 'Escape' && !confirming");
    expect(src).toContain('e.target === e.currentTarget && !confirming');
    // dot-2905: confirming qua aria-disabled + guard thay
    // disabled (focus không rơi BODY khi bắt đầu ghi).
    expect(src).toContain('aria-disabled={confirming || undefined}');
    expect(src).not.toContain('disabled={confirming}');
  });
});

describe('dot2680 X-21 UserSelectorDialog scroll-lock/focus trap/Escape', () => {
  const src = read(DIALOG);

  it('mở hộp khóa cuộn nền, đóng khôi phục overflow trước đó', () => {
    expect(src).toContain("document.body.style.overflow = 'hidden'");
    expect(src).toContain('const previousOverflow = document.body.style.overflow;');
    expect(src).toContain('document.body.style.overflow = previousOverflow;');
  });

  it('focus trap lọc phần tử hiện bằng getClientRects, selector tabindex chuẩn', () => {
    expect(src).toContain('[tabindex]:not([tabindex="-1"])');
    expect(src).toContain('el.getClientRects().length > 0');
    expect(src).not.toContain('el.offsetParent !== null');
    // giữ trap hai đầu + kéo focus lọt ngoài về trong hộp (dot-2569/2578)
    expect(src).toContain('dialogRef.current.contains(document.activeElement)');
    expect(src).toContain('previouslyFocused');
    expect(src).toContain('previouslyFocused.isConnected');
  });

  it('Escape đóng hộp có preventDefault', () => {
    expect(src).toMatch(/e\.key === 'Escape' && !confirming\) \{\s*e\.preventDefault\(\);/);
  });
});
