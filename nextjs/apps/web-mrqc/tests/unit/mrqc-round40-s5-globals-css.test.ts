import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 40 S5 web-mrqc — in tách tiêu đề khỏi nội dung và nhãn ô
 * kiểm thiếu con trỏ bấm được (mẫu 3 giữ nguyên, không màu mới),
 * đếm trên src hiện tại:
 * - In ấn: summary trong main (danh mục hạng mục DonXinClient,
 *   nút khoa/tổ chức cây chọn người dùng) hiện như tiêu đề của
 *   phần details đã mở hết khi in từ vòng 23, nhưng khối in chưa
 *   đặt break cho summary nên tiêu đề có thể nằm cuối trang tách
 *   khỏi danh sách/cây ở trang sau, khác h1/h2/h3/caption/dt đã
 *   có break-after avoid. Hàng dl bọc trong div (chi tiết dòng
 *   ManageBrowse/BllxTree, hồ sơ người dùng, toàn văn) cũng chưa
 *   có break-inside: dt break-after và dd break-inside vòng 4/6
 *   không giữ được cặp thuật ngữ/định nghĩa khi cả hai là mục
 *   flex/grid trong div bọc, trang in có thể tách nhãn khỏi giá
 *   trị của chính nó.
 * - Nhãn ô kiểm: chỉ nhãn trong ô bảng DonXinClient mang
 *   cursor-pointer; nhãn vai trò UserDetailClient và nhãn tùy
 *   chọn/cây UserSelectorClient bấm được cả dòng 44px nhưng con
 *   trỏ vẫn mặc định như chữ thường. Selector :has theo ô kiểm
 *   con trực tiếp cho con trỏ pointer, loại trừ ô khóa
 *   aria-disabled để nhãn vai trò đang lưu/xác nhận giữ
 *   cursor-not-allowed của component.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const donXin = readFileSync(resolve(__dirname, '../../src/components/DonXinClient.tsx'), 'utf8');
const selector = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);
const userDetail = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/[account]/UserDetailClient.tsx'),
  'utf8',
);
const manageBrowse = readFileSync(
  resolve(__dirname, '../../src/components/ManageBrowse.tsx'),
  'utf8',
);
const bllxTree = readFileSync(resolve(__dirname, '../../src/components/BllxTree.tsx'), 'utf8');
const toanVan = readFileSync(resolve(__dirname, '../../src/components/ToanVanHoSo.tsx'), 'utf8');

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

const CHECKBOX_LABEL_CURSOR =
  /label:has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\)\)\s*\{\s*cursor: pointer;\s*\}/;

describe('mrqc vòng 40 S5 — in không tách summary/hàng dl, nhãn ô kiểm có con trỏ bấm được', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: summary trong main, hàng dl bọc div, nhãn ô kiểm chưa có cursor-pointer', () => {
    expect(donXin).toContain('Xem danh mục hạng mục kiểm soát');
    expect(selector).toContain(
      '<summary className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-md',
    );
    /* Hàng dl là div bọc cặp dt/dd trong lưới/flex, không phải
       dt/dd trần kề nhau. */
    expect(manageBrowse).toContain('<dl className="mt-3 grid gap-2 md:grid-cols-2">');
    expect(bllxTree).toContain('<dl className="mt-3 grid gap-2 md:grid-cols-2">');
    expect(toanVan).toContain(
      '<dl className="grid gap-2 border-b border-slate-100 px-4 py-3 text-sm md:grid-cols-4">',
    );
    expect(userDetail).toContain(
      '<div className="flex min-w-0 max-w-full flex-col gap-0.5 border-b border-slate-100 py-2 last:border-0 sm:flex-row sm:gap-4">',
    );
    /* Chỉ nhãn ô bảng DonXinClient có cursor-pointer; nhãn vai
       trò và nhãn chọn người dùng thì không, nhãn vai trò khóa
       theo aria-disabled kèm cursor-not-allowed tại component. */
    expect(donXin).toContain(
      '<label className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center cursor-pointer">',
    );
    expect(userDetail).toContain("saving || confirming ? ' cursor-not-allowed' : ''");
    expect(userDetail).toContain("aria-disabled={saving || confirming || undefined}");
    expect(selector).toContain('<label className="flex min-h-[44px] items-center gap-2 text-sm text-slate-800">');
    expect(selector).toContain('<label className="flex min-h-[44px] items-center gap-2">');
    expect(selector).not.toContain('cursor-pointer">\n              <input');
  });

  it('in: summary không tách khỏi nội dung details, hàng dl không tách nhãn khỏi giá trị', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /main summary\s*\{[^}]*break-inside: avoid;[^}]*break-after: avoid;/,
    );
    expect(print).toMatch(/dl > div[^{]*\{[^}]*break-inside: avoid;/);
    /* Quy tắc ngắt trang vòng 3/4/6 giữ nguyên bên cạnh. */
    expect(print).toMatch(/\bdt\b[^{]*\{[^}]*break-after: avoid;/);
    expect(print).toMatch(/li,\s*\n?\s*tr,[^{]*\{[^}]*break-inside: avoid;/);
    /* Summary ngoài main (menu hệ thống Shell) vẫn ẩn hẳn khi in,
       quy tắc mới chỉ nhắm summary trong main. */
    expect(print).toMatch(/details:not\(main details\)/);
    expect(print).not.toMatch(/(^|\n)\s*summary\s*\{[^}]*break-after/);
  });

  it('nhãn ô kiểm bấm được có con trỏ pointer, ô khóa aria-disabled giữ cursor-not-allowed', () => {
    expect(code).toMatch(CHECKBOX_LABEL_CURSOR);
    /* Loại trừ nằm ngay trong selector nên nhãn khóa không bị
       pointer đè; không có bản sao selector thiếu loại trừ. */
    expect(code).not.toMatch(
      /label:has\(> input\[type='checkbox'\]\)\s*\{\s*cursor: pointer;/,
    );
    /* Quy tắc ở chế độ thường, không nằm trong khối in hay
       forced-colors. */
    const print = mediaBlock('@media print {');
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(print).not.toMatch(CHECKBOX_LABEL_CURSOR);
    expect(forced).not.toMatch(CHECKBOX_LABEL_CURSOR);
  });

  it('guard các vòng S5 trước giữ nguyên: focus thanh trên, bôi chọn đảo màu, in ẩn skip-link, hover nút khóa', () => {
    expect(code).toMatch(
      /header button:focus-visible:focus-visible\s*\{[^}]*outline-color: var\(--his-mau3-surface\);/,
    );
    expect(code).toMatch(
      /\[class\*='bg-\[#003087\]'\]::selection,\s*\[class\*='bg-\[#003087\]'\] ::selection,\s*\.bg-teal-700::selection,\s*\.bg-teal-700 ::selection\s*\{[^}]*background: var\(--his-mau3-surface\);[^}]*color: var\(--his-mau3-blue\);/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/a\[href='#mrqc-main-content'\]\s*\{[^}]*display: none !important;/);
    expect(print).toMatch(
      /\[class\*='D0D7DE'\]\[class\*='border-l-'\]\s*\{[^}]*border-left-color: var\(--his-mau3-blue\);/,
    );
    expect(code).toMatch(
      /button\.bg-white\[aria-disabled='true'\]\.hover\\:bg-slate-100:not\(\[aria-pressed='true'\]\):hover\s*\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
  });
});
