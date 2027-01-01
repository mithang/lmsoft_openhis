import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 14 S5 web-mrqc — globals.css mẫu 3 (một xanh #003087 /
 * trắng / xám, không màu mới, không gradient), một họ duy nhất:
 * ô outline-none mất bề dày focus 4px khi forced-colors và
 * prefers-contrast: more cùng bật. Đối chiếu src thật trên nền
 * bfe630cc7: 5 ô input/select outline-none kèm focus:ring-2
 * (UsersClient, page) dựa vào box-shadow làm dấu focus. Vòng 11
 * thêm ở khối prefers-contrast selector có type
 * input/select/textarea.outline-none:focus (độ ưu tiên 0,2,1)
 * với shorthand outline 3px. Khối kết hợp forced-colors +
 * contrast vòng 9 chỉ có .outline-none:focus (0,2,0) đặt
 * outline-width: 4px — độ ưu tiên thấp hơn selector có type nên
 * bề dày 4px người dùng đã xin chưa từng áp, viền vẫn 3px dù
 * khối kết hợp đứng sau. Nâng selector trong khối kết hợp lên
 * cùng dạng có type (0,2,1, đứng sau khối contrast) mới thắng
 * được shorthand 3px; forced-colors đơn thuần và contrast đơn
 * thuần giữ nguyên như cũ.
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

const COMBINED = '@media (forced-colors: active) and (prefers-contrast: more)';

describe('mrqc vòng 14 S5 — ô outline-none giữ viền focus 4px khi forced-colors + contrast', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề còn nguyên: contrast selector có type 3px, forced-colors outline-none Highlight', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    expect(contrast).toContain('input.outline-none:focus');
    expect(contrast).toContain('select.outline-none:focus');
    expect(contrast).toContain('textarea.outline-none:focus');
    expect(contrast).toContain('outline: 3px solid var(--his-mau3-blue)');
    const forced = mediaBlock('@media (forced-colors: active)');
    expect(forced).toContain('.outline-none:focus');
    expect(forced).toContain('outline: 3px solid Highlight');
  });

  it('khối kết hợp nâng selector outline-none lên dạng có type để thắng shorthand 3px', () => {
    const block = mediaBlock(COMBINED);
    expect(block, 'thiếu khối kết hợp forced-colors + prefers-contrast').not.toBe('');
    /* Cùng độ ưu tiên 0,2,1 với selector vòng 11 và đứng sau nên
       outline-width 4px mới thật sự áp lên cả ba loại ô nhập. */
    expect(block).toContain('input.outline-none:focus');
    expect(block).toContain('select.outline-none:focus');
    expect(block).toContain('textarea.outline-none:focus');
    expect(block).toContain('outline-width: 4px');
    /* Không đổi màu/offset ở khối này: chỉ bù bề dày cho đủ 4px. */
    expect(block).not.toContain('outline:');
    expect(block).not.toContain('outline-offset: 1px');
  });

  it('khối kết hợp đứng sau khối contrast và chỉ có một khối', () => {
    expect(code.indexOf(COMBINED)).toBeGreaterThan(code.indexOf('@media (prefers-contrast: more)'));
    expect(code.split(COMBINED).length - 1).toBe(1);
  });
});
