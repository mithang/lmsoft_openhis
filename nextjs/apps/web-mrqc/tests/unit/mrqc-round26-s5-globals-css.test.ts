import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 26 S5 web-mrqc — sáu quy tắc chưa hiệu lực/defect thật, đếm
 * trên src hiện tại và component dùng chung ui-web mà tailwind.config
 * quét vào portal (mẫu 3 giữ nguyên, không màu mới):
 * - Máy lai iPad gắn chuột/bàn phím (hover:hover + any-pointer:
 *   coarse) vòng 11 mới nâng chữ ô nhập lên 16px; mục tiêu chạm
 *   32px (nút Bỏ chọn) và 36px (dòng cây không chọn được) của màn
 *   chọn người dùng chỉ được nâng lên 44px ở khổ hẹp vòng 19 và
 *   máy chỉ chạm vòng 21, nên chạm tay trên máy lai vẫn dưới chuẩn
 *   44px của portal dù màn cảm ứng vẫn còn đó.
 * - Prefers-contrast: thanh tỉ lệ trang chủ (div h-2) đã có khung
 *   ngoài ở forced-colors vòng 22 và in ấn vòng 22, nhưng ở tương
 *   phản cao hơn rãnh thanh bg-[#F0F4F5] trên thẻ trắng chỉ khoảng
 *   1,13:1 nên không thấy tổng độ dài để đọc tỉ lệ.
 * - In ấn: hộp lỗi div/p bg-red-50 không class border (ChamDiem,
 *   DonXin và các màn tương tự) đã được viền ở prefers-contrast/
 *   forced-colors vòng 22 và viền border-red-300 đã đậm ở vòng 25,
 *   nhưng khi in economy bỏ nền ngữ nghĩa thì hộp không viền mất
 *   hẳn ranh giới trên giấy.
 * - In ấn: viền token --his-mau3-border (#d8dde0) của thẻ AppCard,
 *   đường chia và viền tùy ý D0D7DE của chip vai trò/khung cây quá
 *   nhạt trên giấy khi nền economy đã bỏ; prefers-contrast đã đậm
 *   token này lên viền điều khiển từ vòng 1, in ấn chưa theo.
 * - In ấn: textarea readonly duy nhất trong src là kết quả lựa
 *   chọn người dùng (JSON/mã) kèm nhãn của nó bị ẩn cùng mọi
 *   textarea/label[for] nên bản in mất kết quả đã chọn; textarea
 *   soạn thảo thường vẫn ẩn như cũ.
 * - In ấn kèm prefers-contrast: summary trong main được gạch chân
 *   ở tương phản cao hơn, nhưng khối print vòng 23 mới bỏ dấu tam
 *   giác chứ chưa bỏ gạch chân nên trên giấy summary trông như
 *   liên kết bấm được.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const selector = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);
const chamDiem = readFileSync(
  resolve(__dirname, '../../src/components/ChamDiemClient.tsx'),
  'utf8',
);
const donXin = readFileSync(
  resolve(__dirname, '../../src/components/DonXinClient.tsx'),
  'utf8',
);
const home = readFileSync(resolve(__dirname, '../../src/app/page.tsx'), 'utf8');
const userDetail = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/[account]/UserDetailClient.tsx'),
  'utf8',
);
const appCard = readFileSync(
  resolve(__dirname, '../../../../packages/ui-web/src/AppCard.tsx'),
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

describe('mrqc vòng 26 S5 — chạm máy lai, thanh tỉ lệ contrast, hộp lỗi/viền/kết quả readonly/summary khi in', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src và ui-web: mục tiêu 44px (vòng 29 S2), thanh h-2, hộp bg-red-50 không viền, chip D0D7DE, textarea readonly, summary', () => {
    expect(selector).toContain('min-h-[44px] shrink-0 rounded-md border border-[#D0D7DE]');
    expect(selector).toContain('flex min-h-[44px] min-w-0 items-center gap-2');
    expect(selector).toContain('<label htmlFor="user-selector-result"');
    expect(selector).toContain('readOnly');
    expect(selector).toContain("rows={callbackType === 'json' ? 8 : 2}");
    expect(home).toContain('className="mt-1 h-2 w-full rounded-sm bg-[#F0F4F5]"');
    expect(home).toContain('className="h-2 rounded-sm bg-[#003087]"');
    expect(chamDiem).toContain(
      'className="mt-4 flex min-w-0 break-words [overflow-wrap:anywhere] flex-wrap items-center gap-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800"',
    );
    expect(donXin).toContain(
      '<p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">',
    );
    expect(appCard).toContain('rounded-lg border border-slate-200 bg-white p-4 shadow-sm');
    expect(userDetail).toContain('rounded-md border border-[#D0D7DE] bg-[#F0F4F5]');
    expect(donXin).toContain(
      '<summary className="min-h-[44px] cursor-pointer font-semibold text-[#003087]',
    );
  });

  it('máy lai hover:hover + any-pointer:coarse: mục tiêu 32/36/40px lên 44px như máy chỉ chạm, chữ 16px giữ nguyên', () => {
    const hybrid = mediaBlock('@media (hover: hover) and (any-pointer: coarse) {');
    expect(hybrid).toMatch(/font-size: 16px;/);
    expect(hybrid).toMatch(
      /\.min-h-\\\[32px\\\],\s*\n\s*\.min-h-\\\[36px\\\],\s*\n\s*\.min-h-\\\[40px\\\]\s*\{[^}]*min-height: 44px;/,
    );
    /* Khối máy chỉ chạm vòng 21 và khổ hẹp vòng 19 giữ nguyên. */
    const touchOnly = mediaBlock('@media (hover: none) and (pointer: coarse) {');
    expect(touchOnly).toMatch(/\.min-h-\\\[32px\\\][^}]*min-height: 44px;/);
    const narrow = mediaBlock('@media (max-width: 767px) {');
    expect(narrow).toMatch(/\.min-h-\\\[32px\\\][^}]*min-height: 44px;/);
  });

  it('prefers-contrast: rãnh thanh tỉ lệ h-2 có khung ngoài như forced-colors và in ấn', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /div\.h-2\s*\{[^}]*outline: 1px solid var\(--his-mau3-control-border\);/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(/div\.h-2\s*\{[^}]*outline: 1px solid CanvasText;/);
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /div\.h-2\s*\{[^}]*outline: 1px solid var\(--his-mau3-control-border\);/,
    );
  });

  it('in ấn: hộp lỗi bg-red-50 không viền được viền theo màu chữ khi nền economy bị bỏ', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/print-color-adjust: economy;/);
    expect(print).toMatch(
      /div\[class\*='bg-red-'\],\s*\n\s*p\[class\*='bg-red-'\]\s*\{[^}]*border: 1px solid currentColor;/,
    );
    /* Viền border-red-300 vòng 25 và hộp role vòng trước giữ nguyên. */
    expect(print).toMatch(
      /\.border-red-300,\s*\n\s*\[class\*='border-ambe'\]\s*\{[^}]*border-color: currentColor;/,
    );
  });

  it('in ấn: viền token và viền tùy ý D0D7DE đậm về viền điều khiển trên giấy', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /:root\s*\{[^}]*--his-mau3-border: var\(--his-mau3-control-border\);/,
    );
    expect(print).toMatch(
      /\[class\*='D0D7DE'\]\s*\{[^}]*border-color: var\(--his-mau3-control-border\);/,
    );
    /* Token gốc chế độ thường và đậm token ở contrast giữ nguyên. */
    expect(code).toContain('--his-mau3-border: #d8dde0;');
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toContain('--his-mau3-border: var(--his-mau3-control-border);');
  });

  it('in ấn: kết quả textarea readonly và nhãn của nó hiện như dữ liệu, textarea soạn thảo vẫn ẩn', () => {
    const print = mediaBlock('@media print {');
    /* Danh sách ẩn form/textarea/label gốc giữ nguyên làm nền. */
    expect(print).toMatch(/button,\s*\n\s*form,\s*\n\s*input,\s*\n\s*select,\s*\n\s*textarea,/);
    expect(print).toMatch(/label\[for\],/);
    expect(print).toMatch(
      /textarea\[readonly\]\s*\{[^}]*display: block !important;[^}]*field-sizing: content;[^}]*max-height: none !important;[^}]*overflow: visible !important;/,
    );
    expect(print).toMatch(
      /div:has\(> textarea\[readonly\]\) > label\s*\{[^}]*display: block !important;/,
    );
  });

  it('in ấn kèm prefers-contrast: summary trong main bỏ gạch chân như đã bỏ dấu tam giác', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /main a,\s*\n\s*summary\s*\{[^}]*text-decoration: underline;/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /main summary\s*\{[^}]*list-style: none;[^}]*text-decoration: none;/,
    );
    expect(print).toMatch(/main summary\.flex::before\s*\{[^}]*content: none;/);
  });

  it('guard các vòng S5 trước giữ nguyên: focus 3px, hover slate-50, aria-pressed contrast, autofill forced, nút gạch chân in', () => {
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    expect(code).toMatch(
      /\.hover\\:bg-slate-50:hover\s*\{[^}]*background-color: var\(--his-mau3-bg\);/,
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[aria-pressed='true'\]\s*\{[^}]*background-color: var\(--his-mau3-blue\);/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /input:-webkit-autofill\s*\{[^}]*-webkit-text-fill-color: FieldText;/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/main button\.underline\s*\{[^}]*display: inline !important;/);
  });
});
