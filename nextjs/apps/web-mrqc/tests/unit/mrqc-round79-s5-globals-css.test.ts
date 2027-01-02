import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 79 S5 web-mrqc — nút chính xanh mẫu 3 còn thiếu dấu
 * hiệu rê chuột ở chế độ thường:
 * - Nút chính AppButton mang hover:bg-teal-800 nhưng quy tắc
 *   nhuộm vòng 1 trả cả nền gốc bg-teal-700 lẫn nền hover về
 *   cùng token xanh #003087 nên rê chuột thật vào không đổi
 *   gì cả; bốn chuỗi nút chính viết trực tiếp bg-[#003087]
 *   (hai nút của DrgGroupForm, btnCls của SsoAdminGrids và
 *   SysConfigClient) không mang utility hover: nào cũng vậy,
 *   khác sáu chuỗi nút chính/liên kết cùng họ đã có
 *   hover:bg-[#00215C] và nút chuyển cơ sở của OrgSwitchList
 *   gắn hover có điều kiện. Không thêm màu mới để làm nền
 *   đậm hơn (mẫu 3 chỉ một xanh) nên dấu hiệu hover là gạch
 *   chân chữ trắng dày 2px, lệch 3px, cùng bề dày gạch chân
 *   nút dữ liệu vòng 76.
 * - Loại trừ nút khóa disabled/aria-disabled (đang gửi/tải)
 *   như họ vòng 71/77/78, nút đang chọn aria-pressed/
 *   aria-selected (nút lọc viên DonXinClient/TinNhanClient,
 *   tab NoticeTabs cùng nền xanh nhưng là trạng thái chọn,
 *   không phải hành động chính) và chuỗi đã có utility
 *   hover:bg- để không nhân đôi dấu hiệu sẵn có. Máy chỉ
 *   chạm gỡ gạch chân dính sau chạm trong khối hover-none,
 *   viền :active vòng 55 vẫn là dấu hiệu lúc ngón tay đang
 *   giữ. Forced-colors viền hover Highlight vòng 10 đã giữ
 *   dấu hiệu, gạch chân theo currentColor áp cùng lúc;
 *   prefers-contrast gạch chân này áp cùng lúc, không cần
 *   bản riêng; bản in ẩn mọi nút nên không cần tắt riêng.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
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

const print = mediaBlock('@media print {');
const forced = mediaBlock('@media (forced-colors: active) {');
const contrast = mediaBlock('@media (prefers-contrast: more) {');
const hoverNone = mediaBlock('@media (hover: none) {');

const APP_SELECTOR =
  "button.bg-teal-700:not(:disabled):not([aria-disabled='true']):not([aria-pressed='true']):not([aria-selected='true']):hover";
const DIRECT_SELECTOR =
  "button[class*='bg-[#003087]']:not([class*='hover:bg-']):not(:disabled):not([aria-disabled='true']):not([aria-pressed='true']):not([aria-selected='true']):hover";
const RULE =
  `${APP_SELECTOR},\n${DIRECT_SELECTOR} {\n` +
  '  text-decoration-line: underline;\n' +
  '  text-decoration-thickness: 2px;\n' +
  '  text-underline-offset: 3px;\n}';
const HOVER_NONE_RULE =
  `  ${APP_SELECTOR},\n  ${DIRECT_SELECTOR} {\n` +
  '    text-decoration-line: none;\n  }';

describe('mrqc vòng 79 S5 — nút chính xanh có gạch chân khi rê chuột', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
    expect(code).toContain('--his-mau3-blue: #003087;');
    /* Không neo theo thuộc tính popup đã bị gỡ khỏi nút nhóm menu. */
    expect(code).not.toContain('aria-haspopup');
  });

  it('tiền đề thật: hover AppButton bị nhuộm trùng nền gốc, 4 chuỗi nút chính trực tiếp không hover', () => {
    const appButton = readFileSync(
      resolve(__dirname, '../../../../packages/ui-web/src/AppButton.tsx'),
      'utf8',
    );
    expect(appButton).toContain(
      "primary: 'bg-teal-700 text-white hover:bg-teal-800 focus-visible:ring-[#003087]'",
    );
    /* Nền gốc và nền hover cùng một token xanh nên không đổi gì. */
    expect(code).toContain(
      '.bg-teal-700,\n.hover\\:bg-teal-800:hover,\n.focus\\:bg-teal-700:focus {\n' +
        '  background-color: var(--his-mau3-blue);\n}',
    );
    const srcRoot = resolve(__dirname, '../../src');
    const lines: string[] = [];
    for (const entry of readdirSync(srcRoot, { recursive: true })) {
      const name = String(entry);
      if (!name.endsWith('.tsx')) continue;
      for (const line of readFileSync(join(srcRoot, name), 'utf8').split('\n')) {
        if (
          line.includes('bg-[#003087]') &&
          line.includes('text-white') &&
          line.includes('min-h-[44px]')
        ) {
          lines.push(line);
        }
      }
    }
    /* 13 chuỗi: 8 chuỗi có hover: trên cùng dòng (6 nút chính/
       liên kết hover:bg-[#00215C] + 2 tab NoticeTabs), 5 chuỗi
       không (DrgGroupForm x2, OrgSwitchList, SsoAdminGrids,
       SysConfigClient). */
    expect(lines).toHaveLength(13);
    expect(lines.filter((l) => l.includes('hover:'))).toHaveLength(8);
    expect(lines.filter((l) => !l.includes('hover:'))).toHaveLength(5);
    /* OrgSwitchList gắn hover ở dòng điều kiện kế tiếp nên lúc
       chạy class có hover:bg- và bị selector loại trừ, chỉ còn
       4 chuỗi trực tiếp thật sự không dấu hiệu hover. */
    const orgSwitch = readFileSync(join(srcRoot, 'components/OrgSwitchList.tsx'), 'utf8');
    expect(orgSwitch).toContain("'hover:bg-[#00205c]'");
    expect(DIRECT_SELECTOR).toContain(":not([class*='hover:bg-'])");
    /* Họ đang chọn cùng nền xanh phải bị loại trừ tường minh. */
    expect(readFileSync(join(srcRoot, 'components/NoticeTabs.tsx'), 'utf8')).toContain(
      'aria-selected={tab ===',
    );
    expect(readFileSync(join(srcRoot, 'components/DonXinClient.tsx'), 'utf8')).toContain(
      'aria-pressed={status === s.value}',
    );
    expect(APP_SELECTOR).toContain(":not([aria-pressed='true'])");
    expect(DIRECT_SELECTOR).toContain(":not([aria-selected='true'])");
  });

  it('gạch chân 2px cho nút chính chưa khóa/chưa chọn ở chế độ thường, một quy tắc duy nhất', () => {
    expect(code.split(RULE).length - 1).toBe(1);
    /* Đứng sau nền hover nút phụ vòng 78, trước viền hover ô
       soạn thảo vòng 71, ngoài mọi khối media. */
    expect(code.indexOf(RULE)).toBeGreaterThan(
      code.indexOf("a.border-slate-300:not(.hover\\:bg-slate-100):not([aria-disabled='true']):hover {"),
    );
    expect(code.indexOf(RULE)).toBeLessThan(
      code.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Chỉ gạch chân theo chữ trắng sẵn có, không khai màu mới;
       mã hex duy nhất trong selector là xanh mẫu 3 của chính
       tên class nút chính trực tiếp. */
    expect(RULE.slice(RULE.indexOf('{'))).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect([...RULE.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0])).toEqual(['#003087']);
  });

  it('máy chỉ chạm không dính gạch chân, forced-colors/contrast/bản in không cần bản riêng', () => {
    /* Khối hover-none gỡ gạch chân sau chạm, đứng sau nền hover
       nút phụ vòng 78 trong cùng khối và trước viền hover ô
       soạn thảo vòng 71. */
    expect(hoverNone).toContain(HOVER_NONE_RULE);
    expect(code.split(HOVER_NONE_RULE).length - 1).toBe(1);
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeGreaterThan(
      hoverNone.indexOf('button.border-slate-300.bg-white'),
    );
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeLessThan(
      hoverNone.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Forced-colors viền hover Highlight vòng 10 giữ dấu hiệu,
       gạch chân currentColor áp cùng lúc nên không nhắc lại họ
       nút chính trong khối đó ngoài quy tắc nền sẵn có. */
    expect(forced).toContain(
      '  a:hover,\n  button:hover,\n  summary:hover {\n    outline: 2px solid Highlight;',
    );
    expect(forced).not.toContain('text-decoration-line: underline');
    /* Prefers-contrast gạch chân chế độ thường áp cùng lúc. */
    expect(contrast).not.toContain('button.bg-teal-700:not(:disabled)');
    /* Bản in ẩn mọi nút nên không cần tắt gạch chân riêng. */
    expect(print).toContain('  button,\n');
    expect(print).not.toContain('button.bg-teal-700');
  });
});
