import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 35 S5 web-mrqc — hai họ hover của nút khóa aria-disabled
 * còn sót sau vòng 34 (mẫu 3 giữ nguyên, không màu mới), đếm trên
 * src hiện tại:
 * - Vòng 34 mới trung hòa hover:bg-slate-100 của nút phụ gốc
 *   trắng/không nền. Nút chính "Xác nhận lựa chọn" của
 *   UserSelectorClient khóa bằng aria-disabled khi đang tải vẫn
 *   mang hover:bg-[#00215C] trần nên rê chuột thật vào nút đang
 *   khóa nền vẫn đậm lên như nút bấm được; màn chi tiết người
 *   dùng đã khóa hover cùng họ này tại component từ vòng 33 S2
 *   (aria-disabled:hover:bg-[#003087]) và OrgSwitchList gỡ hẳn
 *   class hover khi bận, chỉ màn chọn người dùng chưa theo.
 * - Nút "In hồ sơ" của ToanVanHoSo khóa bằng aria-disabled khi
 *   chưa tải xong/lỗi vẫn mang hover:bg-slate-50 trên gốc
 *   bg-white nên rê chuột thật nền vẫn xám như nút dùng được.
 * - Khối hover-none vòng 15/23 đã trung hòa cảnh dính hover sau
 *   chạm cho cả hai họ (00215C về xanh mẫu 3, slate-50 gốc trắng
 *   giữ trắng) nhưng không phủ chuột thật, đúng cảnh vòng 34.
 * - Trả nền hover của nút khóa về đúng nền gốc (xanh mẫu 3 cho
 *   nút chính, trắng cho nút In hồ sơ), trừ nút aria-pressed
 *   đang chọn để giữ nền chọn của vòng 23/30/31; nút dùng được
 *   và liên kết hover cùng họ giữ nguyên sắc hover.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const userSelector = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);
const toanVan = readFileSync(resolve(__dirname, '../../src/components/ToanVanHoSo.tsx'), 'utf8');
const userDetail = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/[account]/UserDetailClient.tsx'),
  'utf8',
);
const orgSwitch = readFileSync(
  resolve(__dirname, '../../src/components/OrgSwitchList.tsx'),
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

describe('mrqc vòng 35 S5 — nút khóa aria-disabled họ xanh đậm và slate-50 không đổi nền khi rê chuột', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: hai nút khóa còn hover trần, hai màn anh em đã khóa hover', () => {
    /* UserSelectorClient: nút chính gốc xanh mẫu 3, hover đậm
       hơn, khóa chỉ bằng aria-disabled + opacity khi đang tải,
       không có aria-disabled:hover:. */
    expect(userSelector).toContain('aria-disabled={loading || undefined}');
    expect(userSelector).toContain(
      'rounded-md bg-[#003087] px-4 py-2 text-sm font-semibold text-white hover:bg-[#00215C]',
    );
    expect(userSelector).not.toContain('aria-disabled:hover:');
    /* ToanVanHoSo: nút In hồ sơ gốc bg-white, hover slate-50,
       khóa bằng aria-disabled khi chưa in được. */
    expect(toanVan).toContain('aria-disabled={printUnavailable || undefined}');
    expect(toanVan).toContain('bg-white px-3 text-sm font-medium text-[#003087] hover:bg-slate-50');
    expect(toanVan).not.toContain('aria-disabled:hover:');
    /* Màn chi tiết người dùng đã khóa hover họ xanh đậm tại
       component từ vòng 33 S2, OrgSwitchList gỡ class hover khi
       bận — hai mẫu đúng mà hai nút trên chưa theo. */
    expect(userDetail).toContain('aria-disabled:hover:bg-[#003087]');
    expect(orgSwitch).toContain("busyId !== null ? 'cursor-not-allowed opacity-50' : 'hover:bg-[#00205c]'");
    /* Cảnh dính hover sau chạm của cả hai họ đã được khối
       hover-none trung hòa, chỉ chuột thật còn hở. */
    const hoverNone = mediaBlock('@media (hover: none) {');
    expect(hoverNone).toMatch(
      /\[class\*='hover:bg-'\]\[class\*='00215C'\]:hover\s*\{[^}]*background-color: var\(--his-mau3-blue\);/,
    );
    expect(hoverNone).toMatch(
      /\.bg-white\.hover\\:bg-slate-50:hover\s*\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
  });

  it('nút chính khóa giữ nền xanh mẫu 3 khi rê chuột, trừ nút đang chọn aria-pressed', () => {
    expect(code).toMatch(
      /button\[aria-disabled='true'\]\[class\*='hover:bg-'\]\[class\*='00215C'\]:not\(\[aria-pressed='true'\]\):hover\s*\{[^}]*background-color: var\(--his-mau3-blue\);/,
    );
  });

  it('nút In hồ sơ khóa gốc trắng giữ nền trắng khi rê chuột, trừ nút đang chọn aria-pressed', () => {
    expect(code).toMatch(
      /button\.bg-white\[aria-disabled='true'\]\.hover\\:bg-slate-50:not\(\[aria-pressed='true'\]\):hover\s*\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
    /* Chỉ nút khóa bị trung hòa: hover slate-50 của nút/hàng
       dùng được (nhuộm về nền mẫu 3 vòng 25) giữ nguyên. */
    expect(code).toMatch(
      /\.hover\\:bg-slate-50:hover\s*\{[^}]*background-color: var\(--his-mau3-bg\);/,
    );
  });

  it('guard các vòng S5 trước giữ nguyên: slate-100 vòng 34, forced-colors, contrast, in, màn thấp, focus 3px', () => {
    expect(code).toMatch(
      /button\.bg-white\[aria-disabled='true'\]\.hover\\:bg-slate-100:not\(\[aria-pressed='true'\]\):hover\s*\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
    expect(code).toMatch(
      /button\[aria-disabled='true'\]\.hover\\:bg-slate-100:not\(\.bg-white\):not\(\[aria-pressed='true'\]\):hover\s*\{[^}]*background-color: transparent;/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /button\[aria-disabled='true'\]:hover:not\(:focus-visible\)\s*\{[^}]*outline: none;/,
    );
    expect(forced).toMatch(
      /\[aria-pressed='true'\]:hover\s*\{[^}]*background: Highlight;[^}]*color: HighlightText;/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[aria-pressed='true'\]:hover\s*\{[^}]*background-color: var\(--his-mau3-blue\);/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/main button\.underline\s*\{[^}]*min-width: 0;/);
    expect(print).toMatch(/outline: none !important;/);
    const lowScreen = mediaBlock('@media (max-height: 500px) {');
    expect(lowScreen).toMatch(/outline-offset: -3px;/);
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
  });
});
