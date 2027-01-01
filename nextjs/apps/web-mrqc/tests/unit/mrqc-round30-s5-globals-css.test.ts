import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 30 S5 web-mrqc — một họ quy tắc hover/forced-colors chưa
 * hiệu lực thật, đếm trên src hiện tại (mẫu 3 giữ nguyên, không
 * màu mới):
 * - Nút Xem của ManageBrowse là AppButton secondary (bg-white kèm
 *   hover:bg-slate-100 ở packages/ui-web) và là nút aria-pressed
 *   duy nhất trong src mang cặp class đó; các nút aria-pressed còn
 *   lại (viên lọc DonXin/TinNhan, gạch chân BllxTree/SysConfig,
 *   Chọn hồ sơ PatientSearch) không có hover nền xám.
 * - Ở forced-colors, trạng thái đang chọn của nút này là nền
 *   Highlight chữ HighlightText (vòng 3), nhưng trên máy chỉ chạm
 *   quy tắc giữ trắng vòng 15 (.bg-white.hover:bg-slate-100:hover,
 *   độ ưu tiên 0,3,0, đứng sau khối forced-colors) trả nền trắng
 *   cho nút sau chạm trong khi chữ vẫn HighlightText — cặp màu hệ
 *   thống bị tách, chữ sáng trên nền trắng gần như vô hình ở chủ
 *   đề tương phản cao tối. Vòng 23 đã sửa đúng cảnh này cho
 *   prefers-contrast, forced-colors còn sót.
 * - Khối kết hợp hover-none + forced-colors đứng sau cả khối
 *   hover-none lẫn khối vòng 23 nên khi cả ba chế độ cùng bật,
 *   Highlight vẫn thắng xanh mẫu 3; máy có chuột thật và
 *   forced-colors không chạm giữ nguyên như cũ.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const manageBrowse = readFileSync(
  resolve(__dirname, '../../src/components/ManageBrowse.tsx'),
  'utf8',
);
const appButton = readFileSync(
  resolve(__dirname, '../../../../packages/ui-web/src/AppButton.tsx'),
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

describe('mrqc vòng 30 S5 — máy chỉ chạm kèm forced-colors giữ Highlight cho nút Xem đang chọn', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: nút Xem aria-pressed là AppButton secondary bg-white hover xám', () => {
    expect(manageBrowse).toContain('variant="secondary"');
    expect(manageBrowse).toContain('aria-pressed={selected === row}');
    expect(appButton).toContain(
      "secondary: 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-100",
    );
    /* Quy tắc giữ trắng vòng 15 và cặp Highlight vòng 3 đều còn,
       chính thứ tự của chúng tạo ra cảnh tách cặp màu ở trên. */
    const hoverNone = mediaBlock('@media (hover: none) {');
    expect(hoverNone).toMatch(
      /\.bg-white\.hover\\:bg-slate-100:hover[\s\S]*?background-color: var\(--his-mau3-surface\);/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\[aria-pressed='true'\][\s\S]*?background: Highlight;[\s\S]*?color: HighlightText;/,
    );
    expect(code.indexOf('@media (hover: none) {')).toBeGreaterThan(
      code.indexOf('@media (forced-colors: active) {'),
    );
  });

  it('hover-none + forced-colors: nút đang chọn giữ nền Highlight chữ HighlightText sau chạm', () => {
    const combined = mediaBlock('@media (hover: none) and (forced-colors: active) {');
    expect(combined).toMatch(
      /\.bg-white\[aria-pressed='true'\]:hover\s*\{[^}]*background: Highlight;[^}]*color: HighlightText;/,
    );
    /* Khối kết hợp đứng sau khối hover-none giữ trắng và sau khối
       vòng 23 (hover-none + prefers-contrast) để khi cả ba chế độ
       cùng bật, màu hệ thống thắng xanh mẫu 3; vẫn trước khối in
       để bản in giữ quy tắc in riêng. */
    expect(code.indexOf('@media (hover: none) and (forced-colors: active) {')).toBeGreaterThan(
      code.indexOf('@media (hover: none) and (prefers-contrast: more) {'),
    );
    expect(code.indexOf('@media (hover: none) and (forced-colors: active) {')).toBeLessThan(
      code.indexOf('@media print {'),
    );
    /* Chỉ neo theo nút bg-white đang chọn như vòng 23, không đụng
       nút chưa chọn hay máy có chuột thật. */
    expect(combined).not.toMatch(/\[aria-pressed='false'\]/);
    expect(code).not.toMatch(/@media \(hover: hover\) and \(forced-colors: active\)/);
  });

  it('guard các vòng S5 trước giữ nguyên: focus 3px, giữ trắng hover-none, nút chọn contrast vòng 23, phân trang in vòng 29', () => {
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    const contrastHover = mediaBlock('@media (hover: none) and (prefers-contrast: more) {');
    expect(contrastHover).toMatch(
      /\.bg-white\[aria-pressed='true'\]:hover\s*\{[^}]*background-color: var\(--his-mau3-blue\);[^}]*color: var\(--his-mau3-surface\);/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /input:-webkit-autofill\s*\{[^}]*-webkit-text-fill-color: FieldText;/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/main nav\[aria-label\^='Phân trang'\]\s*\{[^}]*display: block !important;/);
    expect(print).toMatch(
      /main td input\[type='number'\]\s*\{[^}]*display: inline-block !important;/,
    );
    expect(code).toMatch(
      /th,\s*\ntd,\s*\ninput\[type='number'\]\s*\{[^}]*font-variant-numeric: tabular-nums slashed-zero;/,
    );
  });
});
