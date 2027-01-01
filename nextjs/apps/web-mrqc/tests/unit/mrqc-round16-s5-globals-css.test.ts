import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 16 S5 web-mrqc — globals.css mẫu 3 (một xanh #003087 /
 * trắng / xám, không màu mới, không gradient), một họ duy nhất:
 * trả opacity cho phần tử khóa ở prefers-contrast more và
 * forced-colors chưa từng có hiệu lực ở đúng các nút mang utility
 * biến thể. Vòng 6 thêm `button:disabled { opacity: 1 }` (độ ưu
 * tiên 0,1,1) và vòng 11 thêm `[aria-disabled='true']` (0,1,0),
 * nhưng Tailwind biên dịch disabled:opacity-40/50 thành
 * `.disabled\:opacity-40:disabled` (0,2,0) và
 * aria-disabled:opacity-50 thành
 * `.aria-disabled\:opacity-50[aria-disabled="true"]` (0,2,0) —
 * cả hai đều thắng quy tắc trả opacity, nên nút phân trang
 * UsersClient (disabled:opacity-40), nút SsoAdminGrids
 * (disabled:opacity-50, aria-disabled:opacity-50), nút cây
 * BllxTree (aria-disabled:opacity-50) và mọi AppButton của ui-web
 * (disabled:opacity-50) vẫn mờ 40–50% chồng lên chữ xám/GrayText
 * đúng ở hai chế độ người dùng xin rõ hơn. Quy tắc gốc chỉ thắng
 * class opacity-50 trần (hòa 0,1,0, đứng sau utilities). Sửa tối
 * thiểu: giữ nguyên quy tắc gốc, thêm selector nhân đôi
 * pseudo-class/thuộc tính trong cùng hai khối — 0,2,1 thắng
 * utility disabled, 0,2,0 hòa utility aria-disabled và thắng nhờ
 * đứng sau @tailwind utilities như các vòng trước.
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

const STRONG_SELECTORS = [
  'button:disabled:disabled',
  'input:disabled:disabled',
  'select:disabled:disabled',
  'textarea:disabled:disabled',
  "[aria-disabled='true'][aria-disabled='true']",
];

describe('mrqc vòng 16 S5 — trả opacity phần tử khóa thắng utility biến thể', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề còn nguyên: quy tắc trả opacity yếu vòng 6/11 vẫn ở cả hai khối', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    const forced = mediaBlock('@media (forced-colors: active)');
    expect(contrast).toMatch(/button:disabled[^{]*\{[^}]*opacity:\s*1/);
    expect(contrast).toMatch(/\[aria-disabled='true'\]\s*\{[^}]*opacity:\s*1;/);
    expect(forced).toMatch(/button:disabled[^{]*\{[^}]*opacity:\s*1/);
    expect(forced).toMatch(/\[aria-disabled='true'\][^{]*\{[^}]*color:\s*GrayText/);
  });

  it('prefers-contrast more: selector nhân đôi trả opacity thắng utility 0,2,0', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    for (const selector of STRONG_SELECTORS) {
      expect(contrast, `thiếu ${selector} ở prefers-contrast`).toContain(selector);
    }
    /* Quy tắc mạnh phải là một quy tắc opacity: 1 thật, đứng sau
       quy tắc aria-disabled yếu vòng 11 trong cùng khối. */
    expect(contrast).toMatch(
      /button:disabled:disabled[\s\S]*?\[aria-disabled='true'\]\[aria-disabled='true'\]\s*\{[^}]*opacity:\s*1;/,
    );
    expect(contrast.indexOf('button:disabled:disabled')).toBeGreaterThan(
      contrast.indexOf("[aria-disabled='true'] {"),
    );
  });

  it('forced-colors: selector nhân đôi trả opacity, chữ khóa vẫn GrayText', () => {
    const forced = mediaBlock('@media (forced-colors: active)');
    for (const selector of STRONG_SELECTORS) {
      expect(forced, `thiếu ${selector} ở forced-colors`).toContain(selector);
    }
    expect(forced).toMatch(
      /button:disabled:disabled[\s\S]*?\[aria-disabled='true'\]\[aria-disabled='true'\]\s*\{[^}]*opacity:\s*1;/,
    );
    /* Đứng sau danh sách disabled gốc vòng 2/6 trong cùng khối. */
    expect(forced.indexOf('button:disabled:disabled')).toBeGreaterThan(
      forced.indexOf('color: GrayText'),
    );
  });
});
