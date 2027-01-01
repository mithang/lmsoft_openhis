import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 23 S5 web-mrqc — năm quy tắc chưa hiệu lực/defect thật, đếm
 * trên src hiện tại (mẫu 3 giữ nguyên, không màu mới):
 * - In ấn: details đang đóng trong main (danh mục hạng mục kiểm
 *   soát của DonXinClient đóng mặc định, nút cây chọn người dùng
 *   chưa mở) bị trình duyệt ẩn nội dung nên bản in mất hẳn phần
 *   đó; dấu tam giác summary cũng in theo dù trên giấy không bấm
 *   được. Nhãn tab đang chọn của NoticeTabs bị ẩn cùng tablist
 *   vòng 6 nên in tab "Chờ xử lý" vẫn chỉ thấy h1 "Thông báo chưa
 *   đọc", không phân biệt được danh sách nào đang in.
 * - Forced-colors: chữ ô autofill đăng nhập bị ghim
 *   -webkit-text-fill-color theo token chữ vòng 9, hệ thống không
 *   tự đổi thuộc tính này nên trên nền Field của chủ đề tương
 *   phản cao tối chữ gần như không đọc được; con trỏ nhập cũng
 *   ghim xanh mẫu 3 thay vì màu chữ hệ thống của vùng soạn thảo.
 * - Máy chỉ chạm: nút In hồ sơ của ToanVanHoSo gốc bg-white kèm
 *   hover:bg-slate-50, vòng 15 mới giữ trắng cho cặp
 *   bg-white/hover:bg-slate-100 nên nền nút dính trong suốt sau
 *   chạm, mất nền trắng gốc.
 * - Prefers-contrast: nút aria-pressed đang chọn (Xem chi tiết
 *   ManageBrowse, tên loại/mẫu BllxTree, mã cấu hình
 *   SysConfigClient) class không đổi theo trạng thái nên trông hệt
 *   nút chưa chọn, chỉ forced-colors vòng 3 mới phân biệt bằng
 *   Highlight; hover của nút phụ bg-white còn có thể đè nền chọn
 *   thành xám nhạt dưới chữ trắng.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const donXin = readFileSync(
  resolve(__dirname, '../../src/components/DonXinClient.tsx'),
  'utf8',
);
const selector = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);
const noticeTabs = readFileSync(
  resolve(__dirname, '../../src/components/NoticeTabs.tsx'),
  'utf8',
);
const noticePage = readFileSync(
  resolve(__dirname, '../../src/app/thong-bao-chua-doc/page.tsx'),
  'utf8',
);
const loginForm = readFileSync(
  resolve(__dirname, '../../src/components/LoginForm.tsx'),
  'utf8',
);
const toanVan = readFileSync(
  resolve(__dirname, '../../src/components/ToanVanHoSo.tsx'),
  'utf8',
);
const manageBrowse = readFileSync(
  resolve(__dirname, '../../src/components/ManageBrowse.tsx'),
  'utf8',
);
const bllxTree = readFileSync(
  resolve(__dirname, '../../src/components/BllxTree.tsx'),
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

describe('mrqc vòng 23 S5 — in details đóng/tab đang chọn, autofill forced-colors, hover dính slate-50, aria-pressed contrast', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: details đóng, tablist, autofill, nút bg-white hover slate-50, aria-pressed không đổi class', () => {
    expect(donXin).toContain('<details className="mt-1">');
    expect(donXin).toContain('Xem danh mục hạng mục kiểm soát');
    expect(selector).toContain('<details open={forceOpen || n.isexpand}>');
    expect(noticeTabs).toContain('role="tablist"');
    expect(noticeTabs).toContain("aria-selected={tab === 'cho-xu-ly'}");
    expect(noticePage).toContain('Thông báo chưa đọc</h1>');
    expect(loginForm).toContain('autoComplete="username"');
    expect(loginForm).toContain('autoComplete="current-password"');
    expect(toanVan).toContain('bg-white px-3 text-sm font-medium text-[#003087] hover:bg-slate-50');
    expect(manageBrowse).toContain('aria-pressed={selected === row}');
    expect(bllxTree).toContain('aria-pressed={selectedType === node.type}');
    expect(bllxTree).toContain('underline decoration-slate-300 underline-offset-2');
  });

  it('in ấn: mở nội dung details đang đóng trong main, bỏ dấu tam giác summary', () => {
    const print = mediaBlock('@media print');
    /* Hai cơ chế ẩn của trình duyệt: display none trên con trực
       tiếp và ::details-content content-visibility ở Chrome mới;
       quy tắc riêng để trình duyệt cũ không bỏ cả khối. */
    expect(print).toMatch(
      /main details:not\(\[open\]\) > \*:not\(summary, button, form, input, select, textarea, label\)\s*\{[^}]*display: revert !important;/,
    );
    expect(print).toMatch(
      /main details::details-content\s*\{[^}]*content-visibility: visible;/,
    );
    expect(print).toMatch(/main summary\s*\{[^}]*list-style: none;/);
    expect(print).toMatch(
      /main summary::-webkit-details-marker\s*\{[^}]*display: none;/,
    );
    expect(print).toMatch(
      /main summary\.flex::before\s*\{[^}]*content: none;/,
    );
    /* Menu hệ thống details ngoài main vẫn ẩn như vòng 3. */
    expect(print).toContain('details:not(main details)');
  });

  it('in ấn: chỉ nhãn tab đang chọn hiện như tiêu đề, tab chưa chọn vẫn ẩn', () => {
    const print = mediaBlock('@media print');
    expect(print).toMatch(
      /main \[role='tablist'\]\s*\{[^}]*display: block !important;/,
    );
    expect(print).toMatch(
      /\[role='tab'\]\[aria-selected='true'\]\s*\{[^}]*display: inline-block !important;[^}]*background-color: transparent;[^}]*color: var\(--his-mau3-text\);[^}]*font-weight: 700;/,
    );
    /* Ẩn button/tablist vòng 6 giữ nguyên làm nền cho quy tắc trên. */
    expect(print).toContain("[role='tablist']");
    expect(print).toMatch(/button,\s*\n\s*form,/);
  });

  it('forced-colors: chữ autofill và con trỏ nhập theo FieldText, ô khóa theo GrayText', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /input:-webkit-autofill\s*\{[^}]*-webkit-text-fill-color: FieldText;[^}]*caret-color: FieldText;[^}]*box-shadow: none;/,
    );
    expect(forced).toMatch(
      /input,\s*\n\s*textarea\s*\{[^}]*caret-color: FieldText;/,
    );
    expect(forced).toMatch(
      /input:disabled,\s*\n\s*textarea:disabled\s*\{[^}]*caret-color: GrayText;/,
    );
    /* Nền trắng autofill chế độ thường vòng 9 giữ nguyên. */
    expect(code).toMatch(
      /input:-webkit-autofill\s*\{[^}]*-webkit-text-fill-color: var\(--his-mau3-text\);/,
    );
  });

  it('máy chỉ chạm: nút bg-white hover slate-50 giữ nền trắng, hàng bảng vẫn trong suốt', () => {
    const hoverNone = mediaBlock('@media (hover: none) {');
    expect(hoverNone).toMatch(
      /\.bg-white\.hover\\:bg-slate-50:hover\s*\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
    /* Cặp slate-100 vòng 15 và trung hòa nền xám giữ nguyên. */
    expect(hoverNone).toMatch(
      /\.bg-white\.hover\\:bg-slate-100:hover,[\s\S]*?\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
    expect(hoverNone).toMatch(
      /\.hover\\:bg-slate-50:hover\s*\{[^}]*background-color: transparent;/,
    );
  });

  it('prefers-contrast: aria-pressed đang chọn nền xanh mẫu 3 chữ trắng, hover không đè mất', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[aria-pressed='true'\]\s*\{[^}]*background-color: var\(--his-mau3-blue\);[^}]*color: var\(--his-mau3-surface\);[^}]*border-color: var\(--his-mau3-blue\);[^}]*text-decoration-color: currentColor;/,
    );
    expect(contrast).toMatch(
      /\[aria-pressed='true'\]:hover\s*\{[^}]*background-color: var\(--his-mau3-blue\);[^}]*color: var\(--his-mau3-surface\);/,
    );
    /* Máy chỉ chạm + contrast: quy tắc bg-white hover vòng 15
       (0,3,0, đứng sau khối contrast) không được trả nền trắng
       dưới chữ trắng của nút đang chọn. */
    const touchContrast = mediaBlock(
      '@media (hover: none) and (prefers-contrast: more)',
    );
    expect(touchContrast).toMatch(
      /\.bg-white\[aria-pressed='true'\]:hover\s*\{[^}]*background-color: var\(--his-mau3-blue\);[^}]*color: var\(--his-mau3-surface\);/,
    );
    /* Forced-colors Highlight vòng 3 giữ nguyên. */
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\[aria-pressed='true'\][^{]*\{[^}]*background: Highlight;[^}]*color: HighlightText;/,
    );
  });

  it('guard các vòng S5 trước giữ nguyên: focus 3px, ô lỗi, menu mobile, thanh tỉ lệ', () => {
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    const base = code.slice(0, code.indexOf('@media (max-width: 767px)'));
    expect(base).toMatch(
      /\[aria-invalid='true'\]\s*\{[^}]*border-width:\s*2px;[^}]*border-style:\s*dashed;/,
    );
    const narrow = mediaBlock('@media (max-width: 767px)');
    expect(narrow).toMatch(/nav li > ul\[class\]\s*\{[^}]*width:\s*auto;/);
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(/div\.h-2 > div\.h-2\s*\{[^}]*background:\s*Highlight;/);
    const print = mediaBlock('@media print');
    expect(print).toMatch(/div\.min-h-screen > div,/);
    expect(print).toMatch(/\.overflow-y-auto\s*\{[^}]*max-height: none !important;/);
  });
});
