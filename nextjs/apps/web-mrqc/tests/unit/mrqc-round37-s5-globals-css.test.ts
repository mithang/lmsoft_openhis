import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 37 S5 web-mrqc — quy tắc in bỏ chiều cao chạm đã chết
 * vì component đổi cỡ sau khi quy tắc ra đời (mẫu 3 giữ nguyên,
 * không màu mới), đếm trên src hiện tại:
 * - Dòng lá không chọn được của cây chọn người dùng vòng 27 là
 *   span.min-h-[36px] nên khối in bỏ chiều cao chạm theo đúng
 *   selector đó; vòng 29 S2 nâng dòng lá lên đích chạm 44px
 *   (span.min-h-[44px] duy nhất trong src) nhưng selector in
 *   không đổi theo, nên từ đó dòng lá in cao 44px trong khi
 *   summary và nhãn ô kiểm cùng cây đã bỏ chiều cao chạm khi
 *   in — cây in giãn dòng không đều, tốn giấy. Thêm selector
 *   44px cùng cách, giữ selector 36px cũ cho guard vòng 27.
 * - Nhãn tab đang chọn của NoticeTabs hiện lại khi in từ vòng
 *   23 với min-height 0, nhưng vòng 36 S2 mới thêm min-w-[44px]
 *   cho đích chạm ngang của tab, sau vòng 33 đã bỏ bề rộng chạm
 *   tối thiểu khi in cho liên kết/nút lọc viên/nút gạch chân;
 *   nhãn tab là phần tử hiện khi in còn sót bề rộng chạm đó.
 *   Bỏ min-width cùng chỗ với min-height đã bỏ.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const selector = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);
const noticeTabs = readFileSync(
  resolve(__dirname, '../../src/components/NoticeTabs.tsx'),
  'utf8',
);

const MAU3_HEX = new Set([
  '#003087',
  '#ffffff',
  '#fff',
  '#f0f4f5',
  '#e8edee',
  '#d8dde0',
  '#212b32',
  '#4c6272',
  '#768692',
]);

function mediaBlock(query: string): string {
  const start = code.indexOf(query);
  if (start < 0) return '';
  /* Lấy tới dấu đóng khối ở cột 0 đầu tiên sau điểm bắt đầu. */
  const end = code.indexOf('\n}', start);
  return end < 0 ? code.slice(start) : code.slice(start, end);
}

describe('mrqc vòng 37 S5 — in bỏ chiều cao/bề rộng chạm còn sót của dòng cây và nhãn tab', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: dòng lá cây là span 44px duy nhất, tab mang min-w 44px', () => {
    /* Dòng lá không chọn được của cây, đích chạm 44px vòng 29 S2. */
    expect(selector).toContain(
      '<span className="flex min-h-[44px] min-w-0 items-center gap-2',
    );
    expect(selector).not.toContain('min-h-[36px]');
    /* Cả hai tab đều mang bề rộng chạm ngang 44px vòng 36 S2. */
    expect(noticeTabs.match(/min-w-\[44px\]/g)).toHaveLength(2);
    expect(noticeTabs).toContain("role=\"tab\"");
  });

  it('in ấn: dòng lá cây 44px bỏ chiều cao chạm như summary/nhãn ô kiểm cùng cây', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/span\.min-h-\\\[44px\\\]\s*\{[^}]*min-height: 0;/);
    /* Guard vòng trước giữ nguyên: selector 36px vòng 27 và
       summary bỏ chiều cao chạm khi in. */
    expect(print).toMatch(/span\.min-h-\\\[36px\\\]\s*\{[^}]*min-height: 0;/);
    expect(print).toMatch(/main summary\[class\]\s*\{[^}]*min-height: 0;/);
    expect(print).toMatch(
      /main li > label:has\(> input\[type='checkbox'\]\)\s*\{[^}]*min-height: 0;/,
    );
  });

  it('in ấn: nhãn tab đang chọn bỏ cả bề rộng chạm tối thiểu như vòng 33', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /\[role='tab'\]\[aria-selected='true'\]\s*\{[^}]*min-height: 0;[^}]*min-width: 0;/,
    );
    /* Guard vòng trước giữ nguyên: tab chưa chọn vẫn ẩn theo
       danh sách ẩn nút, nhãn đang chọn đậm chữ như tiêu đề. */
    expect(print).toMatch(/\[role='tablist'\]\s*\{[^}]*display: block !important;/);
    expect(print).toMatch(
      /button\.rounded-full\[aria-pressed='true'\]\s*\{[^}]*min-width: 0;/,
    );
  });

  it('guard các vòng S5 trước giữ nguyên: focus 3px, bôi chọn đảo màu, hover nút khóa', () => {
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    expect(code).toMatch(
      /\[class\*='bg-\[#003087\]'\]::selection,\s*\[class\*='bg-\[#003087\]'\] ::selection,\s*\.bg-teal-700::selection,\s*\.bg-teal-700 ::selection\s*\{[^}]*background: var\(--his-mau3-surface\);[^}]*color: var\(--his-mau3-blue\);/,
    );
    expect(code).toMatch(
      /button\.bg-white\[aria-disabled='true'\]\.hover\\:bg-slate-50:not\(\[aria-pressed='true'\]\):hover\s*\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/a\[href='#mrqc-main-content'\]\s*\{[^}]*display: none !important;/);
    expect(print).toMatch(/main a\s*\{[^}]*text-decoration: none;/);
  });
});
