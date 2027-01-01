import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 48 S5 web-mrqc — ô kiểm bị khóa mất dấu phân biệt ở
 * prefers-contrast (mẫu 3 giữ nguyên, không màu mới), đếm trên
 * src hiện tại:
 * - Ô kiểm vai trò của UserDetailClient khóa bằng aria-disabled
 *   khi đang lưu/xác nhận; vòng 27 S5 trả accent-color của nó về
 *   token chữ phụ để khác ô bấm được (xanh mẫu 3), và ghi rõ ở
 *   prefers-contrast token chữ phụ đậm lên mức chữ chính.
 * - Chính việc đậm token đó làm dấu phân biệt bị đảo ở chế độ
 *   này: ô khóa mang dấu tích gần đen của chữ chính, đậm hơn cả
 *   xanh mẫu 3 của ô bấm được, nhãn đi kèm vẫn chữ chính đầy đủ
 *   và không có opacity nào bị trả như nút khóa vòng 45 — ô khóa
 *   trông mạnh hơn ô thường, chỉ còn cursor not-allowed khi rê
 *   chuột. Forced-colors đã có GrayText nên không mắc cảnh này.
 * - Viền đứt nét theo màu chữ của chính ô làm dấu hiệu hình dạng
 *   như nút khóa vòng 45 và ô aria-invalid vòng 7, tách ra ngoài
 *   2px vì hộp ô kiểm chỉ 20px (viền vẽ vào trong như nút sẽ đè
 *   mặt hộp/dấu tích), nhãn chạm 44px và khoảng gap-2 quanh ô đủ
 *   chỗ. Loại trừ lúc focus bàn phím để viền focus liền 4px vòng
 *   8 giữ nguyên; khi bật kèm forced-colors, currentColor là
 *   GrayText của danh sách khóa nên viền vẫn theo màu hệ thống.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const userDetail = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/[account]/UserDetailClient.tsx'),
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

const LOCKED_CHECKBOX =
  /input\[type='checkbox'\]\[aria-disabled='true'\]:not\(:focus-visible\)\s*\{\s*outline: 2px dashed currentColor;\s*outline-offset: 2px;\s*\}/;

describe('mrqc vòng 48 S5 — ô kiểm bị khóa còn dấu hiệu ở prefers-contrast', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: ô kiểm vai trò khóa bằng aria-disabled, accent chữ phụ bị nâng thành chữ chính ở prefers-contrast', () => {
    /* Ô kiểm vai trò khóa khi đang lưu/xác nhận, vẫn Tab tới được. */
    expect(userDetail).toContain("aria-disabled={saving || confirming || undefined}");
    expect(userDetail).toContain('h-5 w-5 shrink-0 accent-[#003087]');
    /* Vòng 27: accent ô khóa về token chữ phụ ở chế độ thường. */
    expect(baseRegion).toMatch(
      /input\[type='checkbox'\]\[aria-disabled='true'\]\s*\{\s*accent-color: var\(--his-mau3-muted\);\s*\}/,
    );
    /* Khối prefers-contrast nâng token chữ phụ lên chữ chính nên
       dấu tích ô khóa đậm hơn xanh mẫu 3 của ô bấm được. */
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(/--his-mau3-muted: var\(--his-mau3-text\);/);
    /* Nút khóa đã có viền đứt nét vòng 45, ô kiểm chưa được phủ. */
    expect(contrast).toMatch(
      /button\[aria-disabled='true'\]:not\(:focus-visible\),\s*button:disabled:not\(:focus-visible\)\s*\{\s*outline: 2px dashed currentColor;/,
    );
  });

  it('ô kiểm khóa ở prefers-contrast có viền đứt nét tách ngoài, focus bàn phím giữ viền liền', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(LOCKED_CHECKBOX);
    /* Đứng sau quy tắc viền đứt nét của nút khóa vòng 45 trong
       cùng khối, cùng họ dấu hiệu hình dạng. */
    expect(contrast.indexOf("input[type='checkbox'][aria-disabled='true']")).toBeGreaterThan(
      contrast.indexOf("button[aria-disabled='true']:not(:focus-visible)"),
    );
    /* Chỉ ở prefers-contrast: chế độ thường giữ accent chữ phụ
       vòng 27, bản in ô kiểm đã ẩn cùng mọi input. */
    expect(baseRegion).not.toMatch(LOCKED_CHECKBOX);
    const print = mediaBlock('@media print {');
    expect(print).not.toMatch(LOCKED_CHECKBOX);
  });

  it('guard các vòng S5 trước giữ nguyên: nút chính khóa vòng 47, hover nút chính vòng 46, ô kiểm khung cuộn vòng 44', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\.bg-teal-700:disabled,\s*\.bg-teal-700\[aria-disabled='true'\]\s*\{\s*background: ButtonFace;\s*color: GrayText;\s*\}/,
    );
    expect(forced).toMatch(
      /\.bg-teal-700:not\(:disabled\):not\(\[aria-disabled='true'\]\):hover\s*\{\s*background: Highlight;\s*color: HighlightText;\s*\}/,
    );
    expect(forced).toMatch(
      /input\[type='checkbox'\]\[aria-disabled='true'\]\s*\{\s*accent-color: GrayText;\s*\}/,
    );
    expect(code).toMatch(
      /\.overflow-x-auto input\[type='checkbox'\]:focus-visible:focus-visible,\s*\.overflow-auto input\[type='checkbox'\]:focus-visible:focus-visible\s*\{\s*outline-offset: 2px;\s*\}/,
    );
  });
});
