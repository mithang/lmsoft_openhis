import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 29 S5 web-mrqc — một họ quy tắc in ấn chưa hiệu lực thật,
 * đếm trên src hiện tại (mẫu 3 giữ nguyên, không màu mới):
 * - Bốn thanh phân trang trong nội dung chính (ManageBrowse,
 *   UsersClient, SsoAdminGrids, cách dùng thuốc ở trang chủ) đều
 *   là nav aria-label bắt đầu "Phân trang" và mang chữ ngữ cảnh
 *   "Trang x / y — tổng …", nhưng danh sách ẩn khi in ẩn mọi nav
 *   nên bản in chỉ còn các dòng của trang hiện tại mà không nói
 *   đang ở trang nào trong bao nhiêu trang — người đọc giấy dễ
 *   hiểu nhầm danh sách đã đầy đủ, cùng cảnh nhãn tab đang chọn
 *   vòng 23 và nút lọc đang chọn vòng 24 đã hiện lại khi in.
 * - Chỉ hiện lại chữ ngữ cảnh phân trang như dòng chữ thường
 *   dưới bảng; nút Trang trước/sau và liên kết Trước/Sau của
 *   trang chủ vẫn ẩn (liên kết không nằm trong danh sách ẩn nút
 *   nên phải ẩn riêng trong thanh phân trang), nav chức năng
 *   theo hồ sơ của PatientSearch và menu Shell ngoài main vẫn
 *   ẩn như cũ nhờ neo theo main và tiền tố aria-label.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const manageBrowse = readFileSync(
  resolve(__dirname, '../../src/components/ManageBrowse.tsx'),
  'utf8',
);
const usersClient = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/UsersClient.tsx'),
  'utf8',
);
const ssoAdminGrids = readFileSync(
  resolve(__dirname, '../../src/components/SsoAdminGrids.tsx'),
  'utf8',
);
const homePage = readFileSync(resolve(__dirname, '../../src/app/page.tsx'), 'utf8');
const patientSearch = readFileSync(
  resolve(__dirname, '../../src/components/PatientSearch.tsx'),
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

describe('mrqc vòng 29 S5 — in ngữ cảnh phân trang dưới bảng, nút/liên kết chuyển trang vẫn ẩn', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: bốn thanh phân trang mang chữ Trang x/y, nav chức năng hồ sơ khác tiền tố', () => {
    expect(manageBrowse).toContain('aria-label={`Phân trang ${caption}`}');
    expect(manageBrowse).toContain('Trang {page} / {totalPages}');
    expect(usersClient).toContain('aria-label="Phân trang danh sách người dùng"');
    expect(usersClient).toContain('Trang {loaded?.page ?? page} / {totalPages} — tổng {total} người dùng');
    expect(ssoAdminGrids).toContain('aria-label={`Phân trang ${gridLabel}`}');
    expect(ssoAdminGrids).toContain('Trang {grid.page} trên {Math.max(1, grid.total)}');
    expect(homePage).toContain('aria-label="Phân trang cách dùng thuốc"');
    expect(homePage).toContain('Trang {formatNumber(effectivePage)} trên {formatNumber(totalPages)}');
    /* Liên kết Trước/Sau của trang chủ không phải nút nên danh
       sách ẩn nút khi in không phủ được chúng. */
    expect(homePage).toContain('aria-label="Trang trước cách dùng thuốc"');
    expect(homePage).toContain('aria-label="Trang sau cách dùng thuốc"');
    /* Nav chức năng theo hồ sơ không phải phân trang, vẫn ẩn. */
    expect(patientSearch).toContain('aria-label="Chức năng theo hồ sơ"');
  });

  it('in ấn: thanh phân trang trong main hiện lại như dòng chữ thường dưới bảng', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /main nav\[aria-label\^='Phân trang'\]\s*\{[^}]*display: block !important;[^}]*margin-top: 0\.5rem;[^}]*color: var\(--his-mau3-text\);[^}]*font-weight: 700;/,
    );
    /* Quy tắc hiện lại đứng sau danh sách ẩn nav ở đầu khối in
       và neo theo main + tiền tố aria-label, không hiện menu
       Shell ngoài main hay nav chức năng theo hồ sơ. */
    expect(print.indexOf("main nav[aria-label^='Phân trang']")).toBeGreaterThan(
      print.indexOf('display: none !important'),
    );
    expect(print).toMatch(/details:not\(main details\),\s*\n\s*nav,/);
    expect(print).not.toMatch(/(^|\n)\s*nav\[aria-label\^='Phân trang'\]/);
  });

  it('in ấn: nút và liên kết chuyển trang trong thanh phân trang vẫn ẩn trên giấy', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /main nav\[aria-label\^='Phân trang'\] button,\s*\n\s*main nav\[aria-label\^='Phân trang'\] a\s*\{[^}]*display: none !important;/,
    );
    /* Ẩn điều khiển đứng sau quy tắc hiện thanh để chỉ chữ ngữ
       cảnh còn lại, không lọt chữ Trước/Sau lên giấy. */
    expect(print.indexOf("main nav[aria-label^='Phân trang'] button")).toBeGreaterThan(
      print.indexOf("main nav[aria-label^='Phân trang'] {"),
    );
  });

  it('guard các vòng S5 trước giữ nguyên: focus 3px, hover slate-50, thanh tỉ lệ contrast, autofill forced, dữ liệu in vòng 24–28', () => {
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    expect(code).toMatch(
      /\.hover\\:bg-slate-50:hover\s*\{[^}]*background-color: var\(--his-mau3-bg\);/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /div\.h-2\s*\{[^}]*outline: 1px solid var\(--his-mau3-control-border\);/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /input:-webkit-autofill\s*\{[^}]*-webkit-text-fill-color: FieldText;/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/main li > label:has\(> input\[type='checkbox'\]\)/);
    expect(print).toMatch(/main button\.underline\s*\{[^}]*display: inline !important;/);
    expect(print).toMatch(/textarea\[readonly\]\s*\{[^}]*display: block !important;/);
    expect(print).toMatch(
      /main td input\[type='number'\]\s*\{[^}]*display: inline-block !important;/,
    );
  });
});
