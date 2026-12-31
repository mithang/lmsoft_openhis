import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 9 S5 web-mrqc — bổ sung lớp CSS còn thiếu thật của globals.css
 * mẫu 3 (một xanh #003087 / trắng / xám, không màu mới, không
 * gradient), đối chiếu src thật trên nền e674628c6:
 * - Chưa có chống tràn ngang toàn cục: danh mục thả xuống của Shell
 *   (absolute left-0 w-64) mở ở nhóm gần mép phải và hai bảng
 *   DrgGroupForm (w-full, không khung overflow-x-auto) đẩy cả trang
 *   cuộn ngang trên mobile; chuỗi dài không dấu cách (mã hồ sơ, mã
 *   tra cứu) cũng vậy. overflow-x: clip không tạo khung cuộn nên
 *   không phá sticky/focus như hidden (hidden chỉ là dự phòng cho
 *   trình duyệt cũ chưa hỗ trợ clip).
 * - Skip-link của Shell nhảy tới main[tabIndex=-1]; quy tắc
 *   :focus-visible chung sẽ vẽ viền 3px quanh toàn bộ nội dung
 *   chính, trong khi đích đến là cả vùng nội dung chứ không phải
 *   một điều khiển (mẫu GOV.UK/NHS: bỏ viền ở đích skip-link).
 * - LoginForm dùng autoComplete username/current-password nên
 *   Chrome nhuộm nền autofill xanh nhạt/vàng, phá nền trắng mẫu 3.
 * - 5 ô outline-none + focus:ring-2 (UsersClient, trang chủ) dựa
 *   vào box-shadow làm dấu focus; forced-colors loại bỏ box-shadow
 *   và select bấm chuột không khớp :focus-visible nên vòng 8 chưa
 *   phủ được, mất hẳn dấu focus ở chế độ tương phản hệ thống.
 * - forced-colors và prefers-contrast: more cùng bật: shorthand
 *   outline 3px của forced-colors ghi đè bề dày 4px vòng 8.
 * Print, reduced-motion, iOS-zoom, màn thấp vòng 1–8 đã đủ với src
 * hiện tại (không animate/transition, không h4, tabpanel chỉ dựng
 * một) nên chỉ giữ guard, không thêm thừa.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định về màu chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');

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

describe('mrqc vòng 9 S5 — globals.css mẫu 3 bổ sung', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không ép giữ màu ở forced-colors', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(code).not.toContain('forced-color-adjust: none');
  });

  it('chống tràn ngang toàn cục: clip (dự phòng hidden), chữ dài tự bẻ, ô bảng khổ hẹp bẻ được', () => {
    /* clip đứng sau hidden để trình duyệt hỗ trợ clip không tạo
       khung cuộn (giữ sticky và cuộn tới phần tử focus), trình
       duyệt cũ vẫn chặn được cuộn ngang cả trang. */
    expect(code).toMatch(
      /html,\s*\n?\s*body\s*\{[^}]*overflow-x:\s*hidden;[^}]*overflow-x:\s*clip;/,
    );
    /* overflow-wrap kế thừa từ body: mã hồ sơ/mã tra cứu dài không
       dấu cách bẻ dòng thay vì đẩy trang tràn ngang. */
    expect(code).toMatch(/body\s*\{[^}]*overflow-wrap:\s*break-word;/);
    /* Hai bảng DrgGroupForm không có khung cuộn ngang; ở khổ hẹp
       ô bảng phải bẻ được cả chuỗi không dấu cách (anywhere tính
       vào min-content, break-word thì không) để bảng vừa khung. */
    const narrow = mediaBlock('@media (max-width: 767px)');
    expect(narrow).toMatch(/th,\s*\n?\s*td\s*\{[^}]*overflow-wrap:\s*anywhere;/);
    /* Khung cuộn ngang có chủ đích của SysConfigClient giữ nguyên. */
    expect(code).not.toMatch(/\.overflow-x-auto\s*\{[^}]*overflow-x:\s*(?:hidden|clip)/);
  });

  it('đích skip-link main[tabindex=-1] không vẽ viền quanh toàn bộ nội dung', () => {
    expect(code).toMatch(
      /main\[tabindex='-1'\]:focus\s*\{[^}]*outline:\s*none;/,
    );
    /* Ở forced-colors, quy tắc nhân đôi pseudo-class vòng 8
       (0,2,0) thắng quy tắc trần ở trên (0,1,1) nên phải nhắc lại
       việc bỏ viền với độ ưu tiên cao hơn trong khối đó. */
    const forced = mediaBlock('@media (forced-colors: active)');
    expect(forced).toMatch(
      /main\[tabindex='-1'\]:focus-visible\s*\{[^}]*outline:\s*none;/,
    );
    /* Phần tử tương tác thường vẫn có viền focus mẫu 3. */
    expect(code).toMatch(
      /:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\)/,
    );
  });

  it('autofill đăng nhập giữ nền trắng và chữ mẫu 3, không nhuộm màu trình duyệt', () => {
    /* LoginForm: autoComplete username/current-password. Bóng inset
       phủ nền autofill của Chrome, chữ và con trỏ theo token. */
    expect(code).toMatch(
      /input:-webkit-autofill\s*\{[^}]*-webkit-text-fill-color:\s*var\(--his-mau3-text\)[^}]*box-shadow:\s*inset 0 0 0 1000px var\(--his-mau3-surface\)/,
    );
  });

  it('forced-colors: ô outline-none + ring vẫn có dấu focus khi bấm chuột', () => {
    const forced = mediaBlock('@media (forced-colors: active)');
    /* Ring là box-shadow, bị hệ thống loại bỏ ở chế độ này; select
       bấm chuột không khớp :focus-visible nên cần :focus thường. */
    expect(forced).toMatch(
      /\.outline-none:focus\s*\{[^}]*outline:\s*3px solid Highlight;[^}]*outline-offset:\s*2px;/,
    );
    /* Viền focus bàn phím vòng 8 giữ nguyên. */
    expect(forced).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight/,
    );
  });

  it('forced-colors + prefers-contrast more: viền focus giữ bề dày 4px vòng 8', () => {
    const both = mediaBlock(
      '@media (forced-colors: active) and (prefers-contrast: more)',
    );
    expect(both).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline-width:\s*4px;/,
    );
    /* Viền 4px trong khung cuộn ngang lùi vào trong đủ 4px. */
    expect(both).toMatch(
      /\.overflow-x-auto :focus-visible:focus-visible\s*\{[^}]*outline-offset:\s*-4px;/,
    );
    expect(both).toMatch(/\.outline-none:focus\s*\{[^}]*outline-width:\s*4px;/);
  });

  it('print, reduced-motion, iOS-zoom, màn thấp vòng 1–8 giữ nguyên, không thêm thừa', () => {
    const print = code.slice(code.indexOf('@media print'));
    expect(print).toMatch(/@page\s*\{[^}]*size:\s*A4[^}]*margin:\s*16mm/);
    expect(print).toMatch(/thead\s*\{[^}]*display:\s*table-header-group/);
    expect(print).toMatch(/\.min-h-screen\s*\{[^}]*min-height:\s*0\s*!important/);
    const motion = mediaBlock('@media (prefers-reduced-motion: reduce)');
    expect(motion).toContain('animation-duration: 0.01ms !important');
    expect(motion).toContain('*::backdrop');
    for (const query of ['@media (max-width: 767px)', '@media (hover: none) and (pointer: coarse)']) {
      const block = mediaBlock(query);
      expect(block, query).toContain('font-size: 16px');
      expect(block, query).toContain('[contenteditable]');
    }
    const low = mediaBlock('@media (max-height: 500px)');
    expect(low).toMatch(/nav li > ul\s*\{[^}]*overflow-y:\s*auto/);
    expect(low).toMatch(/details > nav[^{]*\{[^}]*overflow-y:\s*auto/);
  });

  it('ngoặc, chú thích cân bằng và không ký tự CJK', () => {
    expect((code.match(/\{/g) ?? []).length).toBe((code.match(/\}/g) ?? []).length);
    expect((css.match(/\/\*/g) ?? []).length).toBe((css.match(/\*\//g) ?? []).length);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
  });
});
