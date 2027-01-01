import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 21 S5 web-mrqc — bốn quy tắc chưa hiệu lực thật, đếm trên
 * src hiện tại (mẫu 3 giữ nguyên, không màu mới):
 * - Khung cây chọn người dùng là max-h-[560px] overflow-auto duy
 *   nhất; khối màn thấp vòng 4/6 mới thu khung cuộn của Shell nên
 *   ở khung nhìn cao dưới 560px (điện thoại xoay ngang) khung cây
 *   cao hơn cả màn hình, cuộn lồng hai lớp.
 * - Mục tiêu chạm 32/36px vòng 19 chỉ nâng lên 44px ở khổ hẹp,
 *   40px (7 chỗ cùng màn chọn người dùng) chưa nâng ở đâu; máy chỉ
 *   chạm khổ rộng như iPad ngang vẫn dưới chuẩn 44px của portal.
 * - Ở prefers-contrast, viền token đậm lên nhưng viền ngữ nghĩa
 *   nhạt border-red-300 (nút thử lại/xóa, 1,90:1 trên trắng) và
 *   border-amber-200/300 (1,25–1,44:1) không theo token nên vẫn
 *   nhạt như cũ, trừ hộp có role đã về currentColor vòng 5/10.
 * - In ấn vòng 7 trả chữ trắng của liên kết not-found về màu chữ
 *   nhưng nền xanh bg-[#003087] vẫn còn; in kèm nền thì chữ đậm
 *   trên xanh đậm chỉ còn 1,22:1.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const selector = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);
const bllx = readFileSync(resolve(__dirname, '../../src/components/BllxTree.tsx'), 'utf8');
const chamDiem = readFileSync(resolve(__dirname, '../../src/components/ChamDiemClient.tsx'), 'utf8');
const notFound = readFileSync(resolve(__dirname, '../../src/app/not-found.tsx'), 'utf8');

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

describe('mrqc vòng 21 S5 — khung cây màn thấp, mục tiêu chạm máy chỉ chạm, viền ngữ nghĩa tương phản, nền liên kết khi in', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: khung cây 560px, mục tiêu 40px (32/36px đã lên 44px vòng 29 S2), viền ngữ nghĩa nhạt, liên kết nền xanh', () => {
    expect(selector).toContain('max-h-[560px] overflow-auto');
    expect(selector.match(/min-h-\[40px\]/g)).toHaveLength(7);
    expect(selector).not.toContain('min-h-[36px]');
    expect(selector).not.toContain('min-h-[32px]');
    expect(bllx).toContain('border-amber-200');
    expect(chamDiem).toContain('border-red-300');
    expect(notFound).toContain('bg-[#003087]');
    expect(notFound).toContain('text-white');
  });

  it('màn thấp: khung cây 560px thu theo chiều cao khung nhìn như khung cuộn Shell', () => {
    const low = mediaBlock('@media (max-height: 500px) {');
    expect(low).toMatch(
      /\.max-h-\\\[560px\\\] \{[^}]*max-height: calc\(100vh - 9rem\);[^}]*max-height: calc\(100dvh - 9rem\);/,
    );
    /* Khung cuộn Shell vòng 4/6 giữ nguyên. */
    expect(low).toContain('nav li > ul');
    expect(low).toContain('details > nav');
  });

  it('mục tiêu chạm: 32/36/40px lên 44px ở khổ hẹp và máy chỉ chạm mọi khổ', () => {
    const narrow = mediaBlock('@media (max-width: 767px)');
    /* Quy tắc 32/36px vòng 19 giữ nguyên dạng, 40px thêm riêng. */
    expect(narrow).toMatch(
      /\.min-h-\\\[32px\\\],\s*\.min-h-\\\[36px\\\] \{[^}]*min-height: 44px;/,
    );
    expect(narrow).toMatch(/\.min-h-\\\[40px\\\] \{[^}]*min-height: 44px;/);
    const touch = mediaBlock('@media (hover: none) and (pointer: coarse)');
    expect(touch).toMatch(
      /\.min-h-\\\[32px\\\],\s*\.min-h-\\\[36px\\\],\s*\.min-h-\\\[40px\\\] \{[^}]*min-height: 44px;/,
    );
    /* Chống iOS phóng to ô nhập vòng 2 giữ nguyên trong cùng khối. */
    expect(touch).toContain('font-size: 16px');
  });

  it('prefers-contrast: viền ngữ nghĩa nhạt về currentColor như hộp role vòng 5/10', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    /* Selector theo đoạn tên class để không đưa tên màu ngoài
       bảng mẫu 3 vào CSS (guard vòng 1). */
    expect(contrast).toMatch(
      /\.border-red-300,\s*\[class\*='border-ambe'\] \{[^}]*border-color: currentColor;/,
    );
    /* Viền token và hộp role cũ giữ nguyên. */
    expect(contrast).toContain('--his-mau3-control-border: var(--his-mau3-text)');
    expect(contrast).toMatch(/\[role='alert'\][\s\S]*?border-color: currentColor;/);
  });

  it('in ấn: liên kết bỏ nền xanh cùng lúc chữ trắng về màu chữ vòng 7', () => {
    const print = mediaBlock('@media print');
    expect(print).toMatch(
      /a,\s*main a\[class\] \{[^}]*background-color: transparent;/,
    );
    expect(print).toMatch(/\.text-white \{[^}]*color: var\(--his-mau3-text\) !important;/);
    /* Mở khung cuộn khi in vòng 19/20 giữ nguyên. */
    expect(print).toMatch(/\.overflow-y-auto\s*\{[^}]*max-height: none !important;/);
  });

  it('guard các vòng S5 trước giữ nguyên: focus 3px, viền trắng thanh xanh, hover dính', () => {
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    expect(code).toMatch(
      /\.focus-visible\\:outline-white:focus-visible:focus-visible\s*\{[^}]*outline-color:\s*var\(--his-mau3-surface\);/,
    );
    const hoverNone = mediaBlock('@media (hover: none) {');
    expect(hoverNone).toMatch(
      /\.hover\\:text-slate-200:hover\s*\{[^}]*color:\s*var\(--his-mau3-surface\);/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight;/,
    );
  });
});
