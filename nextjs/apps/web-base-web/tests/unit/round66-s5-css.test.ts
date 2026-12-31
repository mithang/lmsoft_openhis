import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 66 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Cải thiện
 * duy nhất của vòng này: tiện ích mã màu cứng tại chỗ cũng đậm
 * lên khi người dùng yêu cầu tăng tương phản, khép phần còn sót
 * vòng 62 đã ghi rõ là chưa đổi khi chỉ đậm chữ phụ và viền qua
 * token.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 66 S5 web-base-web');
const nextLayer = css.slice(layerStart + 1).search(/Vòng \d+ S5 web-base-web/);
const layer = css.slice(layerStart, nextLayer === -1 ? undefined : layerStart + 1 + nextLayer);
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
// Mốc vòng nằm trong chú thích mở đầu nên bỏ nốt phần chú thích
// đó trước khi quét mã, tránh tính màu chỉ nhắc trong chú thích.
const layerCode = layer.slice(layer.indexOf('*/') + 2).replace(/\/\*[\s\S]*?\*\//g, '');

function tsxFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return tsxFiles(path);
    return entry.name.endsWith('.tsx') ? [path] : [];
  });
}
const source = tsxFiles(join(root, 'src'))
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n');
// Chỉ tiện ích thường, không biến thể: tên lớp đứng sau khoảng
// trắng, dấu nháy hoặc dấu huyền, không đứng sau dấu hai chấm.
function plainUtilities(prefix: string): Set<string> {
  const found = new Set<string>();
  const pattern = new RegExp(`(?<![\\w:-])${prefix}-\\[#[0-9a-fA-F]+\\]`, 'g');
  for (const match of source.matchAll(pattern)) found.add(match[0]);
  return found;
}

const mutedText = ['text-[#4c6272]', 'text-[#425466]', 'text-[#5A6B76]', 'text-[#42525E]'];
const lightBorder = [
  'border-[#d8dde0]',
  'border-[#D0D7DE]',
  'border-[#d0d7de]',
  'border-[#e5e9ec]',
];

describe('vòng 66 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 66 đứng sau lớp tiện ích ở đầu tệp và sau vòng 65
    // nên thắng tiện ích mã màu cứng cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 66 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 66 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 65 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 66 chỉ nằm ở tên lớp tiện ích được
    // khớp; bỏ các bộ chọn đó đi thì không còn mã màu cứng nào,
    // mọi giá trị đều qua token mẫu 3 sẵn có.
    const declarations = layerCode.replace(/\[class~='[^']*'\]/g, '');
    expect(declarations).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(layerCode).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(layerCode).not.toContain('!important');
  });

  it('tiêu điểm rõ và giảm chuyển động vẫn được khóa ở lớp nền', () => {
    expect(css).toContain(':focus-visible {\n  outline: 3px solid #003087;');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('transition-duration: 0.01ms !important;');
    expect(css).toContain('scroll-behavior: auto !important;');
  });

  it('globals.css không CJK, không ký tự thay thế, chuẩn NFC', () => {
    expect(css).not.toMatch(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/);
    expect(css).not.toContain('\uFFFD');
    expect(css).toBe(css.normalize('NFC'));
    // Mọi chuỗi content hiển thị đều rỗng, không chữ thiếu dấu
    // nào sinh ra từ CSS.
    const contents = [...css.matchAll(/content:\s*'([^']*)'/g)].map((m) => m[1]);
    expect(contents.length).toBeGreaterThan(0);
    expect(contents.every((text) => text === '')).toBe(true);
  });
});

describe('vòng 66 S5 — mã màu cứng đậm lên khi tăng tương phản', () => {
  it('mọi mã chữ và viền cứng tại chỗ đều đã được phân loại', () => {
    // Mã mới xuất hiện mà chưa phân loại đậm hay nhạt sẽ làm
    // kiểm tra này đỏ, buộc vòng sau xét tăng tương phản cho nó
    // thay vì lặng lẽ bỏ sót như phần còn lại của vòng 62.
    const strongText = [
      'text-[#00215C]',
      'text-[#003087]',
      'text-[#1F2A33]',
      'text-[#1f2a33]',
      'text-[#212B32]',
      'text-[#212b32]',
      'text-[#B91C1C]',
      'text-[#C2DCEC]',
      'text-[#EAF4FA]',
    ];
    for (const utility of plainUtilities('text')) {
      expect([...mutedText, ...strongText]).toContain(utility);
    }
    const strongBorder = ['border-[#003087]', 'border-[#768692]'];
    for (const utility of plainUtilities('border')) {
      expect([...lightBorder, ...strongBorder]).toContain(utility);
    }
    expect([...plainUtilities('divide')]).toEqual(['divide-[#d8dde0]']);
    // Bốn mã chữ phụ và bốn mã viền nhạt vẫn còn nơi dùng thật.
    for (const utility of [...mutedText, ...lightBorder]) {
      expect(source).toContain(utility);
    }
  });

  it('chữ phụ, chữ gợi ý, viền nhạt và viền phân cách cùng đậm', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    expect(layerCode).not.toContain('forced-colors');
    expect(layerCode).not.toContain('@media print');
    for (const utility of mutedText) {
      expect(layerCode).toContain(`[class~='${utility}']`);
    }
    expect(layerCode).toContain('color: var(--his-mau3-text);');
    for (const code of ['#4c6272', '#425466', '#5A6B76']) {
      expect(layerCode).toContain(`[class~='placeholder:text-[${code}]']::placeholder`);
      expect(source).toContain(`placeholder:text-[${code}]`);
    }
    expect(layerCode).toContain('opacity: 1;');
    for (const utility of lightBorder) {
      expect(layerCode).toContain(`[class~='${utility}']`);
    }
    expect(layerCode).toContain(
      "[class~='divide-[#d8dde0]'] > :not([hidden]) ~ :not([hidden]) {\n" +
        '    border-color: var(--his-mau3-control-border);',
    );
    // Khớp nguyên tên lớp, không khớp chuỗi con, nên biến thể
    // khi tắt theo aria-disabled giữ chữ xám riêng của vòng 63
    // và 64, không bị đậm thành chữ điều khiển đang bật.
    expect(layerCode).not.toContain('[class*=');
    expect(source).toContain('aria-disabled:text-[#425466]');
  });

  it('viền nhấn một phía được khai lại sau quy tắc viền chung', () => {
    const general = layerCode.indexOf("[class~='border-[#e5e9ec]']");
    const directional = [
      "[class~='border-l-[#003087]'] {\n" + '    border-left-color: var(--his-mau3-blue);',
      "[class~='border-t-[#003087]'] {\n" + '    border-top-color: var(--his-mau3-blue);',
      "[class~='border-l-[#768692]'] {\n" +
        '    border-left-color: var(--his-mau3-control-border);',
      "[class~='border-l-[#B91C1C]']",
      "[class~='border-l-red-700'] {\n" + '    border-left-color: var(--his-danger);',
      "[class~='border-t-red-700'] {\n" + '    border-top-color: var(--his-danger);',
    ];
    for (const rule of directional) {
      expect(layerCode).toContain(rule);
      expect(layerCode.indexOf(rule)).toBeGreaterThan(general);
    }
    // Nơi dùng thật của viền nhấn một phía vẫn còn trong mã.
    for (const utility of ['border-l-[#003087]', 'border-t-[#003087]', 'border-l-red-700']) {
      expect(source).toContain(utility);
    }
    // Đậm qua token vòng 62 vẫn nguyên, lớp này chỉ bù mã cứng.
    expect(css).toContain('--his-mau3-muted: var(--his-mau3-text);');
    expect(css).toContain('--his-mau3-border: var(--his-mau3-control-border);');
  });
});
