import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 24 S5 web-mrqc — năm quy tắc chưa hiệu lực/defect thật, đếm
 * trên src hiện tại và component dùng chung ui-web mà tailwind.config
 * quét vào portal (mẫu 3 giữ nguyên, không màu mới):
 * - In ấn: label:has(input) ẩn nhãn biểu mẫu, nhưng nhãn ô kiểm
 *   trong li là nội dung thật — danh sách vai trò của
 *   UserDetailClient và tên người dùng trong cây chọn người dùng
 *   biến mất khỏi bản in; ô kiểm đã chọn trong bảng DonXinClient
 *   cũng mất dấu đã chọn. Nút lọc trạng thái dạng viên
 *   (aria-pressed, DonXinClient/TinNhanClient) bị ẩn cùng mọi nút
 *   nên bản in không nói danh sách đang lọc theo trạng thái nào,
 *   cùng cảnh nhãn tab vòng 23.
 * - Tương phản chế độ thường: nút thử lại/xóa viền border-red-300
 *   chỉ 1,90:1 trên trắng (1,74:1 trên nền lỗi) nên ranh giới điều
 *   khiển dưới chuẩn 3:1 mà vòng 19 đã áp cho viền D0D7DE; gạch
 *   chân decoration-amber-300 của mẫu chưa ghép BllxTree chỉ
 *   1,39:1 trên nền cảnh báo, trong khi decoration-slate-300 đã
 *   được nhuộm về viền điều khiển từ vòng 2.
 * - Màn thấp và in ấn: trạng thái tải/rỗng/lỗi dùng chung
 *   (AppStates) chặn min-h-[160px] kèm py-8; đệm py-8 đã thu ở
 *   màn thấp vòng 7 nhưng chiều cao tối thiểu 160px vẫn chiếm
 *   gần nửa khung nhìn xoay ngang và để khoảng trắng lớn trên
 *   giấy.
 * - Prefers-contrast: nút aria-expanded đang mở (nhóm menu Shell
 *   khi nhóm không phải trang hiện tại, nút +/- và Mở rộng tất cả
 *   của BllxTree) chỉ khác nút đóng ở mũi tên/dấu +-, trong khi
 *   forced-colors vòng 4 đã gạch chân Highlight; chế độ tương
 *   phản cao hơn chưa có dấu hiệu hình dạng tương ứng.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const donXin = readFileSync(
  resolve(__dirname, '../../src/components/DonXinClient.tsx'),
  'utf8',
);
const tinNhan = readFileSync(
  resolve(__dirname, '../../src/components/TinNhanClient.tsx'),
  'utf8',
);
const userDetail = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/[account]/UserDetailClient.tsx'),
  'utf8',
);
const selector = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);
const bllxTree = readFileSync(
  resolve(__dirname, '../../src/components/BllxTree.tsx'),
  'utf8',
);
const shell = readFileSync(
  resolve(__dirname, '../../src/components/Shell.tsx'),
  'utf8',
);
const appStates = readFileSync(
  resolve(__dirname, '../../../../packages/ui-web/src/AppStates.tsx'),
  'utf8',
);
const tailwindConfig = readFileSync(
  resolve(__dirname, '../../tailwind.config.ts'),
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

describe('mrqc vòng 24 S5 — in ô kiểm/lọc trạng thái, viền đỏ/gạch amber, trạng thái 160px, aria-expanded contrast', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src và ui-web: nhãn ô kiểm trong li/td, nút lọc viên, viền đỏ, gạch amber, min-h 160px', () => {
    expect(userDetail).toContain('data-testid={`role-assign-check-${o.id}`}');
    expect(userDetail).toContain('<span>{o.name}');
    expect(selector).toContain('data-testid={`user-selector-check-${node.id}`}');
    expect(selector).toContain("{node.text || 'Chưa có tên'}");
    expect(donXin).toContain('aria-label={`Chọn đơn ${fmt(r.Id)}');
    expect(donXin).toContain("status === s.value ? 'border-[#003087] bg-[#003087] text-white'");
    expect(tinNhan).toContain("status === s.value ? 'border-[#003087] bg-[#003087] text-white'");
    expect(donXin).toContain('rounded-full border px-4');
    expect(tinNhan).toContain('rounded-full border px-4');
    expect(bllxTree).toContain('underline decoration-amber-300 underline-offset-2');
    expect(appStates).toContain('min-h-[160px]');
    expect(tailwindConfig).toContain('../../packages/ui-web/src/**/*.{ts,tsx}');
    expect(shell).toContain('aria-expanded={open}');
    expect(bllxTree).toContain('aria-expanded={allExpanded}');
    expect(bllxTree).toContain('aria-expanded={isOpen}');
  });

  it('in ấn: nhãn ô kiểm trong li hiện lại kèm ô vuông trạng thái, ô đã chọn trong bảng có dấu', () => {
    const print = mediaBlock('@media print');
    /* Ẩn nhãn biểu mẫu gốc giữ nguyên làm nền cho ngoại lệ này. */
    expect(print).toContain('label:has(input)');
    expect(print).toMatch(
      /main li > label:has\(> input\[type='checkbox'\]\)\s*\{[^}]*display: flex !important;[^}]*min-height: 0;/,
    );
    expect(print).toMatch(
      /main li > label:has\(> input\[type='checkbox'\]\)::before\s*\{[^}]*content: '☐';/,
    );
    expect(print).toMatch(
      /main li > label:has\(> input\[type='checkbox'\]:checked\)::before\s*\{[^}]*content: '☑';/,
    );
    expect(print).toMatch(
      /main li > label:has\(> input\[type='checkbox'\]:checked\)\s*\{[^}]*font-weight: 700;/,
    );
    /* Ô kiểm trong ô bảng DonXin: chỉ dòng đã chọn mới hiện dấu,
       dòng chưa chọn giữ ô trống như trước. */
    expect(print).toMatch(
      /main td label:has\(> input\[type='checkbox'\]:checked\)\s*\{[^}]*display: inline-flex !important;[^}]*min-height: 0;[^}]*min-width: 0;/,
    );
    expect(print).toMatch(
      /main td label:has\(> input\[type='checkbox'\]:checked\)::before\s*\{[^}]*content: '☑';/,
    );
  });

  it('in ấn: chỉ nút lọc trạng thái đang chọn hiện như tiêu đề, nút chưa chọn vẫn ẩn', () => {
    const print = mediaBlock('@media print');
    expect(print).toMatch(
      /button\.rounded-full\[aria-pressed='true'\]\s*\{[^}]*display: inline-block !important;[^}]*min-height: 0;[^}]*border: none;[^}]*background-color: transparent;[^}]*color: var\(--his-mau3-text\);[^}]*font-weight: 700;/,
    );
    /* Ẩn button gốc và nhãn tab vòng 23 giữ nguyên. */
    expect(print).toMatch(/button,\s*\n\s*form,/);
    expect(print).toMatch(
      /\[role='tab'\]\[aria-selected='true'\]\s*\{[^}]*display: inline-block !important;/,
    );
  });

  it('chế độ thường: viền nút đỏ và gạch chân amber theo màu chữ ngữ nghĩa sẵn có', () => {
    const base = code.slice(0, code.indexOf('@media (max-width: 767px)'));
    expect(base).toMatch(
      /button\.border-red-300\s*\{[^}]*border-color: currentColor;/,
    );
    expect(base).toMatch(
      /\.decoration-amber-300\s*\{[^}]*text-decoration-color: currentColor;/,
    );
    /* Khung cảnh báo/lỗi không phải điều khiển giữ viền nhạt ở chế
       độ thường và chỉ đậm ở prefers-contrast vòng 21. */
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\.border-red-300,\s*\n\s*\[class\*='border-ambe'\]\s*\{[^}]*border-color: currentColor;/,
    );
  });

  it('màn thấp và in ấn: trạng thái dùng chung bỏ chiều cao tối thiểu 160px', () => {
    const lowHeight = mediaBlock('@media (max-height: 500px) {');
    expect(lowHeight).toMatch(
      /\.min-h-\\\[160px\\\]\s*\{[^}]*min-height: 0;/,
    );
    /* Đệm py-8 thu ở màn thấp vòng 7 và mục tiêu chạm giữ nguyên. */
    expect(lowHeight).toMatch(/\.py-8,\s*\n\s*\.py-6\s*\{[^}]*padding-top: 1rem;/);
    const print = mediaBlock('@media print');
    expect(print).toMatch(
      /\.min-h-\\\[160px\\\]\s*\{[^}]*min-height: 0 !important;/,
    );
  });

  it('prefers-contrast: nút aria-expanded đang mở gạch chân dày xanh mẫu 3, forced-colors vẫn thắng khi cùng bật', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[aria-expanded='true'\]\s*\{[^}]*border-bottom: 3px solid var\(--his-mau3-blue\);/,
    );
    /* Khối forced-colors đứng sau khối contrast nên gạch chân
       Highlight vòng 4 thắng khi cả hai chế độ cùng bật. */
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\[aria-expanded='true'\]\s*\{[^}]*border-bottom: 3px solid Highlight;/,
    );
    expect(code.indexOf('@media (prefers-contrast: more) {')).toBeLessThan(
      code.indexOf('@media (forced-colors: active) {'),
    );
  });

  it('guard các vòng S5 trước giữ nguyên: focus 3px, details/tab in, autofill forced, aria-pressed contrast', () => {
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    const print = mediaBlock('@media print');
    expect(print).toMatch(
      /main details:not\(\[open\]\) > \*:not\(summary, button, form, input, select, textarea, label\)\s*\{[^}]*display: revert !important;/,
    );
    expect(print).toMatch(/div\.min-h-screen > div,/);
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /input:-webkit-autofill\s*\{[^}]*-webkit-text-fill-color: FieldText;/,
    );
    expect(forced).toMatch(/div\.h-2 > div\.h-2\s*\{[^}]*background:\s*Highlight;/);
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(
      /\[aria-pressed='true'\]\s*\{[^}]*background-color: var\(--his-mau3-blue\);/,
    );
    const hoverNone = mediaBlock('@media (hover: none) {');
    expect(hoverNone).toMatch(
      /\.bg-white\.hover\\:bg-slate-50:hover\s*\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
  });
});
