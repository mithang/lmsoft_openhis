import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 25 S5 web-mrqc — năm quy tắc chưa hiệu lực/defect thật, đếm
 * trên src hiện tại và component dùng chung ui-web mà tailwind.config
 * quét vào portal (mẫu 3 giữ nguyên, không màu mới):
 * - In ấn: nút gạch chân duy nhất trong src là nút mang dữ liệu
 *   (tên loại/mẫu BllxTree, mã cấu hình SysConfigClient) nhưng bị
 *   ẩn cùng mọi nút nên bản in mất tên loại/mẫu và mã cấu hình;
 *   nút aria-pressed đang chọn trong ô bảng (Đang chọn của
 *   PatientSearch, Xem của ManageBrowse) cũng mất dấu dòng chọn.
 * - In ấn: economy bỏ nền ngữ nghĩa, viền border-red-300/
 *   border-amber-200/300 nhạt còn lại gần như không thấy trên giấy
 *   (1,25–1,90:1) nên hộp lỗi/cảnh báo mất ranh giới, trong khi
 *   prefers-contrast vòng 21 đã đậm các viền này; viền ô bảng
 *   theo token viền thường cũng quá nhạt trên giấy.
 * - Prefers-contrast/forced-colors: shorthand viền hộp role
 *   alert/status/note (2px ở contrast, 1px ở forced) ghi đè
 *   border-l-4 của thanh nhấn trái (OrgSwitchList, ToanVanHoSo)
 *   nên cạnh nhấn mạnh bị thu mỏng đúng lúc người dùng xin
 *   tương phản cao hơn.
 * - Chế độ thường: hover:bg-slate-50 (hàng AppTable, nút In hồ
 *   sơ ToanVanHoSo) chưa nhuộm về token như hover:bg-slate-100/
 *   hover:bg-teal-50 nên nền hover là xám ngoài bảng mẫu 3.
 * - Màn thấp: khung danh mục itemDetails của DonXinClient chặn
 *   max-h-64 (256px) như khung cây 560px vòng 21 đã thu, và
 *   khoảng mt-6 quanh form/thẻ đăng nhập chưa thu như đệm
 *   py-8/p-6 vòng 7/10.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const bllxTree = readFileSync(
  resolve(__dirname, '../../src/components/BllxTree.tsx'),
  'utf8',
);
const sysConfig = readFileSync(
  resolve(__dirname, '../../src/components/SysConfigClient.tsx'),
  'utf8',
);
const patientSearch = readFileSync(
  resolve(__dirname, '../../src/components/PatientSearch.tsx'),
  'utf8',
);
const manageBrowse = readFileSync(
  resolve(__dirname, '../../src/components/ManageBrowse.tsx'),
  'utf8',
);
const donXin = readFileSync(
  resolve(__dirname, '../../src/components/DonXinClient.tsx'),
  'utf8',
);
const orgSwitch = readFileSync(
  resolve(__dirname, '../../src/components/OrgSwitchList.tsx'),
  'utf8',
);
const toanVan = readFileSync(
  resolve(__dirname, '../../src/components/ToanVanHoSo.tsx'),
  'utf8',
);
const loginForm = readFileSync(
  resolve(__dirname, '../../src/components/LoginForm.tsx'),
  'utf8',
);
const appTable = readFileSync(
  resolve(__dirname, '../../../../packages/ui-web/src/AppTable.tsx'),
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

describe('mrqc vòng 25 S5 — in nút dữ liệu/viền ngữ nghĩa, thanh nhấn trái contrast/forced, hover slate-50, màn thấp', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src và ui-web: nút gạch chân mang dữ liệu, nút chọn trong bảng, border-l-4 role, hover slate-50, max-h-64, mt-6 đăng nhập', () => {
    expect(bllxTree).toContain('underline decoration-slate-300 underline-offset-2');
    expect(bllxTree).toContain('underline decoration-amber-300 underline-offset-2');
    expect(sysConfig).toContain('font-medium text-[#003087] underline underline-offset-2');
    expect(patientSearch).toContain("aria-pressed={selected === r}");
    expect(manageBrowse).toContain('aria-pressed={selected === row}');
    expect(orgSwitch).toContain('role="status" className="mt-3 border-l-4');
    expect(orgSwitch).toContain('role="alert" className="mt-3 border-l-4');
    expect(toanVan).toContain('role="note"');
    expect(toanVan).toContain('border border-l-4 border-[#003087]');
    expect(toanVan).toContain('hover:bg-slate-50');
    expect(appTable).toContain('hover:bg-slate-50');
    expect(donXin).toContain('max-h-64 overflow-y-auto');
    expect(loginForm).toContain('<main className="flex min-h-screen items-center justify-center px-4 py-8">');
    expect(loginForm).toContain('className="mt-6 flex flex-col gap-4"');
    expect(loginForm).toContain('className="mt-6 border-t border-slate-200 pt-4"');
  });

  it('in ấn: nút gạch chân mang dữ liệu hiện như chữ, đang chọn đậm; nút chọn trong ô bảng giữ dấu dòng chọn', () => {
    const print = mediaBlock('@media print');
    /* Ẩn button gốc giữ nguyên làm nền cho ngoại lệ này. */
    expect(print).toMatch(/button,\s*\n\s*form,/);
    expect(print).toMatch(
      /main button\.underline\s*\{[^}]*display: inline !important;[^}]*min-height: 0;[^}]*padding: 0;[^}]*border: none;[^}]*background-color: transparent;[^}]*color: var\(--his-mau3-text\);[^}]*text-decoration: none;/,
    );
    expect(print).toMatch(
      /main button\.underline\[aria-pressed='true'\]\s*\{[^}]*font-weight: 700;/,
    );
    expect(print).toMatch(
      /main td button\[aria-pressed='true'\]\s*\{[^}]*display: inline-block !important;[^}]*min-height: 0;[^}]*min-width: 0;[^}]*padding: 0;[^}]*border: none;[^}]*background-color: transparent;[^}]*color: var\(--his-mau3-text\);[^}]*font-weight: 700;/,
    );
    /* Nút lọc viên vòng 24 và nhãn tab vòng 23 giữ nguyên. */
    expect(print).toMatch(
      /button\.rounded-full\[aria-pressed='true'\]\s*\{[^}]*display: inline-block !important;/,
    );
  });

  it('in ấn: viền ngữ nghĩa nhạt và viền ô bảng đậm đủ thấy trên giấy khi nền bị bỏ', () => {
    const print = mediaBlock('@media print');
    expect(print).toMatch(/print-color-adjust: economy;/);
    expect(print).toMatch(
      /\.border-red-300,\s*\n\s*\[class\*='border-ambe'\]\s*\{[^}]*border-color: currentColor;/,
    );
    expect(print).toMatch(
      /th,\s*\n\s*td\s*\{[^}]*border-color: var\(--his-mau3-control-border\);/,
    );
  });

  it('prefers-contrast và forced-colors: thanh nhấn trái 4px của hộp role không bị shorthand thu mỏng', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[role='alert'\]\[class\*='border-l-4'\],\s*\n\s*\[role='status'\]\[class\*='border-l-4'\],\s*\n\s*\[role='note'\]\[class\*='border-l-4'\]\s*\{[^}]*border-left-width: 4px;/,
    );
    /* Quy tắc hộp role 2px gốc đứng trước nên cạnh trái 4px thắng. */
    expect(contrast.indexOf("[role='note'] {")).toBeLessThan(
      contrast.indexOf("[role='alert'][class*='border-l-4']"),
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\[role='alert'\]\[class\*='border-l-4'\],\s*\n\s*\[role='status'\]\[class\*='border-l-4'\],\s*\n\s*\[role='note'\]\[class\*='border-l-4'\]\s*\{[^}]*border-left-width: 4px;/,
    );
    expect(forced.indexOf("[role='note'] {")).toBeLessThan(
      forced.indexOf("[role='alert'][class*='border-l-4']"),
    );
  });

  it('chế độ thường: hover:bg-slate-50 nhuộm về nền mẫu 3, hover-none vẫn trung hòa sau chạm', () => {
    const base = code.slice(0, code.indexOf('@media (max-width: 767px)'));
    expect(base).toMatch(
      /\.hover\\:bg-slate-50:hover\s*\{[^}]*background-color: var\(--his-mau3-bg\);/,
    );
    /* Khối hover-none đứng sau nên nền dính sau chạm vẫn bị gỡ,
       nút In hồ sơ gốc bg-white giữ trắng như vòng 23. */
    const hoverNone = mediaBlock('@media (hover: none) {');
    expect(hoverNone).toMatch(
      /\.hover\\:bg-slate-100:hover,\s*\n\s*\.hover\\:bg-slate-50:hover\s*\{[^}]*background-color: transparent;/,
    );
    expect(hoverNone).toMatch(
      /\.bg-white\.hover\\:bg-slate-50:hover\s*\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
    expect(code.indexOf('.hover\\:bg-slate-50:hover {')).toBeLessThan(
      code.indexOf('@media (hover: none) {'),
    );
  });

  it('màn thấp: khung itemDetails thu theo khung nhìn, khoảng mt-6 đăng nhập thu như đệm', () => {
    const lowHeight = mediaBlock('@media (max-height: 500px) {');
    expect(lowHeight).toMatch(
      /\.max-h-64\s*\{[^}]*max-height: calc\(100vh - 9rem\);[^}]*max-height: calc\(100dvh - 9rem\);/,
    );
    expect(lowHeight).toMatch(
      /main\.min-h-screen \.mt-6\s*\{[^}]*margin-top: 1rem;/,
    );
    /* Khung cây 560px và đệm py-8/p-6 vòng trước giữ nguyên. */
    expect(lowHeight).toMatch(/\.max-h-\\\[560px\\\]\s*\{[^}]*max-height: calc\(100dvh - 9rem\);/);
    expect(lowHeight).toMatch(/\.p-6\s*\{[^}]*padding: 1rem;/);
  });

  it('guard các vòng S5 trước giữ nguyên: focus 3px, details/tab/ô kiểm in, autofill forced, aria-expanded contrast', () => {
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    const print = mediaBlock('@media print');
    expect(print).toMatch(
      /main li > label:has\(> input\[type='checkbox'\]:checked\)::before\s*\{[^}]*content: '☑';/,
    );
    expect(print).toMatch(/div\.min-h-screen > div,/);
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /input:-webkit-autofill\s*\{[^}]*-webkit-text-fill-color: FieldText;/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[aria-expanded='true'\]\s*\{[^}]*border-bottom: 3px solid var\(--his-mau3-blue\);/,
    );
    expect(contrast).toMatch(
      /\[aria-pressed='true'\]\s*\{[^}]*background-color: var\(--his-mau3-blue\);/,
    );
  });
});
