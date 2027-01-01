import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 31 S5 web-mrqc — một họ quy tắc forced-colors/hover chưa
 * hiệu lực thật, đếm trên src hiện tại (mẫu 3 giữ nguyên, không
 * màu mới):
 * - Nút Xem của ManageBrowse là AppButton secondary (bg-white kèm
 *   hover:bg-slate-100 ở packages/ui-web) và là nút aria-pressed
 *   duy nhất trong src mang hover nền xám; các nút aria-pressed còn
 *   lại (viên lọc DonXin/TinNhan, gạch chân BllxTree/SysConfig,
 *   Chọn hồ sơ PatientSearch) không có hover nền.
 * - Ở forced-colors, trạng thái đang chọn của nút này là nền
 *   Highlight chữ HighlightText (vòng 3, độ ưu tiên 0,1,0), nhưng
 *   rê chuột lên nút thì utility hover:bg-slate-100 (0,2,0) thắng
 *   nền Highlight trong cascade: nền xám không phải màu hệ thống
 *   nên bị hệ thống ép về ButtonFace, trong khi chữ HighlightText
 *   là màu hệ thống được giữ nguyên — cặp màu bị tách, chữ sáng
 *   trên nền nút sáng (chủ đề tương phản cao sáng) hoặc chữ tối
 *   trên nền nút tối (chủ đề tối) đều gần như vô hình, chỉ còn
 *   viền hover Highlight vòng 10 quanh một nút trống chữ.
 * - Bật kèm prefers-contrast cũng không cứu được: quy tắc hover
 *   vòng 23 ([aria-pressed='true']:hover nền xanh chữ trắng, cũng
 *   0,2,0) thắng nền Highlight vòng 3, xanh/trắng bị ép về
 *   ButtonFace/ButtonText nên nút đang chọn trông hệt nút chưa
 *   chọn đúng lúc rê chuột. Vòng 30 mới sửa cảnh chạm
 *   (hover: none) của cùng nút này, hover chuột thật còn sót.
 * - Quy tắc hover trong chính khối forced-colors (đứng sau khối
 *   prefers-contrast) hòa độ ưu tiên 0,2,0 với cả utility hover
 *   lẫn quy tắc vòng 23 và thắng nhờ thứ tự, trả cặp
 *   Highlight/HighlightText khi rê chuột; cảnh chạm vòng 30 và
 *   máy không forced-colors giữ nguyên như cũ.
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

describe('mrqc vòng 31 S5 — rê chuột ở forced-colors giữ Highlight cho nút Xem đang chọn', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: nút Xem aria-pressed là AppButton secondary hover xám, Highlight vòng 3 thua utility hover', () => {
    expect(manageBrowse).toContain('variant="secondary"');
    expect(manageBrowse).toContain('aria-pressed={selected === row}');
    expect(appButton).toContain(
      "secondary: 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-100",
    );
    /* Cặp Highlight vòng 3 và quy tắc hover xanh vòng 23 đều còn,
       chính độ ưu tiên của chúng tạo ra cảnh tách cặp màu ở trên;
       khối forced-colors đứng sau khối prefers-contrast. */
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\[aria-pressed='true'\][\s\S]*?background: Highlight;[\s\S]*?color: HighlightText;/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[aria-pressed='true'\]:hover\s*\{[^}]*background-color: var\(--his-mau3-blue\);[^}]*color: var\(--his-mau3-surface\);/,
    );
    expect(code.indexOf('@media (forced-colors: active) {')).toBeGreaterThan(
      code.indexOf('@media (prefers-contrast: more) {'),
    );
  });

  it('forced-colors: nút aria-pressed đang chọn giữ nền Highlight chữ HighlightText khi rê chuột', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\[aria-pressed='true'\]:hover\s*\{[^}]*background: Highlight;[^}]*color: HighlightText;/,
    );
    /* Chỉ neo theo trạng thái đang chọn, không đụng nút chưa chọn;
       cảnh chạm vòng 30 vẫn là khối kết hợp riêng đứng sau khối
       hover-none giữ trắng. */
    expect(forced).not.toMatch(/\[aria-pressed='false'\]:hover/);
    const touchForced = mediaBlock('@media (hover: none) and (forced-colors: active) {');
    expect(touchForced).toMatch(
      /\.bg-white\[aria-pressed='true'\]:hover\s*\{[^}]*background: Highlight;[^}]*color: HighlightText;/,
    );
    expect(code.indexOf('@media (hover: none) and (forced-colors: active) {')).toBeGreaterThan(
      code.indexOf('@media (hover: none) {'),
    );
  });

  it('guard các vòng S5 trước giữ nguyên: focus 3px, nút chọn contrast vòng 23, chạm kèm contrast/forced vòng 23/30, in vòng 28/29', () => {
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[aria-pressed='true'\]\s*\{[^}]*background-color: var\(--his-mau3-blue\);[^}]*color: var\(--his-mau3-surface\);/,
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
