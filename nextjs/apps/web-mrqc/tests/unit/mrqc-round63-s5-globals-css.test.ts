import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 63 S5 web-mrqc — residual vòng 60 ở bản in: vòng 60 mới
 * tắt outline hover/focus, màu và nền hover vẫn in lên giấy
 * (mẫu 3 giữ nguyên, không màu mới):
 * - Liên kết trong main khắp portal (mã tài khoản UsersClient,
 *   liên kết chi tiết ManageBrowse, liên kết chéo các trang)
 *   mang hover:text-[#00215C]; utility hover đó (độ ưu tiên
 *   0,2,0) thắng quy tắc in trả liên
 *   kết về chữ thường (main a[class], 0,1,2) — chuột đang đậu
 *   trên liên kết lúc bấm in thì liên kết đó in xanh mẫu 3
 *   thay vì chữ chính như mọi liên kết còn lại trên giấy.
 * - Nền hover cũng vậy: hàng bảng AppTable hover:bg-slate-50
 *   và liên kết/nút phụ hover:bg-slate-100 trong main không
 *   có quy tắc in nào trung hòa, bật in nền thì phần tử đang
 *   được rê chuột mang vệt xám lên giấy; nút/liên kết chính
 *   hover:bg-[#00215C] còn thắng nền trong suốt của quy tắc
 *   in liên kết, chữ đã trả về chữ chính nằm trên nền xanh
 *   đậm còn sót.
 * - Viền :active khi chạm (vòng 55/57, chỉ máy chỉ chạm)
 *   cũng chưa nằm trong danh sách tắt outline khi in vòng
 *   60 như viền hover/focus.
 * Trung hòa cả ba trong khối in bằng !important như quy tắc
 * outline vòng 60; trên màn hình hover/active ở mọi chế độ
 * giữ nguyên.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const usersClient = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/UsersClient.tsx'),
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

const forced = mediaBlock('@media (forced-colors: active) {');
const contrast = mediaBlock('@media (prefers-contrast: more) {');
const print = mediaBlock('@media print {');
const hoverNone = mediaBlock('@media (hover: none) {');
/* Vùng mã thường trước khối media đầu tiên. */
const baseRegion = code.slice(0, code.indexOf('@media (max-width: 767px)'));

describe('mrqc vòng 63 S5 — màu/nền hover và viền active không in lên giấy', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
    expect(code).toContain('--his-mau3-blue: #003087;');
    expect(code).toContain('--his-mau3-surface: #ffffff;');
  });

  it('tiền đề thật: liên kết/hàng bảng trong main mang hover, quy tắc nhuộm thắng quy tắc in', () => {
    /* Liên kết dữ liệu trong main đổi màu chữ khi rê chuột. */
    expect(usersClient).toContain('underline [overflow-wrap:anywhere] hover:text-[#00215C]');
    expect(manageBrowse).toContain('underline hover:text-[#00215C]');
    /* Hàng bảng dùng chung đổi nền khi rê chuột. */
    expect(appTable).toContain('hover:bg-slate-50');
    /* Máy chỉ chạm đã trung hòa hover dính về xanh gốc (0,3,0). */
    expect(hoverNone).toMatch(
      /\[class\*='hover:text-'\]\[class\*='00215C'\]:hover \{\s*color: var\(--his-mau3-blue\);\s*\}/,
    );
    /* Quy tắc in trả liên kết về chữ thường có độ ưu tiên thấp hơn. */
    expect(print).toMatch(/main a\[class\] \{\s*color: inherit;/);
    /* Viền active khi chạm vòng 55/57 chỉ có ở máy chỉ chạm. */
    expect(hoverNone).toMatch(/a:not\(:focus-visible\):active,/);
    expect(hoverNone).toMatch(/outline: 2px solid currentColor;/);
  });

  it('khi in, hover trong main trả chữ/nền về thường và viền active tắt như hover/focus', () => {
    expect(print).toMatch(
      /main a:hover,\s*main button:hover,\s*main tr:hover \{\s*color: inherit !important;\s*background-color: transparent !important;\s*\}/,
    );
    expect(print).toMatch(
      /a:active,\s*button:active,\s*summary:active,\s*tr:active,\s*label:active \{\s*outline: none !important;\s*\}/,
    );
    /* Chỉ ở bản in: màn hình thường/tương phản/forced-colors không đổi. */
    expect(baseRegion).not.toMatch(/main a:hover/);
    expect(contrast).not.toMatch(/main a:hover/);
    expect(forced).not.toMatch(/main a:hover/);
    expect(baseRegion).not.toMatch(/(^|\n)a:active,/);
  });

  it('guard cũ giữ nguyên: nút chính Highlight vòng 62, textarea vòng 61, tắt outline in vòng 60', () => {
    expect(forced).toMatch(
      /button\[class\*='bg-\[#003087\]'\],\s*a\[class\*='bg-\[#003087\]'\] \{\s*background: Highlight;\s*color: HighlightText;\s*\}/,
    );
    expect(code).toMatch(/(^|\n)textarea \{\s*resize: vertical;\s*\}/);
    expect(print).toMatch(
      /:focus-visible:focus-visible,\s*\.outline-none:focus,\s*a:hover,\s*button:hover,\s*summary:hover,\s*tr:hover,\s*label:hover,\s*label:has\(> input\[type='checkbox'\]:focus-visible\) \{\s*outline: none !important;\s*\}/,
    );
    expect(code.match(/label:not\(\.cursor-pointer\):has/g)).toHaveLength(7);
  });
});
