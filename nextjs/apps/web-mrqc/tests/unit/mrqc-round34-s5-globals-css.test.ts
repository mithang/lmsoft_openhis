import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 34 S5 web-mrqc — nút khóa aria-disabled còn đổi nền khi rê
 * chuột như nút dùng được (mẫu 3 giữ nguyên, không màu mới), đếm
 * trên src hiện tại:
 * - Vòng 33 S2 mới khóa hover cho btnPrimary/btnGhost của màn chi
 *   tiết người dùng bằng aria-disabled:hover: trong component.
 *   Các nút aria-disabled còn lại mang hover:bg-slate-100 mà
 *   không có lớp khóa hover tương ứng: nút Trước/Sau của
 *   UsersClient (gốc không nền), ghostCls phân trang của
 *   SsoAdminGrids (gốc bg-white) và mọi AppButton secondary khóa
 *   bằng aria-disabled (phân trang ManageBrowse, nút mở/thu gọn
 *   BllxTree, nút Đăng xuất) — variant secondary của ui-web là
 *   bg-white kèm hover:bg-slate-100. Rê chuột thật vào nút đang
 *   khóa (trang biên, đang tải, đang đăng xuất) nền vẫn xám như
 *   nút bấm được, chỉ còn opacity và con trỏ not-allowed nói
 *   ngược lại; khối hover-none vòng 15 chỉ trung hòa cảnh dính
 *   hover sau chạm, không phủ chuột thật.
 * - Ở forced-colors, quy tắc hover vòng 10 vẽ viền Highlight cho
 *   mọi button:hover, kể cả nút aria-disabled, nên nút khóa cũng
 *   sáng viền như nút dùng được; viền focus bàn phím phải giữ
 *   nguyên khi nút đang khóa đồng thời được focus và rê chuột.
 * - Trả nền hover của nút khóa về đúng nền gốc (trắng hoặc trong
 *   suốt tùy gốc), trừ nút aria-pressed đang chọn để giữ nền
 *   chọn của vòng 23/30/31; nút dùng được giữ nguyên hover xám.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const usersClient = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/UsersClient.tsx'),
  'utf8',
);
const ssoAdminGrids = readFileSync(
  resolve(__dirname, '../../src/components/SsoAdminGrids.tsx'),
  'utf8',
);
const manageBrowse = readFileSync(
  resolve(__dirname, '../../src/components/ManageBrowse.tsx'),
  'utf8',
);
const bllxTree = readFileSync(resolve(__dirname, '../../src/components/BllxTree.tsx'), 'utf8');
const logoutButton = readFileSync(
  resolve(__dirname, '../../src/components/LogoutButton.tsx'),
  'utf8',
);
const userDetail = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/[account]/UserDetailClient.tsx'),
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

describe('mrqc vòng 34 S5 — nút khóa aria-disabled không đổi nền/viền khi rê chuột', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: nút khóa hover xám còn sót, màn chi tiết đã khóa hover từ vòng 33 S2', () => {
    /* UsersClient: gốc không nền, hover xám, khóa chỉ bằng
       aria-disabled + opacity, không có aria-disabled:hover:. */
    expect(usersClient).toContain(
      'border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] aria-disabled:cursor-not-allowed aria-disabled:opacity-40',
    );
    expect(usersClient).not.toContain('aria-disabled:hover:');
    /* SsoAdminGrids ghostCls: gốc bg-white, cùng cảnh. */
    expect(ssoAdminGrids).toContain(
      'border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
    );
    expect(ssoAdminGrids).not.toContain('aria-disabled:hover:');
    /* AppButton secondary của ui-web và ba chỗ khóa bằng
       aria-disabled thật sự render variant đó. */
    expect(appButton).toContain(
      "secondary: 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-100",
    );
    expect(manageBrowse).toContain('aria-disabled={effectivePage <= 1 || undefined}');
    expect(manageBrowse).toContain('aria-disabled={effectivePage >= totalPages || undefined}');
    expect(bllxTree).toContain(
      '<AppButton variant="secondary" onClick={toggleAll} aria-disabled={q !== \'\' || undefined}',
    );
    expect(logoutButton).toContain('<AppButton variant="secondary" aria-disabled={busy || undefined}');
    /* Màn chi tiết người dùng đã được vòng 33 S2 khóa hover tại
       component, là mẫu đúng mà các màn trên chưa theo. */
    expect(userDetail).toContain('aria-disabled:hover:bg-[#003087]');
    expect(userDetail).toContain('aria-disabled:hover:bg-white');
  });

  it('nút khóa gốc trắng giữ nền trắng khi rê chuột, trừ nút đang chọn aria-pressed', () => {
    expect(code).toMatch(
      /button\.bg-white\[aria-disabled='true'\]\.hover\\:bg-slate-100:not\(\[aria-pressed='true'\]\):hover\s*\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
  });

  it('nút khóa gốc không nền giữ trong suốt khi rê chuột, trừ nút đang chọn aria-pressed', () => {
    expect(code).toMatch(
      /button\[aria-disabled='true'\]\.hover\\:bg-slate-100:not\(\.bg-white\):not\(\[aria-pressed='true'\]\):hover\s*\{[^}]*background-color: transparent;/,
    );
    /* Chỉ nút khóa bị trung hòa: hover xám của nút dùng được
       (nhuộm về xám tiêu đề mẫu 3) giữ nguyên. */
    expect(code).toMatch(
      /\.bg-slate-100,\s*\n\.hover\\:bg-slate-100:hover\s*\{[^}]*background-color: var\(--his-mau3-header-grey\);/,
    );
  });

  it('forced-colors: nút khóa không sáng viền hover Highlight, viền focus bàn phím giữ nguyên', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(/button:hover,[\s\S]*?outline: 2px solid Highlight;/);
    expect(forced).toMatch(
      /button\[aria-disabled='true'\]:hover:not\(:focus-visible\)\s*\{[^}]*outline: none;/,
    );
    expect(forced).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline: 3px solid Highlight;/,
    );
  });

  it('guard các vòng S5 trước giữ nguyên: hover-none, nền chọn contrast/forced, in vòng 33, focus 3px', () => {
    const hoverNone = mediaBlock('@media (hover: none) {');
    expect(hoverNone).toMatch(
      /\.bg-white\.hover\\:bg-slate-100:hover[\s\S]*?background-color: var\(--his-mau3-surface\);/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[aria-pressed='true'\]:hover\s*\{[^}]*background-color: var\(--his-mau3-blue\);/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\[aria-pressed='true'\]:hover\s*\{[^}]*background: Highlight;[^}]*color: HighlightText;/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/main button\.underline\s*\{[^}]*min-width: 0;/);
    expect(print).toMatch(/font-size: inherit !important;/);
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
  });
});
