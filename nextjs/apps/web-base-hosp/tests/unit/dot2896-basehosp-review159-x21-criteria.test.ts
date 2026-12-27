import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-2896 (review159 slice3, X-21 audit ngoài Shell): vùng bấm
 * họ dùng chung BaseCrudClient/BaseDot160Tools + dialog duy nhất
 * UserSelectorDialog 36/40px -> 44px (GOV.UK/WCAG 2.5.5, tiền lệ
 * dot-2883); khóa tiêu chí live keyboard + aria-tree thay thế
 * khả thi trong VM cho web-checker và phần BLOCKED không
 * NVDA/VoiceOver trong docs/x21-live-coverage.md. Slice này
 * không login/live nên không tự promote X-21.
 */
const root = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(root, rel), 'utf8');
const crud = read('src/components/BaseCrudClient.tsx');
const dot160 = read('src/components/BaseDot160Tools.tsx');
const dialog = read('src/app/to-chuc/nguoi-dung/UserSelectorDialog.tsx');
const shell = read('src/components/Shell.tsx');
const globals = read('src/app/globals.css');
const x21 = read('docs/x21-live-coverage.md');

const under44 = /min-[hw]-\[(?:3[0-9]|4[0-3])px\]/g;

describe('dot2896 X-21 vùng bấm 44px họ dùng chung + dialog', () => {
  it.each([
    ['BaseCrudClient', crud],
    ['BaseDot160Tools', dot160],
    ['UserSelectorDialog', dialog],
  ])('%s không còn min-h/min-w dưới 44px', (_name, src) => {
    expect(src.match(under44) ?? []).toEqual([]);
    expect(src).toContain('min-h-[44px]');
  });

  it('nút đóng dialog min-w cũng 44px, nhãn checkbox 44px', () => {
    expect(dialog).toContain('min-h-[44px] min-w-[44px]');
    expect(dialog).toContain(
      '<label className="flex min-h-[44px] items-center gap-2">',
    );
  });
});

describe('dot2896 X-21 guard audit ngoài Shell còn nguyên', () => {
  it('focus-visible toàn cục + skip-link target khớp main', () => {
    expect(globals).toContain(':focus-visible');
    expect(shell).toContain('href="#base-hosp-main-content"');
    expect(shell).toContain('id="base-hosp-main-content" tabIndex={-1}');
  });

  it('dialog trap Tab/Shift+Tab/Escape + trả focus nút mở', () => {
    expect(dialog).toContain("e.key === 'Escape'");
    expect(dialog).toContain("e.key === 'Tab'");
    expect(dialog).toContain('e.shiftKey');
    expect(dialog).toContain('previouslyFocused.focus()');
    expect(dialog).toContain('aria-modal="true"');
  });
});

describe('dot2896 X-21 tiêu chí live thay thế + BLOCKED khóa trong docs', () => {
  it('aria-tree + keyboard khả thi trong VM, không giả PASS screen-reader', () => {
    expect(x21).toContain('dot-2896 (review159 slice3');
    expect(x21).toContain('ariaSnapshot()');
    expect(x21).toContain('không phải PASS');
    expect(x21).toContain('post_delta=0');
    expect(x21).toContain('90 instance/19 file');
  });

  it('phần BLOCKED không NVDA/VoiceOver ghi rõ, promote cần parent quyết', () => {
    expect(x21).toContain('BLOCKED không NVDA/VoiceOver');
    expect(x21).toContain('browse-mode/virtual cursor');
    expect(x21).toContain('worker không tự quyết (b)');
    expect(x21).toContain('X-21 giữ PARTIAL');
  });
});
