import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 82 S5 web-mrqc — liên kết gạch chân phụ của
 * HangMucTypes còn thiếu dấu hiệu rê chuột ở chế độ thường:
 * - 18 dòng class underline trong src: 12 dòng liên kết đã
 *   mang hover:text- (11 liên kết trong main đổi sang xanh
 *   đậm hơn, liên kết thông tin cá nhân của Shell đổi sang
 *   slate-200 trên thanh trên), 5 dòng nút gạch chân đã có
 *   gạch chân dày 2px vòng 76, chỉ còn liên kết Xem cây loại
 *   mẫu bệnh án đầy đủ của HangMucTypes (ContentLink render
 *   thẻ a, class rounded-sm underline underline-offset-2
 *   cao 44px) không mang utility hover: nào nên rê chuột
 *   thật vào không đổi gì cả, khác mọi liên kết gạch chân
 *   anh em. Dày gạch chân lên 2px khi hover như nút dữ liệu
 *   vòng 76, giữ nguyên màu chữ/gạch chân xanh mẫu 3 sẵn có
 *   nên không thêm màu mới; loại trừ tường minh chuỗi đã có
 *   hover:text- để không nhân đôi dấu hiệu sẵn có và liên
 *   kết khóa aria-disabled như họ vòng 71/76–81.
 * - Máy chỉ chạm trả bề dày về auto gốc trong khối
 *   hover-none, viền :active vòng 55 vẫn là dấu hiệu lúc
 *   ngón tay đang giữ; forced-colors viền hover Highlight
 *   vòng 10 giữ dấu hiệu, prefers-contrast liên kết trong
 *   main đã gạch chân dày 2px thường trực nên không cần bản
 *   riêng, bản in liên kết trong main in như chữ thường
 *   không gạch chân nên bề dày hover không mang gì lên giấy.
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

const SELECTOR =
  "a.underline:not([class*='hover:text-']):not([aria-disabled='true']):hover";
const RULE = `${SELECTOR} {\n` + '  text-decoration-thickness: 2px;\n}';
const HOVER_NONE_RULE =
  `  ${SELECTOR} {\n` + '    text-decoration-thickness: auto;\n  }';

describe('mrqc vòng 82 S5 — liên kết gạch chân phụ có gạch chân dày khi rê chuột', () => {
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

  it('tiền đề thật: đúng một liên kết gạch chân không hover, họ anh em đều đã có dấu hiệu', () => {
    const srcRoot = resolve(__dirname, '../../src');
    const underlineLines: string[] = [];
    const linkLines: string[] = [];
    for (const entry of readdirSync(srcRoot, { recursive: true })) {
      const name = String(entry);
      if (!name.endsWith('.tsx')) continue;
      for (const line of readFileSync(join(srcRoot, name), 'utf8').split('\n')) {
        if (!line.includes('underline')) continue;
        underlineLines.push(line);
        if (
          line.includes('rounded-sm font-medium text-[#003087] underline underline-offset-2') &&
          line.includes('min-h-[44px]')
        ) {
          linkLines.push(line);
        }
      }
    }
    /* 18 dòng underline: 12 dòng đã mang hover:, 6 dòng chưa
       (5 nút gạch chân vòng 76 + liên kết HangMucTypes). */
    expect(underlineLines).toHaveLength(18);
    expect(underlineLines.filter((l) => l.includes('hover:'))).toHaveLength(12);
    expect(underlineLines.filter((l) => !l.includes('hover:'))).toHaveLength(6);
    expect(linkLines).toHaveLength(1);
    expect(linkLines[0]).not.toContain('hover:');
    expect(linkLines[0]).toContain('/cay-loai-mau-benh-an');
    /* ContentLink render thẻ a giữ nguyên className nên
       selector a.underline khớp đúng liên kết này. */
    const contentLink = readFileSync(join(srcRoot, 'components/ContentLink.tsx'), 'utf8');
    expect(contentLink).toContain('<a href={href} onClick={onClick} className={className}');
    /* Nút gạch chân anh em đã có bề dày hover vòng 76, liên
       kết đã có hover:text- bị loại trừ tường minh. */
    expect(code).toContain(
      "button.underline:not(:disabled):not([aria-disabled='true']):hover {\n" +
        '  text-decoration-thickness: 2px;\n}',
    );
    expect(SELECTOR).toContain(":not([class*='hover:text-'])");
    expect(SELECTOR).toContain(":not([aria-disabled='true'])");
  });

  it('gạch chân dày 2px cho liên kết gạch chân chưa có hover chữ, một quy tắc duy nhất', () => {
    expect(code.split(RULE).length - 1).toBe(1);
    /* Đứng sau nền hover nút Chọn hồ sơ vòng 81, trước viền
       hover ô soạn thảo vòng 71, ngoài mọi khối media. */
    expect(code.indexOf(RULE)).toBeGreaterThan(
      code.indexOf("button[class*='border-[#003087]']"),
    );
    expect(code.indexOf(RULE)).toBeLessThan(
      code.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Chỉ bề dày gạch chân theo màu chữ sẵn có, không khai
       màu nào trong quy tắc. */
    expect(RULE).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(RULE).not.toContain('background');
    expect(RULE).not.toContain('color:');
  });

  it('máy chỉ chạm trả bề dày gốc, forced-colors/contrast/bản in không cần bản riêng', () => {
    /* Khối hover-none trả bề dày auto gốc sau chạm, đứng sau
       nền nút Chọn hồ sơ vòng 81 trong cùng khối và trước
       viền hover ô soạn thảo vòng 71. */
    expect(hoverNone).toContain(HOVER_NONE_RULE);
    expect(code.split(HOVER_NONE_RULE).length - 1).toBe(1);
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeGreaterThan(
      hoverNone.indexOf("button[class*='border-[#003087]']"),
    );
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeLessThan(
      hoverNone.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Forced-colors viền hover Highlight vòng 10 giữ dấu hiệu
       nên không nhắc lại họ liên kết này trong khối đó. */
    expect(forced).toContain(
      '  a:hover,\n  button:hover,\n  summary:hover {\n    outline: 2px solid Highlight;',
    );
    expect(forced).not.toContain(SELECTOR);
    /* Prefers-contrast liên kết trong main đã gạch chân dày
       2px thường trực, bề dày hover chế độ thường áp cùng
       lúc nên không nhắc lại selector. */
    expect(contrast).toContain(
      '  main a,\n  summary {\n    text-decoration: underline;\n' +
        '    text-decoration-thickness: 2px;',
    );
    expect(contrast).not.toContain(SELECTOR);
    /* Bản in liên kết trong main in như chữ thường không gạch
       chân, nền/chữ hover trong main đã trung hòa vòng 63. */
    expect(print).toContain('  main a[class] {');
    expect(print).toContain('  main a:hover,\n  main button:hover,\n  main tr:hover {');
    expect(print).not.toContain(SELECTOR);
  });
});
