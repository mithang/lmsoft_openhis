import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 13 S5 web-mrqc — globals.css mẫu 3 (một xanh #003087 /
 * trắng / xám, không màu mới, không gradient), một họ duy nhất:
 * viền focus 4px ở prefers-contrast: more bị cắt 1px trong hai
 * khung cuộn dọc của Shell khi màn thấp. Đối chiếu src thật trên
 * nền a1fc4d1b2: liên kết menu thả xuống (nav li > ul, Shell) và
 * menu hệ thống (details > nav) mang focus-visible:outline-2 kèm
 * outline-offset-2. Ở màn thấp (max-height 500px) hai khung này
 * tự cuộn dọc (overflow-y: auto, vòng 4/6) và viền focus vẽ vào
 * trong với outline-offset: -3px (vòng 8, độ ưu tiên 0,2,3 nhờ
 * nhân đôi pseudo-class) — vừa đúng bề dày 3px thường. Nhưng khi
 * người dùng xin tương phản cao hơn, vòng 8 nâng bề dày lên 4px
 * (khối kết hợp forced-colors + contrast vòng 9 cũng 4px) mà
 * offset vẫn -3px, nên 1px viền thò ra ngoài mép mục đầu/cuối
 * và bị mép khung cuộn cắt mất. Khung cuộn ngang đã được lùi đủ
 * -4px ở vòng 8/9, hai khung cuộn dọc bị bỏ sót. Khối kết hợp
 * màn thấp + contrast đứng sau cả khối màn thấp lẫn khối
 * forced-colors/contrast nên thắng offset -3px ở cùng độ ưu
 * tiên, và chỉ áp khi màn thấp — khổ thường giữ offset tách
 * ngoài như cũ.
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

function mediaBlock(query: string): string {
  const start = code.indexOf(query);
  if (start < 0) return '';
  /* Lấy tới dấu đóng khối ở cột 0 đầu tiên sau điểm bắt đầu. */
  const end = code.indexOf('\n}', start);
  return end < 0 ? code.slice(start) : code.slice(start, end);
}

const SHORT_CONTRAST = '@media (max-height: 500px) and (prefers-contrast: more)';

describe('mrqc vòng 13 S5 — viền focus 4px không bị cắt ở menu cuộn dọc màn thấp', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề còn nguyên: màn thấp offset -3px, contrast và forced+contrast dày 4px', () => {
    const short = mediaBlock('@media (max-height: 500px)');
    expect(short).toContain('nav li > ul :focus-visible:focus-visible');
    expect(short).toContain('details > nav :focus-visible:focus-visible');
    expect(short).toContain('outline-offset: -3px');
    expect(mediaBlock('@media (prefers-contrast: more)')).toContain('outline-width: 4px');
    expect(mediaBlock('@media (forced-colors: active) and (prefers-contrast: more)')).toContain(
      'outline-width: 4px',
    );
  });

  it('màn thấp + contrast: cả hai khung cuộn dọc lùi viền đủ -4px', () => {
    const block = mediaBlock(SHORT_CONTRAST);
    expect(block, 'thiếu khối kết hợp màn thấp + prefers-contrast').not.toBe('');
    expect(block).toContain('nav li > ul :focus-visible:focus-visible');
    expect(block).toContain('details > nav :focus-visible:focus-visible');
    expect(block).toContain('outline-offset: -4px');
    /* Không đổi bề dày/màu ở khối này: chỉ bù offset cho đủ 4px. */
    expect(block).not.toContain('outline-width');
    expect(block).not.toContain('outline:');
  });

  it('khối kết hợp đứng sau khối màn thấp và khối forced+contrast để thắng offset -3px', () => {
    const combined = code.indexOf(SHORT_CONTRAST);
    expect(combined).toBeGreaterThan(code.indexOf('@media (max-height: 500px)'));
    expect(combined).toBeGreaterThan(
      code.indexOf('@media (forced-colors: active) and (prefers-contrast: more)'),
    );
    /* Chỉ một khối kết hợp, không nhân bản quy tắc. */
    expect(code.split(SHORT_CONTRAST).length - 1).toBe(1);
  });
});
