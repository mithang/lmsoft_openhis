import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 80 S5 web-mrqc — hai nút phụ viền tùy ý D0D7DE của màn
 * chọn người dùng còn thiếu dấu hiệu rê chuột ở chế độ thường:
 * - Nút Bỏ chọn và nút Sao chép kết quả của UserSelectorClient
 *   là hai nút duy nhất trong src mang cặp border-[#D0D7DE]
 *   bg-white cao 44px, không nút nào mang utility hover: nên rê
 *   chuột thật vào không đổi gì cả, khác họ nút phụ
 *   border-slate-300 vòng 78, nút viền đỏ vòng 77 và nút chính
 *   xanh vòng 79 ở quanh đây. Vòng 19 mới nhuộm viền hai nút
 *   này về token viền điều khiển, chưa cho nền hover.
 * - Ba phần tử D0D7DE còn lại của cùng màn là ô tìm kiếm, khung
 *   cây và textarea kết quả chỉ đọc, không phải nút nên selector
 *   neo theo button không đụng; ô tìm kiếm/textarea đã có viền
 *   hover ô soạn thảo vòng 71. Nền hover theo đúng token
 *   header-grey mà hover của nút phụ đã nhuộm về, không thêm
 *   màu mới; loại trừ nút khóa disabled/aria-disabled như họ
 *   vòng 71/77/78/79. Máy chỉ chạm trả nền về trắng token gốc
 *   trong khối hover-none, viền :active vòng 55 vẫn là dấu hiệu
 *   lúc ngón tay đang giữ; forced-colors hệ thống tự ép nền nút
 *   về ButtonFace nên viền hover Highlight vòng 10 giữ dấu
 *   hiệu, prefers-contrast viền nút đã 2px vòng 73 còn nền
 *   hover token áp cùng lúc, bản in ẩn mọi nút và nền hover
 *   trong main đã trung hòa vòng 63.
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
  "button[class*='D0D7DE']:not(:disabled):not([aria-disabled='true']):hover";
const RULE =
  `${SELECTOR} {\n` + '  background-color: var(--his-mau3-header-grey);\n}';
const HOVER_NONE_RULE =
  `  ${SELECTOR} {\n` + '    background-color: var(--his-mau3-surface);\n  }';

describe('mrqc vòng 80 S5 — nút phụ viền D0D7DE có nền khi rê chuột', () => {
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

  it('tiền đề thật: đúng hai nút D0D7DE bg-white không hover, phần tử D0D7DE khác không phải nút', () => {
    const srcRoot = resolve(__dirname, '../../src');
    const buttonLines: string[] = [];
    let d0d7deLines = 0;
    for (const entry of readdirSync(srcRoot, { recursive: true })) {
      const name = String(entry);
      if (!name.endsWith('.tsx')) continue;
      for (const line of readFileSync(join(srcRoot, name), 'utf8').split('\n')) {
        if (line.includes('D0D7DE')) d0d7deLines += 1;
        if (
          line.includes('border border-[#D0D7DE] bg-white px-3 py-1') &&
          line.includes('min-h-[44px]')
        ) {
          buttonLines.push(line);
        }
      }
    }
    /* 11 dòng D0D7DE trong src: 2 nút của UserSelectorClient,
       ô tìm kiếm, khung cây, textarea kết quả cùng màn, còn lại
       là thẻ/chip không bấm được. */
    expect(d0d7deLines).toBe(11);
    expect(buttonLines).toHaveLength(2);
    for (const line of buttonLines) {
      expect(line).not.toContain('hover:');
      expect(line).not.toContain('border-slate-300');
      expect(line).toContain('text-[#003087]');
    }
    const selectorClient = readFileSync(
      join(srcRoot, 'app/nguoi-dung/chon/UserSelectorClient.tsx'),
      'utf8',
    );
    expect(selectorClient).toContain('Bỏ chọn');
    expect(selectorClient).toContain('Sao chép kết quả');
    /* Vòng 19 mới nhuộm viền hai nút về token điều khiển. */
    expect(code).toContain(
      "input[class*='D0D7DE'],\ntextarea[class*='D0D7DE'],\nbutton[class*='D0D7DE'] {\n" +
        '  border-color: var(--his-mau3-control-border);\n}',
    );
  });

  it('nền hover header-grey cho nút D0D7DE chưa khóa ở chế độ thường, một quy tắc duy nhất', () => {
    expect(code.split(RULE).length - 1).toBe(1);
    /* Đứng sau gạch chân hover nút chính vòng 79, trước viền
       hover ô soạn thảo vòng 71, ngoài mọi khối media. */
    expect(code.indexOf(RULE)).toBeGreaterThan(
      code.indexOf("button[class*='bg-[#003087]']:not([class*='hover:bg-'])"),
    );
    expect(code.indexOf(RULE)).toBeLessThan(
      code.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Chỉ nền token sẵn có, selector theo đoạn mã trong tên
       class nên không đưa mã màu ngoài bảng mẫu 3 vào CSS. */
    expect(RULE).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(SELECTOR.startsWith('button[')).toBe(true);
  });

  it('máy chỉ chạm trả nền trắng gốc, forced-colors/contrast/bản in không cần bản riêng', () => {
    /* Khối hover-none trả nền trắng token sau chạm, đứng sau
       gạch chân nút chính vòng 79 trong cùng khối và trước
       viền hover ô soạn thảo vòng 71. */
    expect(hoverNone).toContain(HOVER_NONE_RULE);
    expect(code.split(HOVER_NONE_RULE).length - 1).toBe(1);
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeGreaterThan(
      hoverNone.indexOf("button[class*='bg-[#003087]']:not([class*='hover:bg-'])"),
    );
    expect(hoverNone.indexOf(HOVER_NONE_RULE)).toBeLessThan(
      hoverNone.indexOf("input:not([type='checkbox']):not([type='radio'])"),
    );
    /* Forced-colors viền hover Highlight vòng 10 giữ dấu hiệu,
       nền nút do hệ thống ép nên không nhắc lại họ nút này. */
    expect(forced).toContain(
      '  a:hover,\n  button:hover,\n  summary:hover {\n    outline: 2px solid Highlight;',
    );
    expect(forced).not.toContain(SELECTOR);
    /* Prefers-contrast viền nút đã 2px vòng 73, nền hover token
       chế độ thường áp cùng lúc nên không nhắc lại selector. */
    expect(contrast).toContain('  button.border,\n  a.border {\n    border-width: 2px;');
    expect(contrast).not.toContain(SELECTOR);
    /* Bản in ẩn mọi nút và nền hover trong main đã trung hòa. */
    expect(print).toContain('  button,\n');
    expect(print).toContain('  main a:hover,\n  main button:hover,\n  main tr:hover {');
    expect(print).not.toContain(SELECTOR);
  });
});
