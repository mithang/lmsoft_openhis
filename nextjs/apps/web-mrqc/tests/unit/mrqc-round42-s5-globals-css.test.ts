import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 42 S5 web-mrqc — viền focus của nút aria-pressed đang chọn
 * trong khung cuộn ngang trùng màu nền chọn (mẫu 3 giữ nguyên,
 * không màu mới), đếm trên src hiện tại:
 * - Ba nút aria-pressed nằm trong khung overflow-x-auto: nút Chọn
 *   hồ sơ của PatientSearch và nút Xem của ManageBrowse qua khung
 *   cuộn của AppTable (packages/ui-web), nút mã cấu hình của
 *   SysConfigClient trong khung cuộn riêng của màn đó.
 * - Vòng 4/8/12 vẽ viền focus vào trong phần tử ở khung cuộn
 *   ngang (offset -3px, -4px ở prefers-contrast) để mép khung
 *   không cắt viền, nên toàn bộ viền nằm trên nền của chính nút.
 * - Ở prefers-contrast vòng 23 nút đang chọn nền xanh mẫu 3 chữ
 *   trắng, mà viền focus cũng xanh mẫu 3: tương phản 1:1. Nút
 *   Chọn hồ sơ và nút mã cấu hình là nút trần không ring nên mất
 *   hẳn dấu focus bàn phím đúng lúc nút đang được chọn.
 * - Ở forced-colors vòng 3 nút đang chọn nền Highlight, viền
 *   focus cũng Highlight vẽ vào trong, còn ring box-shadow của
 *   AppButton (nút Xem) bị hệ thống loại bỏ: cả ba nút đều mất
 *   dấu focus. Trả màu viền về token trắng mẫu 3 ở
 *   prefers-contrast và HighlightText ở forced-colors, đúng cặp
 *   màu chữ/nền chọn sẵn có; chế độ thường nền nút chưa đổi màu
 *   nên viền xanh trên nền trắng giữ nguyên.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const patientSearch = readFileSync(
  resolve(__dirname, '../../src/components/PatientSearch.tsx'),
  'utf8',
);
const sysConfig = readFileSync(
  resolve(__dirname, '../../src/components/SysConfigClient.tsx'),
  'utf8',
);
const manageBrowse = readFileSync(
  resolve(__dirname, '../../src/components/ManageBrowse.tsx'),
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

/* Vùng mã thường trước khối media đầu tiên. */
const baseRegion = code.slice(0, code.indexOf('@media (max-width: 767px)'));

const PRESSED_IN_SCROLL_CONTRAST =
  /\.overflow-x-auto \[aria-pressed='true'\]:focus-visible\s*\{\s*outline-color: var\(--his-mau3-surface\);\s*\}/;
const PRESSED_IN_SCROLL_FORCED =
  /\.overflow-x-auto \[aria-pressed='true'\]:focus-visible:focus-visible\s*\{\s*outline-color: HighlightText;\s*\}/;

describe('mrqc vòng 42 S5 — viền focus nút đang chọn trong khung cuộn ngang không trùng nền chọn', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: ba nút aria-pressed trong khung cuộn ngang, hai nút trần không ring', () => {
    /* Khung cuộn của AppTable bọc cả nút Chọn hồ sơ lẫn nút Xem. */
    expect(appTable).toContain('className="overflow-x-auto rounded-md border border-slate-200"');
    expect(patientSearch).toContain('aria-pressed={selected === r}');
    expect(patientSearch).toContain(
      'rounded-md border border-[#003087] px-3 text-sm font-medium text-[#003087] focus-visible:outline-2',
    );
    expect(manageBrowse).toContain('aria-pressed={selected === row}');
    /* Nút mã cấu hình nằm trong khung cuộn riêng của SysConfigClient. */
    expect(sysConfig).toContain('overflow-x-auto rounded-md border border-slate-200 bg-white');
    expect(sysConfig).toContain(
      "aria-pressed={trimmedCode(code) !== '' && trimmedCode(code) === trimmedCode(row.Code)}",
    );
    /* Viền focus vẽ vào trong ở khung cuộn ngang (vòng 4) và nền
       chọn xanh/Highlight (vòng 23/3) là hai nửa của khiếm khuyết. */
    expect(baseRegion).toMatch(
      /\.overflow-x-auto :focus-visible\s*\{\s*outline-offset: -3px;\s*\}/,
    );
  });

  it('prefers-contrast: viền focus nút đang chọn trong khung cuộn về trắng mẫu 3 trên nền xanh', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[aria-pressed='true'\]\s*\{[^}]*background-color: var\(--his-mau3-blue\);[^}]*color: var\(--his-mau3-surface\);/,
    );
    expect(contrast).toMatch(/\.overflow-x-auto :focus-visible\s*\{\s*outline-offset: -4px;/);
    /* Selector ghép (0,3,0) thắng shorthand viền xanh vòng 12
       (0,2,0); chỉ đổi màu, bề dày 4px và offset -4px giữ nguyên. */
    expect(contrast).toMatch(PRESSED_IN_SCROLL_CONTRAST);
    expect(contrast).not.toMatch(
      /\.overflow-x-auto \[aria-pressed='true'\]:focus-visible\s*\{[^}]*outline: none;/,
    );
    /* Chế độ thường nút đang chọn nền trắng/trong suốt nên không
       được trả viền trắng ở vùng mã thường. */
    expect(baseRegion).not.toMatch(PRESSED_IN_SCROLL_CONTRAST);
  });

  it('forced-colors: viền focus nút đang chọn trong khung cuộn về HighlightText trên nền Highlight', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(/\[aria-pressed='true'\][^{]*\{\s*background: Highlight;/);
    expect(forced).toMatch(
      /\.overflow-x-auto :focus-visible:focus-visible\s*\{\s*outline-offset: -3px;/,
    );
    /* Nhân đôi pseudo-class (0,4,0) thắng shorthand Highlight
       vòng 3 và quy tắc trắng ở khối prefers-contrast khi cả hai
       chế độ cùng bật; bề dày/offset kết hợp vòng 9 giữ nguyên. */
    expect(forced).toMatch(PRESSED_IN_SCROLL_FORCED);
    const combined = mediaBlock('@media (forced-colors: active) and (prefers-contrast: more) {');
    expect(combined).toMatch(/:focus-visible:focus-visible\s*\{\s*outline-width: 4px;/);
    expect(combined).toMatch(
      /\.overflow-x-auto :focus-visible:focus-visible\s*\{\s*outline-offset: -4px;/,
    );
    /* In ấn vẫn tắt outline focus như vòng 32, quy tắc mới không
       lọt vào khối in. */
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/:focus-visible:focus-visible,[^}]*outline: none !important;/);
    expect(print).not.toMatch(PRESSED_IN_SCROLL_CONTRAST);
    expect(print).not.toMatch(PRESSED_IN_SCROLL_FORCED);
  });

  it('guard các vòng S5 trước giữ nguyên: viền trắng thanh trên/skip-link, đích main, hover nút khóa', () => {
    expect(code).toMatch(
      /header button:focus-visible:focus-visible\s*\{[^}]*outline-color: var\(--his-mau3-surface\);/,
    );
    expect(code).toMatch(
      /a\[href='#mrqc-main-content'\]:focus:focus\s*\{[^}]*outline-color: var\(--his-mau3-surface\);/,
    );
    expect(code).toMatch(
      /main\[tabindex='-1'\]:focus-visible:focus-visible\s*\{\s*outline-style: none;\s*\}/,
    );
    expect(code).toMatch(
      /button\.bg-white\[aria-disabled='true'\]\.hover\\:bg-slate-100:not\(\[aria-pressed='true'\]\):hover\s*\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
  });
});
