import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2915 (review162 slice2, X-21 dialog UserSelector).
 * Planning/audit tại base 7b7cdbe0e: UserSelectorDialog là dialog
 * duy nhất toàn portal (1 role="dialog", 1 fixed inset-0), đã cứng
 * qua dot-2569/2578/2628/2673/2680/2896/2905 — role/aria-modal/
 * labelledby+describedby useId, focus trap vòng hai đầu + kéo focus
 * lọt ngoài về trong, trả focus nút mở (isConnected), khóa cuộn nền,
 * mọi vùng bấm 44px, trigger aria-haspopup="dialog"
 * (UserSelectorTree) đều PASS, không sửa.
 * Defect thật còn lại (Review — senior tự approve vá đúng 4 điểm,
 * giữ nguyên nghiệp vụ/flow/nhãn và chuỗi dot-2680/2905 đã khóa):
 *  1. Nút Xác nhận vẫn disabled={loading||error}: nạp lại khi đang
 *     focus nút (đổi keyValue/from lúc hộp mở) làm focus rơi BODY,
 *     và lúc tải/lỗi nút biến khỏi thứ tự Tab nên screen-reader
 *     không khám phá được vì sao chưa xác nhận được — đúng họ lỗi
 *     dot-2905 đã vá cho confirming nhưng sót loading/error.
 *     Vá: aria-disabled + guard trong confirm() + mờ trực quan.
 *  2. Escape khi confirming không preventDefault/stopPropagation:
 *     phím lọt xuống handler Escape của trang/dialog cha, có thể
 *     đóng UI bên dưới dù đang khóa ghi; Escape đóng hộp cũng
 *     không stopPropagation nên handler cha đóng thêm một lớp.
 *     Vá: hộp mở thì nuốt Escape (chỉ đóng khi không confirming).
 *  3. Escape trong ô tìm type=search đang có từ khóa đóng luôn hộp
 *     mất lựa chọn đã tích, thay vì xóa từ khóa trước như hành vi
 *     gốc của input search. Vá: Escape đầu xóa từ khóa, Escape
 *     sau mới đóng.
 *  4. Lỗi xác nhận khi tích 0 người (single) hoặc người đã tích bị
 *     lọc khỏi cây: không có checkbox đã tích đang render để focus
 *     (dot-2628), lỗi cũng không gắn aria-describedby vào nút đang
 *     focus. Vá: đoạn lỗi tabIndex={-1}, focus vào đó khi không có
 *     checkbox đã tích nào đang hiện.
 * Residual giữ nguyên: nền chưa inert (virtual cursor), live
 * desktop/mobile + screen-reader thật (web-checker), X-21 PARTIAL.
 * Publishing: parent merge/push.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const dialog = read('src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsxFiles(path);
    return name.endsWith('.tsx') ? [path] : [];
  });
}

describe('dot2915 X-21 audit: dialog duy nhất + nền a11y đã cứng giữ nguyên', () => {
  it('toàn portal chỉ một role=dialog/aria-modal/fixed inset-0', () => {
    const files = tsxFiles(join(appRoot, 'src'));
    expect(files.length).toBeGreaterThan(50);
    const withDialog = files.filter((f) => readFileSync(f, 'utf8').includes('role="dialog"'));
    const withModal = files.filter((f) => readFileSync(f, 'utf8').includes('aria-modal'));
    const withOverlay = files.filter((f) => readFileSync(f, 'utf8').includes('fixed inset-0'));
    expect(withDialog).toHaveLength(1);
    expect(withModal).toEqual(withDialog);
    expect(withOverlay).toEqual(withDialog);
    expect(withDialog[0]).toContain('UserSelectorDialog.tsx');
  });

  it('labelledby/describedby useId, trap hai đầu, trả focus, 44px giữ nguyên', () => {
    expect(dialog).toContain('aria-modal="true"');
    expect(dialog).toContain('aria-labelledby={titleId}');
    expect(dialog).toContain('aria-describedby={descriptionId}');
    expect(dialog).toContain('dialogRef.current.contains(document.activeElement)');
    expect(dialog).toContain('previouslyFocused.isConnected');
    expect(dialog).toContain('min-h-[44px] min-w-[44px]');
    expect(dialog.match(/min-h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(6);
    expect(read('src/app/to-chuc/nguoi-dung/UserSelectorTree.tsx')).toContain(
      'aria-haspopup="dialog"',
    );
  });
});

describe('dot2915 X-21 defect 1: Xác nhận loading/error không rơi focus', () => {
  it('không còn disabled={loading...}, dùng aria-disabled gồm cả 3 trạng thái khóa', () => {
    expect(dialog).not.toContain('disabled={loading || Boolean(error)}');
    expect(dialog).toContain(
      'aria-disabled={confirming || loading || Boolean(error) || undefined}',
    );
  });

  it('confirm() guard cả confirming/loading/error vì aria-disabled không chặn click/Enter', () => {
    expect(dialog).toContain('if (confirming) return;');
    expect(dialog).toContain('if (loading || error) return;');
  });
});

describe('dot2915 X-21 defect 2+3: Escape bị hộp nuốt, ô tìm xóa từ khóa trước', () => {
  it('Escape khi confirming bị nuốt, không lọt handler cha, không đóng', () => {
    expect(dialog).toMatch(
      /e\.key === 'Escape' && confirming\) \{\s*e\.preventDefault\(\);\s*e\.stopPropagation\(\);\s*return;/,
    );
  });

  it('Escape đóng hộp có stopPropagation, giữ khóa confirming dot-2680/2905', () => {
    expect(dialog).toMatch(
      /e\.key === 'Escape' && !confirming\) \{\s*e\.preventDefault\(\);\s*e\.stopPropagation\(\);/,
    );
  });

  it('Escape trong ô tìm có từ khóa chỉ xóa từ khóa, chưa đóng hộp', () => {
    expect(dialog).toContain('e.target === searchRef.current && searchRef.current?.value');
    expect(dialog).toMatch(/setKeyword\(''\);\s*return;/);
  });
});

describe('dot2915 X-21 defect 4: lỗi xác nhận không có checkbox đã tích vẫn nhận focus', () => {
  it('đoạn lỗi tabIndex={-1} để focus chương trình, vẫn role=alert', () => {
    expect(dialog).toMatch(/tabIndex=\{-1\}[\s\S]{0,200}role="alert"/);
  });

  it('fallback focus đoạn lỗi khi query checkbox đã tích không có kết quả', () => {
    expect(dialog).toContain("querySelector<HTMLInputElement>('input[data-user-selector-check]:checked')");
    expect(dialog).toMatch(/checkedBox\?\.focus\(\);\s*else errorRef\.current\?\.focus\(\);|if \(checkedBox\) checkedBox\.focus\(\);\s*else errorRef\.current\?\.focus\(\);/);
    expect(dialog).toContain('const errorRef = useRef<HTMLParagraphElement>(null);');
  });
});
