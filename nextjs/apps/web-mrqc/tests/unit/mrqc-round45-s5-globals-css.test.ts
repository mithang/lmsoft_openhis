import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 45 S5 web-mrqc — nút khóa mất dấu hiệu ở prefers-contrast
 * (mẫu 3 giữ nguyên, không màu mới), đếm trên src hiện tại:
 * - Ở chế độ thường nút khóa phân biệt bằng độ mờ: AppButton và
 *   nút trần mang opacity-50 khi aria-disabled (nút Phê duyệt
 *   DonXinClient khóa khi chưa chọn đơn), nút phân trang
 *   UsersClient dùng aria-disabled:opacity-40.
 * - Vòng 6/11/16 trả opacity về 1 trong khối prefers-contrast
 *   để chữ không bị mờ thêm khi người dùng đã xin tương phản
 *   cao hơn, nhưng không để lại dấu hiệu thay thế nào: nút
 *   chính xanh chữ trắng, nút phụ trắng viền xám và nút phân
 *   trang khóa trông hệt nút bấm được, chỉ còn cursor
 *   not-allowed khi rê chuột (bàn phím/chạm không thấy).
 *   Forced-colors không mắc lỗi này vì chữ khóa về GrayText.
 * - Thêm dấu hiệu hình dạng như viền đứt nét của ô aria-invalid
 *   vòng 7/22: viền đứt nét 2px vẽ vào trong nút theo màu chữ
 *   của chính nút (currentColor — trắng trên nút chính xanh,
 *   chữ chính trên nút phụ trắng), không thêm màu mới, không
 *   đổi kích thước nút. Loại trừ lúc focus bàn phím để viền
 *   focus liền 4px vòng 8 giữ nguyên; ô kiểm aria-disabled đã
 *   có accent-color chữ phụ vòng 27 nên không đụng.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const donXin = readFileSync(
  resolve(__dirname, '../../src/components/DonXinClient.tsx'),
  'utf8',
);
const users = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/UsersClient.tsx'),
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

const DISABLED_DASHED =
  /button\[aria-disabled='true'\]:not\(:focus-visible\),\s*button:disabled:not\(:focus-visible\)\s*\{\s*outline: 2px dashed currentColor;\s*outline-offset: -2px;\s*\}/;

describe('mrqc vòng 45 S5 — nút khóa còn dấu hiệu ở prefers-contrast', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: nút khóa chỉ khác nút thường ở độ mờ, khối tương phản gỡ độ mờ đó', () => {
    /* Nút chính khóa khi chưa chọn đơn và nút phân trang khóa
       ở trang biên đều chỉ mờ đi, class còn lại không đổi. */
    expect(donXin).toContain(
      "aria-disabled={approving || checked.size === 0 || undefined}",
    );
    expect(donXin).toContain(
      "${approving || checked.size === 0 ? 'cursor-not-allowed opacity-50' : ''}",
    );
    expect(users).toContain('aria-disabled:cursor-not-allowed aria-disabled:opacity-40');
    /* Hai quy tắc trả opacity vòng 6/11/16 là nửa còn lại của
       khiếm khuyết; forced-colors đã có GrayText nên không cần. */
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /button:disabled:disabled,[\s\S]*?\[aria-disabled='true'\]\[aria-disabled='true'\]\s*\{\s*opacity: 1;\s*\}/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(/\[aria-disabled='true'\]\s*\{\s*color: GrayText;/);
  });

  it('nút khóa có viền đứt nét vẽ vào trong ở prefers-contrast, focus liền 4px giữ nguyên', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(DISABLED_DASHED);
    /* Đứng sau quy tắc trả opacity và loại trừ focus-visible
       nên viền focus 4px vòng 8 không bị viền đứt nét đè. */
    expect(contrast.indexOf("button[aria-disabled='true']:not(:focus-visible)")).toBeGreaterThan(
      contrast.indexOf("[aria-disabled='true'][aria-disabled='true']"),
    );
    expect(contrast).toMatch(/:focus-visible:focus-visible\s*\{\s*outline-width: 4px;\s*\}/);
    /* Chỉ ở khối tương phản: chế độ thường giữ độ mờ làm dấu
       hiệu, forced-colors giữ GrayText, bản in không mang
       viền đứt nét của nút khóa lên giấy. */
    expect(baseRegion).not.toMatch(DISABLED_DASHED);
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).not.toMatch(DISABLED_DASHED);
    const print = mediaBlock('@media print {');
    expect(print).not.toMatch(DISABLED_DASHED);
  });

  it('guard các vòng S5 trước giữ nguyên: ô kiểm khung cuộn, nút đang chọn, vùng sống', () => {
    expect(code).toMatch(
      /\.overflow-x-auto input\[type='checkbox'\]:focus-visible:focus-visible,\s*\.overflow-auto input\[type='checkbox'\]:focus-visible:focus-visible\s*\{\s*outline-offset: 2px;\s*\}/,
    );
    expect(code).toMatch(
      /\.overflow-x-auto \[aria-pressed='true'\]:focus-visible\s*\{\s*outline-color: var\(--his-mau3-surface\);\s*\}/,
    );
    expect(code).toMatch(
      /span\[role='alert'\]:not\(\[class\*='bg-'\]\),\s*span\[role='status'\]:not\(\[class\*='bg-'\]\),\s*p\[role='alert'\]:not\(\[class\*='bg-'\]\),\s*p\[role='status'\]:not\(\[class\*='bg-'\]\)\s*\{\s*border: none;\s*\}/,
    );
  });
});
