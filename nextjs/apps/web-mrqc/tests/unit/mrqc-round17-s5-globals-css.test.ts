import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 17 S5 web-mrqc — globals.css mẫu 3 (một xanh #003087 /
 * trắng / xám, không màu mới, không gradient), một họ duy nhất:
 * viền ô nhập dày gấp đôi ở prefers-contrast more chưa từng có
 * hiệu lực. Vòng 4 thêm `input, select, textarea
 * { border-width: 2px }` (độ ưu tiên 0,0,1), nhưng mọi ô nhập
 * thật trong src đều mang utility `border` của Tailwind
 * (`.border { border-width: 1px }`, độ ưu tiên 0,1,0) — cả sáu
 * inputCls dùng chung (SysConfigClient, SsoAdminGrids,
 * ChamDiemClient, HangMucClient, StaffByDuty, TinNhanClient)
 * lẫn ô nhập lẻ ở LoginForm/UsersClient/ManageBrowse đều là
 * `border border-slate-300`, nên class thắng selector trần bất
 * kể thứ tự và viền vẫn chỉ dày 1px đúng ở chế độ người dùng đã
 * xin tương phản cao hơn. Màu viền thì đã đậm lên thật nhờ token
 * --his-mau3-control-border nâng ở vòng 3, chỉ bề dày là mất.
 * Sửa tối thiểu như vòng 5/6/11 đã làm cho cỡ chữ và đệm: thêm
 * bản [class] (0,1,1) thắng utility `border`, giữ nguyên quy
 * tắc trần cho ô nhập không class. Bản [class] phải loại trừ
 * aria-invalid='true' bằng :not(...) để không đè bề dày 3px
 * dashed của vòng 7 (selector thuộc tính trần 0,1,0, hòa utility
 * `border` và thắng nhờ đứng sau utilities) — ô lỗi giữ nguyên
 * dấu hiệu hình dạng dày hơn ô thường.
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
  "input[class]:not([aria-invalid='true'])",
  "select[class]:not([aria-invalid='true'])",
  "textarea[class]:not([aria-invalid='true'])",
];

describe('mrqc vòng 17 S5 — viền ô nhập 2px ở prefers-contrast thắng utility border', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề còn nguyên: quy tắc trần vòng 4 và token viền điều khiển vòng 3', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    expect(contrast).toMatch(
      /input,\s*select,\s*textarea\s*\{[^}]*border-width:\s*2px;/,
    );
    expect(contrast).toContain('--his-mau3-control-border: var(--his-mau3-text)');
  });

  it('prefers-contrast more: bản [class] thắng utility border 0,1,0 cho cả ba loại ô', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    for (const selector of STRONG_SELECTORS) {
      expect(contrast, `thiếu ${selector} ở prefers-contrast`).toContain(selector);
    }
    /* Ba selector mạnh phải chung một quy tắc border-width: 2px
       thật, đứng sau quy tắc trần vòng 4 trong cùng khối. */
    expect(contrast).toMatch(
      /input\[class\]:not\(\[aria-invalid='true'\]\),\s*select\[class\]:not\(\[aria-invalid='true'\]\),\s*textarea\[class\]:not\(\[aria-invalid='true'\]\)\s*\{[^}]*border-width:\s*2px;/,
    );
    expect(contrast.indexOf('input[class]')).toBeGreaterThan(
      contrast.indexOf('border-width: 2px'),
    );
  });

  it('ô lỗi aria-invalid giữ viền 3px dashed vòng 7, không bị bản [class] đè', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    /* Loại trừ bằng :not ở cả ba selector mạnh là điều kiện để
       quy tắc aria-invalid trần (0,1,0) còn áp được bề dày 3px. */
    expect(contrast.split(":not([aria-invalid='true'])").length - 1).toBe(3);
    expect(contrast).toMatch(
      /\[aria-invalid='true'\]\s*\{[^}]*border-width:\s*3px;[^}]*border-style:\s*dashed;/,
    );
    /* Quy tắc aria-invalid vẫn đứng sau quy tắc mạnh trong khối. */
    expect(contrast.indexOf("[aria-invalid='true'] {")).toBeGreaterThan(
      contrast.indexOf('input[class]'),
    );
  });
});
