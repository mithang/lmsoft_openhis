import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * dot-2578 (review93 X-21 a11y, slice3): đóng residual ghi trong
 * docs/a11y-responsive-matrix.md (dot-2572/2575) + web-check r92:
 *  1. ModuleButtonClient hộp thành công (nay trắng/vạch #003087
 *     theo mẫu 3, trước là emerald-50) chưa role="status"
 *     (hộp lỗi/đang tải trong cùng file đã alert/status từ trước).
 *  2. UserSelectorDialog: Escape đóng hộp nhưng focus về BODY thay vì
 *     nút mở. Nguyên nhân: effect chụp document.activeElement chạy
 *     SAU effect nạp dữ liệu đã focus ô tìm kiếm (effect chạy theo
 *     thứ tự khai báo), nên phần tử được chụp là ô tìm kiếm trong
 *     hộp — khi đóng, phần tử đó đã unmount, focus() rơi về BODY.
 *     Sửa: chụp nút mở trong effect khai báo TRƯỚC effect focus ô
 *     tìm, chỉ trả focus khi nút mở còn trong DOM (isConnected) và
 *     không phải BODY; Tab khi focus đã lọt ra ngoài hộp (vd BODY)
 *     kéo về đầu/cuối hộp thay vì thoát khỏi aria-modal.
 *
 * Planning/Review (senior tự approve, mẫu dot-2569/2572/2575):
 * WCAG 2.2 AA 4.1.3 Status Messages (thành công role="status", live
 * region không đổi focus như NHS/GOV.UK), 2.4.3 Focus Order +
 * 2.1.2 No Keyboard Trap theo APG dialog pattern (đóng hộp trả focus
 * về phần tử mở hộp), 2.5.8 target checkbox ≥24px, 2.1.1 khung cuộn
 * region focus được có tên. Không đổi nhãn nhìn thấy/nghiệp vụ/flow.
 * Shell.tsx aside region là residual parent, ngoài phạm vi.
 */

const appRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');
const moduleButton = readFileSync(
  join(appRoot, 'src/app/to-chuc/nut-chuc-nang/ModuleButtonClient.tsx'),
  'utf8',
);
const dialog = readFileSync(
  join(appRoot, 'src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx'),
  'utf8',
);

/** Mọi thẻ mở JSX (kể cả nhiều dòng, className biểu thức lồng {}). */
function openingTags(src: string): string[] {
  const tags: string[] = [];
  const re = /<([a-z][a-zA-Z0-9]*)\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    let depth = 0;
    let i = m.index;
    for (; i < src.length; i += 1) {
      const ch = src[i];
      if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      else if (ch === '>' && depth === 0) break;
    }
    tags.push(src.slice(m.index, i + 1));
  }
  return tags;
}

describe('dot-2578 review93 a11y ModuleButton status + dialog focus return (X-21)', () => {
  // Hộp thành công {message}: tách đúng khối, mẫu 3 trắng/vạch
  // xanh biển, không còn emerald/amber/green hiển thị.
  const successBlock = () => {
    const start = moduleButton.indexOf('{message && (');
    expect(start).toBeGreaterThan(-1);
    return moduleButton.slice(start, moduleButton.indexOf('</p>', start));
  };

  it('guard đếm thật: 1 hộp thành công trắng/xanh ModuleButton, 1 dialog aria-modal duy nhất', () => {
    expect(moduleButton.match(/\{message && \(/g) ?? []).toHaveLength(1);
    expect(successBlock()).toContain('bg-white');
    expect(successBlock()).toMatch(/border-l-\[#003087\]|border-\[#003087\]/);
    expect(successBlock()).not.toMatch(
      /\b(?:bg|text|border|ring)-(?:emerald|green|amber)-\d/,
    );
    expect(openingTags(dialog).filter((t) => t.includes('aria-modal="true"'))).toHaveLength(1);
    expect(dialog).toContain("e.key === 'Escape'");
  });

  it('hộp thành công ModuleButton có role="status" (WCAG 4.1.3)', () => {
    expect(successBlock()).toContain('<p role="status"');
    expect(moduleButton).not.toMatch(
      /\b(?:bg|text|border|ring)-(?:emerald|green)-\d/,
    );
  });

  it('ModuleButton: mọi hộp lỗi bg-red-50 role="alert", đang tải role="status"', () => {
    const errors = openingTags(moduleButton).filter((t) => t.includes('bg-red-50'));
    expect(errors.length).toBeGreaterThanOrEqual(4);
    for (const tag of errors) expect(tag).toContain('role="alert"');
    const loading = openingTags(moduleButton).filter(
      (t) => t.startsWith('<p') && t.includes('role="status"'),
    );
    expect(loading.length).toBeGreaterThanOrEqual(2);
  });

  it('dialog chụp nút mở TRƯỚC khi focus ô tìm kiếm (trả focus không về BODY)', () => {
    const capture = dialog.indexOf('const previouslyFocused = document.activeElement');
    const focusSearch = dialog.indexOf('searchRef.current?.focus()');
    expect(capture).toBeGreaterThan(-1);
    expect(focusSearch).toBeGreaterThan(-1);
    expect(capture).toBeLessThan(focusSearch);
  });

  it('dialog chỉ trả focus khi nút mở còn trong DOM và không phải BODY', () => {
    expect(dialog).toContain('previouslyFocused.isConnected');
    expect(dialog).toContain('previouslyFocused !== document.body');
    expect(dialog).toContain('previouslyFocused.focus()');
  });

  it('Tab khi focus lọt ngoài hộp bị kéo về trong aria-modal', () => {
    expect(dialog).toContain('dialogRef.current.contains(document.activeElement)');
  });

  it('checkbox 24px + khung cuộn region còn nguyên ở cả 2 file (2.5.8/2.1.1)', () => {
    for (const src of [moduleButton, dialog]) {
      expect(src).not.toContain('h-4 w-4');
      const checkboxes = openingTags(src).filter((t) => t.includes('type="checkbox"'));
      expect(checkboxes.length).toBeGreaterThanOrEqual(1);
      // dot-2928: ModuleButton hop 44x44, dialog giu h-6 + wrapper
      for (const tag of checkboxes) {
        expect(tag.includes('h-6 w-6') || tag.includes('h-11 w-11')).toBe(true);
      }
      const scrollFrames = openingTags(src).filter(
        (t) => t.includes('overflow-y-auto') || t.includes('overflow-x-auto'),
      );
      expect(scrollFrames.length).toBeGreaterThanOrEqual(1);
      for (const tag of scrollFrames) {
        expect(tag).toContain('tabIndex={0}');
        expect(tag).toContain('role="region"');
        expect(tag).toContain('aria-label=');
      }
    }
  });

  it('dialog lỗi alert / tải + tóm tắt status còn nguyên', () => {
    const errors = openingTags(dialog).filter((t) => t.includes('bg-red-50'));
    expect(errors.length).toBeGreaterThanOrEqual(1);
    for (const tag of errors) expect(tag).toContain('role="alert"');
    expect(dialog).toContain('role="alert"');
    expect((dialog.match(/role="status"/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});
