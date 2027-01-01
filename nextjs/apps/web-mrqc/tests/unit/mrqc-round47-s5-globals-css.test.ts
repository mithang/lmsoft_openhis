import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 47 S5 web-mrqc — nút chính AppButton bị khóa mất cặp màu
 * hệ thống ở forced-colors (mẫu 3 giữ nguyên, không màu mới),
 * đếm trên src hiện tại:
 * - Nút chính (biến thể mặc định khắp portal) khóa bằng
 *   aria-disabled ở nhiều chỗ thật: Phê duyệt khi chưa chọn đơn
 *   (DonXinClient), Đăng nhập/Tìm kiếm/Gửi khi đang tải
 *   (LoginForm, PatientSearch, TinNhanClient…), và AppButton còn
 *   khóa thật bằng disabled khi loading.
 * - Trong khối forced-colors, .bg-teal-700 vòng 1 trả nền
 *   Highlight, còn danh sách nút khóa vòng 4 trả chữ GrayText
 *   (hòa độ ưu tiên 0,1,0 với aria-disabled và đứng sau nên
 *   thắng; button:disabled 0,1,1 thắng hẳn) — nhưng không quy
 *   tắc nào trả nền, nên nút khóa mang nền Highlight của trạng
 *   thái đang chọn với chữ GrayText: cặp màu hệ thống bị tách,
 *   chữ xám trên nền chọn tương phản thấp và nút khóa trông hệt
 *   nút đang chọn. Vòng 46 mới loại trừ nút khóa khỏi quy tắc
 *   hover, chưa phủ trạng thái khóa thường.
 * - Quy tắc ghép trả nền về ButtonFace cùng chữ GrayText cho cả
 *   hai họ khóa, độ ưu tiên 0,2,0 thắng .bg-teal-700; nút chính
 *   dùng được giữ Highlight/HighlightText và hover vòng 46.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const appButton = readFileSync(
  resolve(__dirname, '../../../../packages/ui-web/src/AppButton.tsx'),
  'utf8',
);
const donXin = readFileSync(
  resolve(__dirname, '../../src/components/DonXinClient.tsx'),
  'utf8',
);
const loginForm = readFileSync(
  resolve(__dirname, '../../src/components/LoginForm.tsx'),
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

/* Vùng mã thường trước khối media đầu tiên. */
const baseRegion = code.slice(0, code.indexOf('@media (max-width: 767px)'));

const PRIMARY_LOCKED =
  /\.bg-teal-700:disabled,\s*\.bg-teal-700\[aria-disabled='true'\]\s*\{\s*background: ButtonFace;\s*color: GrayText;\s*\}/;

describe('mrqc vòng 47 S5 — nút chính bị khóa về ButtonFace/GrayText ở forced-colors', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: nút chính khóa bằng aria-disabled và disabled thật', () => {
    /* Biến thể primary của AppButton là nút chính khắp portal,
       khóa thật khi disabled/loading. */
    expect(appButton).toContain(
      "primary: 'bg-teal-700 text-white hover:bg-teal-800 focus-visible:ring-[#003087]'",
    );
    expect(appButton).toContain('disabled={disabled || loading}');
    /* Phê duyệt khóa khi chưa chọn đơn, Đăng nhập khóa khi tải. */
    expect(donXin).toContain(
      "aria-disabled={approving || checked.size === 0 || undefined}",
    );
    expect(loginForm).toContain('aria-disabled={loading || undefined}');
    /* Trong forced-colors nền nút chính là Highlight còn chữ nút
       khóa là GrayText: hai quy tắc tiền đề của cảnh tách cặp. */
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\.bg-teal-700\s*\{\s*background: Highlight;\s*color: HighlightText;\s*\}/,
    );
    expect(forced).toMatch(/\[aria-disabled='true'\]\s*\{[^}]*color: GrayText;/);
  });

  it('nút chính khóa ở forced-colors về ButtonFace/GrayText, nút dùng được giữ Highlight', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(PRIMARY_LOCKED);
    /* Đứng sau quy tắc nền Highlight thường và sau danh sách nút
       khóa trong cùng khối. */
    expect(forced.indexOf('.bg-teal-700:disabled')).toBeGreaterThan(
      forced.indexOf('.bg-teal-700 {'),
    );
    expect(forced.indexOf('.bg-teal-700:disabled')).toBeGreaterThan(
      forced.indexOf("[aria-disabled='true'] {"),
    );
    /* Chỉ ở forced-colors: chế độ thường và bản in không mang
       quy tắc khóa hệ thống này. */
    expect(baseRegion).not.toMatch(PRIMARY_LOCKED);
    const print = mediaBlock('@media print {');
    expect(print).not.toMatch(PRIMARY_LOCKED);
  });

  it('guard các vòng S5 trước giữ nguyên: hover nút chính vòng 46, nút khóa tương phản vòng 45, ô kiểm khung cuộn vòng 44', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\.bg-teal-700:not\(:disabled\):not\(\[aria-disabled='true'\]\):hover\s*\{\s*background: Highlight;\s*color: HighlightText;\s*\}/,
    );
    expect(forced).toMatch(
      /button\[aria-disabled='true'\]:hover:not\(:focus-visible\)\s*\{\s*outline: none;\s*\}/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /button\[aria-disabled='true'\]:not\(:focus-visible\),\s*button:disabled:not\(:focus-visible\)\s*\{\s*outline: 2px dashed currentColor;/,
    );
    expect(code).toMatch(
      /\.overflow-x-auto input\[type='checkbox'\]:focus-visible:focus-visible,\s*\.overflow-auto input\[type='checkbox'\]:focus-visible:focus-visible\s*\{\s*outline-offset: 2px;\s*\}/,
    );
  });
});
