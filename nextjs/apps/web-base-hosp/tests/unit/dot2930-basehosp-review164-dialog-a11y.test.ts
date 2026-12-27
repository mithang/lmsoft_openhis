import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2930 (review164 slice4, dialog a11y UserSelector dùng chung).
 * Planning/audit tại base 92bb3d169: UserSelectorDialog vẫn là dialog
 * duy nhất toàn portal (1 role="dialog"/aria-modal/fixed inset-0, dùng
 * chung UserSelectorTree + RoleUsersPanel), đã cứng qua
 * dot-2569/2578/2628/2673/2680/2896/2905/2915 — labelledby/describedby
 * useId, focus trap hai đầu + kéo focus lọt ngoài về trong, trả focus
 * nút mở, Esc nuốt/xóa từ khóa trước, khóa cuộn nền, mọi vùng bấm
 * 44px đều PASS, không sửa lại.
 * Defect thật còn lại (Review — senior tự approve vá đúng 4 điểm, giữ
 * nguyên nghiệp vụ/flow/nhãn và chuỗi đã khóa các vòng trước):
 *  1. Residual ghi rõ từ dot-2915: nền chưa inert — aria-modal chỉ
 *     khai báo, virtual cursor của screen-reader vẫn duyệt được nội
 *     dung nền và nền vẫn nằm trong accessibility tree. Vá: khi mở,
 *     inert mọi anh em của chuỗi tổ tiên tới body (không cần portal,
 *     tránh hydration mismatch), khôi phục đúng trạng thái inert cũ
 *     khi đóng/unmount, khôi phục TRƯỚC khi trả focus về nút mở
 *     (nút mở nằm trong vùng inert, focus lúc còn inert bị nuốt).
 *  2. Escape lúc đang gõ IME (isComposing/keyCode 229, gõ tiếng Việt
 *     bằng bộ gõ) bị handler hộp nuốt: đóng hộp/xóa từ khóa thay vì
 *     hủy composition. Vá: đang composing thì để phím cho IME.
 *  3. Nhấn chuột phải/giữa lên nền (onMouseDown không lọc button)
 *     cũng đóng hộp — mở menu ngữ cảnh là mất lựa chọn đã tích.
 *     Vá: chỉ chuột trái (button 0) trên nền mới đóng.
 *  4. Nút mở hộp ở RoleUsersPanel thiếu aria-haspopup="dialog" +
 *     aria-expanded (UserSelectorTree đã có từ dot-2912) nên
 *     screen-reader không biết nút mở dialog/trạng thái mở.
 * Residual giữ nguyên: phần tử nền thêm mới trong lúc hộp mở chưa
 * inert, nút mở bị gỡ khỏi DOM thì không có đích trả focus suy đoán,
 * live desktop/mobile + screen-reader thật (web-checker), X-21 PARTIAL.
 * Publishing: parent merge/push.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const dialog = read('src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx');
const rolePanel = read('src/app/to-chuc/vai-tro/RoleUsersPanel.tsx');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsxFiles(path);
    return name.endsWith('.tsx') ? [path] : [];
  });
}

describe('dot2930 audit: dialog duy nhất + nền a11y đã cứng giữ nguyên', () => {
  it('toàn portal chỉ một role=dialog/aria-modal/fixed inset-0', () => {
    const files = tsxFiles(join(appRoot, 'src'));
    expect(files.length).toBeGreaterThan(50);
    const withDialog = files.filter((f) => readFileSync(f, 'utf8').includes('role="dialog"'));
    expect(withDialog).toHaveLength(1);
    expect(withDialog[0]).toContain('UserSelectorDialog.tsx');
  });

  it('aria-modal/labelledby/describedby, trap, trả focus, Esc, 44px giữ nguyên', () => {
    expect(dialog).toContain('aria-modal="true"');
    expect(dialog).toContain('aria-labelledby={titleId}');
    expect(dialog).toContain('aria-describedby={descriptionId}');
    expect(dialog).toContain('dialogRef.current.contains(document.activeElement)');
    expect(dialog).toContain('previouslyFocused.isConnected');
    expect(dialog).toContain('min-h-[44px] min-w-[44px]');
    expect(dialog.match(/min-h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(6);
    expect(dialog).toContain("e.key === 'Escape' && confirming");
    expect(dialog).toContain('e.target === searchRef.current && searchRef.current?.value');
  });
});

describe('dot2930 defect 1: nền inert khi hộp mở, khôi phục trước trả focus', () => {
  it('inert mọi anh em của chuỗi tổ tiên từ backdrop tới body', () => {
    expect(dialog).toContain('const backdropRef = useRef<HTMLDivElement>(null);');
    expect(dialog).toContain('ref={backdropRef}');
    expect(dialog).toMatch(/let node: HTMLElement \| null = backdropRef\.current;/);
    expect(dialog).toMatch(/while \(node && node !== document\.body\)/);
    expect(dialog).toContain('sibling.inert = true;');
  });

  it('khôi phục đúng trạng thái inert cũ, trước khi focus nút mở', () => {
    expect(dialog).toContain('const inerted: Array<{ el: HTMLElement; wasInert: boolean }> = [];');
    expect(dialog).toContain('wasInert: sibling.inert');
    const restoreIdx = dialog.indexOf('el.inert = wasInert;');
    const focusIdx = dialog.indexOf('previouslyFocused.focus();');
    expect(restoreIdx).toBeGreaterThan(-1);
    expect(focusIdx).toBeGreaterThan(restoreIdx);
  });
});

describe('dot2930 defect 2: Escape lúc gõ IME không đóng hộp/xóa từ khóa', () => {
  it('guard isComposing/keyCode 229 đứng trước xử lý Escape', () => {
    const guardIdx = dialog.indexOf('e.isComposing || e.keyCode === 229');
    const escapeIdx = dialog.indexOf("e.key === 'Escape' && confirming");
    expect(guardIdx).toBeGreaterThan(-1);
    expect(escapeIdx).toBeGreaterThan(guardIdx);
  });
});

describe('dot2930 defect 3: chỉ chuột trái trên nền mới đóng hộp', () => {
  it('onMouseDown nền lọc e.button === 0, giữ khóa confirming', () => {
    expect(dialog).toContain('e.button === 0 && e.target === e.currentTarget && !confirming');
  });
});

describe('dot2930 defect 4: nút mở hộp RoleUsersPanel khai dialog', () => {
  it('aria-haspopup=dialog + aria-expanded theo dialogOpen như UserSelectorTree', () => {
    expect(rolePanel).toContain('aria-haspopup="dialog"');
    expect(rolePanel).toContain('aria-expanded={dialogOpen}');
    expect(read('src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx')).toContain(
      'aria-expanded={dialogOpen}',
    );
  });
});
