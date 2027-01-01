import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 22 S5 web-mrqc — năm quy tắc chưa hiệu lực/defect thật, đếm
 * trên src hiện tại (mẫu 3 giữ nguyên, không màu mới):
 * - Menu thả xuống của Shell là ul absolute left-0 w-64 trong
 *   li.relative; ở khổ hẹp nhóm gần mép phải (Thông báo) mở danh
 *   mục tràn khỏi khung nhìn và bị overflow-x clip vòng 9 cắt mất
 *   một phần, mục trong danh mục không bấm/đọc đủ được.
 * - Ô aria-invalid chỉ có viền đứt nét ở prefers-contrast và
 *   forced-colors (vòng 7); chế độ thường class ô nhập không đổi
 *   theo trạng thái lỗi nên ô sai trông hệt ô thường, chỉ chữ lỗi
 *   bên cạnh nói trường nào sai.
 * - Hộp lỗi dạng div bg-red-50 bọc span role=alert + nút thử lại
 *   (11 chỗ, không class border, không role trên chính div) không
 *   được viền hộp vòng 5/10; ở prefers-contrast và forced-colors
 *   nền ngữ nghĩa mất đi nên hộp mất hẳn ranh giới.
 * - Thanh tỉ lệ chỉ số trang chủ (div h-2, duy nhất trong src) chỉ
 *   khác nhau bằng nền xanh trên nền xám nhạt; forced-colors ép cả
 *   hai về Canvas và in ấn economy bỏ nền nên thanh biến mất.
 * - Ghi chú menu cố định của Shell là div con trực tiếp duy nhất
 *   của khung div.min-h-screen, không thuộc header/nav/details/
 *   form nên lọt vào bản in mỗi khi /api/menu lỗi.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const shell = readFileSync(resolve(__dirname, '../../src/components/Shell.tsx'), 'utf8');
const home = readFileSync(resolve(__dirname, '../../src/app/page.tsx'), 'utf8');
const loginForm = readFileSync(
  resolve(__dirname, '../../src/components/LoginForm.tsx'),
  'utf8',
);
const chamDiem = readFileSync(
  resolve(__dirname, '../../src/components/ChamDiemClient.tsx'),
  'utf8',
);
const tinNhan = readFileSync(
  resolve(__dirname, '../../src/components/TinNhanClient.tsx'),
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

describe('mrqc vòng 22 S5 — menu mobile bị cắt, ô lỗi thường, hộp lỗi contrast/forced, thanh tỉ lệ, ghi chú menu khi in', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: dropdown w-64 trong li.relative, aria-invalid, hộp lỗi div, thanh h-2, ghi chú menu', () => {
    expect(shell).toContain('className="relative shrink-0"');
    expect(shell).toContain('absolute left-0 top-full z-50 w-64');
    expect(shell).toContain('data-testid="static-menu-note"');
    expect(shell).toContain('flex min-h-screen flex-col');
    expect(loginForm).toContain("aria-invalid={fieldError === 'username'");
    expect(loginForm).not.toContain('border-red');
    expect(chamDiem.match(/<div className="[^"]*bg-red-50/g)).toHaveLength(2);
    expect(tinNhan.match(/<div className="[^"]*bg-red-50/g)).toHaveLength(3);
    expect(home.match(/h-2/g)).toHaveLength(2);
    expect(home).toContain('aria-hidden="true"');
  });

  it('mobile: danh mục thả xuống trải hết bề ngang thanh menu, không bị mép phải cắt', () => {
    const narrow = mediaBlock('@media (max-width: 767px)');
    /* li bỏ relative để ul neo theo nav (relative) thay vì nhóm;
       bản [class] thắng w-64/left-0 của component. */
    expect(narrow).toMatch(/nav li\.relative\s*\{[^}]*position:\s*static;/);
    expect(narrow).toMatch(
      /nav li > ul\[class\]\s*\{[^}]*left:\s*0\.5rem;[^}]*right:\s*0\.5rem;[^}]*width:\s*auto;/,
    );
    /* Chống iOS phóng to ô nhập và mục tiêu chạm vòng 19/21 giữ nguyên. */
    expect(narrow).toContain('font-size: 16px');
    expect(narrow).toMatch(/\.min-h-\\\[40px\\\] \{[^}]*min-height: 44px;/);
  });

  it('chế độ thường: ô aria-invalid có viền đứt nét như dấu hiệu hình dạng vòng 7', () => {
    /* Quy tắc ngoài mọi @media: đứng trước khối khổ hẹp đầu tiên. */
    const base = code.slice(0, code.indexOf('@media (max-width: 767px)'));
    expect(base).toMatch(
      /\[aria-invalid='true'\]\s*\{[^}]*border-width:\s*2px;[^}]*border-style:\s*dashed;/,
    );
    /* Bản 3px ở prefers-contrast/forced-colors vòng 7 giữ nguyên. */
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    expect(contrast).toMatch(
      /\[aria-invalid='true'\]\s*\{[^}]*border-width:\s*3px;[^}]*border-style:\s*dashed;/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /\[aria-invalid='true'\]\s*\{[^}]*border-width:\s*3px;[^}]*border-style:\s*dashed;/,
    );
  });

  it('hộp lỗi div không role: viền currentColor ở contrast, CanvasText ở forced-colors', () => {
    const contrast = mediaBlock('@media (prefers-contrast: more)');
    expect(contrast).toMatch(
      /div\[class\*='bg-red-'\]\s*\{[^}]*border:\s*2px solid currentColor;/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /div\[class\*='bg-red-'\]\s*\{[^}]*border:\s*1px solid CanvasText;/,
    );
    /* Hộp role vòng 5/10 và viền ngữ nghĩa vòng 21 giữ nguyên. */
    expect(contrast).toMatch(/\[role='alert'\][\s\S]*?border-color: currentColor;/);
    expect(contrast).toMatch(/\.border-red-300,\s*\[class\*='border-ambe'\]/);
  });

  it('thanh tỉ lệ h-2: forced-colors theo Highlight/CanvasText, in giữ nền xanh mẫu 3', () => {
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(/div\.h-2\s*\{[^}]*outline:\s*1px solid CanvasText;/);
    expect(forced).toMatch(
      /div\.h-2 > div\.h-2\s*\{[^}]*background:\s*Highlight;/,
    );
    const print = mediaBlock('@media print');
    expect(print).toMatch(
      /div\.h-2\s*\{[^}]*outline:\s*1px solid var\(--his-mau3-control-border\);/,
    );
    expect(print).toMatch(
      /div\.h-2 > div\.h-2\s*\{[^}]*background-color:\s*var\(--his-mau3-blue\);[^}]*print-color-adjust:\s*exact;/,
    );
  });

  it('in ấn: ghi chú menu cố định không lọt bản in, nội dung main giữ nguyên', () => {
    const print = mediaBlock('@media print');
    expect(print).toMatch(/div\.min-h-screen > div,/);
    expect(print).toMatch(/main,\s*main\[class\] \{[^}]*max-width: none;/);
    /* Mở khung cuộn và bỏ nền liên kết vòng 19/20/21 giữ nguyên. */
    expect(print).toMatch(/\.overflow-y-auto\s*\{[^}]*max-height: none !important;/);
    expect(print).toMatch(/a,\s*main a\[class\] \{[^}]*background-color: transparent;/);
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
    const low = mediaBlock('@media (max-height: 500px) {');
    expect(low).toMatch(/\.max-h-\\\[560px\\\] \{[^}]*max-height: calc\(100dvh - 9rem\);/);
  });
});
