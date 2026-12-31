import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 12 S5 web-mrqc — globals.css mẫu 3 (một xanh #003087 /
 * trắng / xám, không màu mới, không gradient), một họ duy nhất:
 * viền focus bàn phím ở chế độ thường phải thắng utility của
 * component. Đối chiếu src thật trên nền b9040e037: 81 chỗ dùng
 * focus-visible:outline-2 kèm focus-visible:outline-offset-2
 * (và 1 skip-link ở Shell dùng focus:outline-2). Utility đó có
 * độ ưu tiên 0,2,0 (class + pseudo-class) trong khi quy tắc toàn
 * cục vòng 1 chỉ là :focus-visible trần 0,1,0, nên bề dày 3px
 * đã tuyên bố chưa từng áp ở 81 chỗ đó — viền thực tế chỉ 2px.
 * Vòng 8 đã nhân đôi pseudo-class cho prefers-contrast và
 * forced-colors nhưng bỏ sót chế độ thường. Nhân đôi ở quy tắc
 * nền đưa độ ưu tiên lên 0,2,0, hòa utility và thắng nhờ đứng
 * sau @tailwind utilities; các ngoại lệ (khung cuộn ngang/màn
 * thấp vẽ viền vào trong, đích skip-link main không viền,
 * contrast 4px, forced-colors Highlight) phải giữ nguyên thứ
 * bậc đó: selector khung cuộn ngang hòa 0,2,0 với quy tắc nền
 * mới và thắng nhờ đứng sau, offset -4px của contrast cũng hòa
 * và đứng sau offset -3px nền nên không cần đổi selector.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');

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

/* Vùng quy tắc nền: mọi thứ trước khối @media đầu tiên, để khẳng
   định về chế độ thường không khớp nhầm khối contrast/forced. */
const baseRegion = code.slice(0, code.indexOf('@media'));

function mediaBlock(query: string): string {
  const start = code.indexOf(query);
  if (start < 0) return '';
  /* Lấy tới dấu đóng khối ở cột 0 đầu tiên sau điểm bắt đầu. */
  const end = code.indexOf('\n}', start);
  return end < 0 ? code.slice(start) : code.slice(start, end);
}

describe('mrqc vòng 12 S5 — viền focus-visible thắng utility ở chế độ thường', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('quy tắc nền nhân đôi pseudo-class, đứng sau utilities, viền 3px xanh mẫu 3', () => {
    const base = baseRegion.indexOf(':focus-visible:focus-visible {');
    expect(base).toBeGreaterThan(baseRegion.indexOf('@tailwind utilities'));
    expect(baseRegion.slice(base)).toMatch(
      /^:focus-visible:focus-visible \{\s*outline: 3px solid var\(--his-mau3-blue\);\s*outline-offset: 2px;\s*\}/,
    );
    /* Không còn quy tắc nền trần 0,1,0 thua utility outline-2. */
    expect(baseRegion).not.toMatch(/(^|\n):focus-visible \{/);
  });

  it('ngoại lệ khung cuộn ngang và đích skip-link giữ thứ bậc trên quy tắc nền', () => {
    const base = baseRegion.indexOf(':focus-visible:focus-visible {');
    /* Khung cuộn ngang: selector hòa 0,2,0 với quy tắc nền nhân
       đôi và utility offset-2, đứng sau cả hai nên offset vẽ
       vào trong vẫn thắng. */
    const overflow = baseRegion.indexOf('.overflow-x-auto :focus-visible {');
    expect(overflow).toBeGreaterThan(base);
    expect(baseRegion.slice(overflow)).toMatch(
      /^\.overflow-x-auto :focus-visible \{\s*outline-offset: -3px;\s*\}/,
    );
    /* Đích skip-link là toàn bộ main, không vẽ viền quanh nội
       dung; main[tabindex] kèm :focus có độ ưu tiên 0,2,1 nên
       vẫn trên quy tắc nền nhân đôi 0,2,0. */
    expect(baseRegion).toMatch(/main\[tabindex='-1'\]:focus \{\s*outline: none;\s*\}/);
  });

  it('contrast 4px, forced-colors Highlight và màn thấp vẫn thắng quy tắc nền mới', () => {
    const base = baseRegion.indexOf(':focus-visible:focus-visible {');
    expect(base).toBeGreaterThan(-1);
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    expect(code.indexOf('@media (prefers-contrast: more)')).toBeGreaterThan(base);
    expect(contrast).toMatch(/:focus-visible:focus-visible \{\s*outline-width: 4px;\s*\}/);
    /* Offset -4px hòa độ ưu tiên với offset -3px nền và đứng
       sau trong tệp nên vẫn thắng ở chế độ tương phản cao. */
    expect(contrast).toMatch(
      /\.overflow-x-auto :focus-visible \{\s*outline-offset: -4px;\s*\}/,
    );
    const forced = mediaBlock('@media (forced-colors: active)');
    expect(code.indexOf('@media (forced-colors: active)')).toBeGreaterThan(base);
    expect(forced).toMatch(
      /:focus-visible:focus-visible \{\s*outline: 3px solid Highlight;\s*outline-offset: 2px;\s*\}/,
    );
    expect(forced).toMatch(
      /\.overflow-x-auto :focus-visible:focus-visible \{\s*outline-offset: -3px;\s*\}/,
    );
    expect(forced).toMatch(/main\[tabindex='-1'\]:focus-visible \{\s*outline: none;\s*\}/);
    /* Kết hợp forced-colors + contrast vẫn trả bề dày 4px. */
    const combined = mediaBlock('@media (forced-colors: active) and (prefers-contrast: more)');
    expect(combined).toMatch(/:focus-visible:focus-visible \{\s*outline-width: 4px;\s*\}/);
    expect(combined).toMatch(
      /\.overflow-x-auto :focus-visible:focus-visible \{\s*outline-offset: -4px;\s*\}/,
    );
    /* Màn thấp: menu thả xuống/menu hệ thống vẽ viền vào trong. */
    const low = mediaBlock('@media (max-height: 500px)');
    expect(low).toMatch(
      /nav li > ul :focus-visible:focus-visible,\s*details > nav :focus-visible:focus-visible \{\s*outline-offset: -3px;\s*\}/,
    );
  });
});
