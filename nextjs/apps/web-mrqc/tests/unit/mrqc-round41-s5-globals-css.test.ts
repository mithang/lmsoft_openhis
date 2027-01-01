import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 41 S5 web-mrqc — hai quy tắc focus chưa hiệu lực quanh
 * skip-link của Shell (mẫu 3 giữ nguyên, không màu mới), đếm trên
 * src hiện tại:
 * - Đích skip-link main tabindex=-1: quy tắc bỏ viền vòng 9
 *   `main[tabindex='-1']:focus` độ ưu tiên 0,1,1 thua quy tắc nền
 *   `:focus-visible:focus-visible` nhân đôi vòng 12 (0,2,0) nên
 *   khi kích hoạt skip-link bằng bàn phím và main khớp
 *   :focus-visible, viền xanh 3px (4px ở prefers-contrast) vẫn vẽ
 *   quanh toàn bộ nội dung chính, đúng điều vòng 9 muốn tránh;
 *   forced-colors đã có bản :focus-visible thắng từ vòng 9 nhưng
 *   chế độ thường thì chưa.
 * - Chính skip-link hiện ở góc trên trái đè lên thanh trên xanh
 *   mẫu 3 của Shell (focus:absolute/top-4/left-4, hộp trắng) nhưng
 *   viền focus của nó là xanh mẫu 3 (utility focus:outline-[#003087]
 *   và quy tắc nền vòng 12 cùng màu), tách khỏi hộp 2px nên nằm
 *   trọn trên nền thanh trên cùng mã xanh, tương phản 1:1 như nút
 *   Đăng xuất vòng 38 và liên kết thông tin cá nhân vòng 20.
 *   Selector neo theo href đích trả màu viền về token trắng mẫu 3;
 *   forced-colors trả về Highlight như hai chỗ trong thanh trên.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const shell = readFileSync(resolve(__dirname, '../../src/components/Shell.tsx'), 'utf8');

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

const SKIP_LINK_FOCUS =
  /a\[href='#mrqc-main-content'\]:focus:focus\s*\{[^}]*outline-color: var\(--his-mau3-surface\);/;
const MAIN_FOCUS_VISIBLE_NONE =
  /main\[tabindex='-1'\]:focus-visible:focus-visible\s*\{\s*outline-style: none;\s*\}/;

describe('mrqc vòng 41 S5 — skip-link viền trắng trên thanh xanh, đích main không viền focus-visible', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: skip-link hộp trắng đè thanh xanh, đích main tabindex -1 duy nhất', () => {
    expect(shell).toContain('href="#mrqc-main-content"');
    expect(shell).toContain(
      'sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-md focus:bg-white',
    );
    expect(shell).toContain('focus:outline-2 focus:outline-offset-2 focus:outline-[#003087]');
    expect(shell).toContain('<header className="bg-[#003087] text-white">');
    expect(shell).toContain('<main id="mrqc-main-content" tabIndex={-1}');
    /* Quy tắc nền nhân đôi vòng 12 là quy tắc thắng quy tắc bỏ
       viền vòng 9 ở chế độ thường. */
    expect(baseRegion).toMatch(
      /:focus-visible:focus-visible\s*\{\s*outline: 3px solid var\(--his-mau3-blue\);/,
    );
    expect(baseRegion).toMatch(/main\[tabindex='-1'\]:focus\s*\{\s*outline: none;\s*\}/);
  });

  it('đích main bỏ viền cả khi khớp focus-visible, ở chế độ thường lẫn prefers-contrast', () => {
    /* Selector nhân đôi pseudo-class (0,3,1) thắng quy tắc nền
       vòng 12 và bề dày 4px prefers-contrast (cùng 0,2,0), nên
       outline-style: none không bị bề dày ghi đè thành viền. */
    expect(baseRegion).toMatch(MAIN_FOCUS_VISIBLE_NONE);
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(/:focus-visible:focus-visible\s*\{\s*outline-width: 4px;/);
    /* Quy tắc bỏ viền vòng 9 giữ nguyên cho focus không phải
       focus-visible (bấm chuột vào skip-link). */
    expect(baseRegion).toMatch(/main\[tabindex='-1'\]:focus\s*\{\s*outline: none;\s*\}/);
    /* Forced-colors vòng 9 giữ nguyên, không bị quy tắc mới đè
       thành mất viền của phần tử tương tác trong main. */
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(/main\[tabindex='-1'\]:focus-visible\s*\{\s*outline: none;\s*\}/);
    expect(code).not.toMatch(/main\s+:focus-visible[^{]*\{\s*outline-style: none;/);
  });

  it('skip-link viền focus trắng mẫu 3 trên thanh xanh, forced-colors về Highlight', () => {
    expect(baseRegion).toMatch(SKIP_LINK_FOCUS);
    /* Chỉ đổi màu viền: bề dày/offset vẫn theo utility của Shell
       và quy tắc nền vòng 12, không tắt viền. */
    expect(baseRegion).not.toMatch(
      /a\[href='#mrqc-main-content'\]:focus:focus\s*\{[^}]*outline: none;/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /a\[href='#mrqc-main-content'\]:focus:focus\s*\{[^}]*outline-color: Highlight;/,
    );
    /* In ấn vẫn ẩn hẳn skip-link như vòng 32, quy tắc màu viền
       không lọt vào khối in. */
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/a\[href='#mrqc-main-content'\]\s*\{[^}]*display: none !important;/);
    expect(print).not.toMatch(SKIP_LINK_FOCUS);
  });

  it('guard các vòng S5 trước giữ nguyên: focus thanh trên, nhãn ô kiểm, in summary/hàng dl, hover nút khóa', () => {
    expect(code).toMatch(
      /header button:focus-visible:focus-visible\s*\{[^}]*outline-color: var\(--his-mau3-surface\);/,
    );
    expect(code).toMatch(
      /\.focus-visible\\:outline-white:focus-visible:focus-visible\s*\{[^}]*outline-color: var\(--his-mau3-surface\);/,
    );
    expect(code).toMatch(
      /label:has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\)\)\s*\{\s*cursor: pointer;\s*\}/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/main summary\s*\{[^}]*break-inside: avoid;[^}]*break-after: avoid;/);
    expect(print).toMatch(/dl > div[^{]*\{[^}]*break-inside: avoid;/);
    expect(code).toMatch(
      /button\.bg-white\[aria-disabled='true'\]\.hover\\:bg-slate-100:not\(\[aria-pressed='true'\]\):hover\s*\{[^}]*background-color: var\(--his-mau3-surface\);/,
    );
  });
});
