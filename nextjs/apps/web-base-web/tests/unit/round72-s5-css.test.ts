import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 72 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Ba phần
 * còn sót được sửa: thanh cuộn tùy biến mảnh và xám khi tương
 * phản cưỡng bức hoặc tăng tương phản, trục và đường nội trú
 * biểu đồ lượt khám khi tăng tương phản, và chính biểu đồ đó
 * khi in đen trắng trên khổ giấy hẹp.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 72 S5 web-base-web');
const nextLayer = css.slice(layerStart + 1).search(/Vòng \d+ S5 web-base-web/);
const layer = css.slice(layerStart, nextLayer === -1 ? undefined : layerStart + 1 + nextLayer);
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
// Mốc vòng nằm trong chú thích mở đầu nên bỏ nốt phần chú thích
// đó trước khi quét mã, tránh tính màu chỉ nhắc trong chú thích.
const layerCode = layer.slice(layer.indexOf('*/') + 2).replace(/\/\*[\s\S]*?\*\//g, '');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|css)$/.test(entry.name) ? [path] : [];
  });
}
const files = sourceFiles(join(root, 'src'));
const source = files
  .filter((path) => path.endsWith('.tsx'))
  .map((path) => readFileSync(path, 'utf8'))
  .join('\n');

describe('vòng 72 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 72 đứng sau lớp tiện ích ở đầu tệp và sau vòng 71
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 72 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 72 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 71 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 72 chỉ nằm ở bộ chọn khớp lớp tiện
    // ích hoặc thuộc tính trình bày; bỏ các bộ chọn đó đi thì
    // không còn mã màu nào, mọi giá trị đều qua token mẫu 3,
    // màu hệ thống hoặc đen in ấn.
    const declarations = layerCode
      .replace(/\[class~='[^']*'\]/g, '')
      .replace(/\[(fill|stroke)='[^']*'\]/g, '');
    expect(declarations).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(layerCode).not.toMatch(/(linear|radial|conic)-gradient/);
  });

  it('tiêu điểm rõ, giảm chuyển động và chữ ô nhập vẫn được khóa', () => {
    expect(css).toContain(':focus-visible {\n  outline: 3px solid #003087;');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('transition-duration: 0.01ms !important;');
    expect(css).toContain('animation-delay: 0.01ms !important;');
    expect(css).toContain('@media (any-pointer: coarse) {');
    expect(css).toContain('font-size: 16px;');
  });

  it('toàn bộ mã nguồn chữ trong src không CJK, không ký tự thay thế', () => {
    // Rà cả tệp ts, tsx và css dưới src, không chỉ globals.css;
    // tệp nhị phân như biểu tượng không thuộc phạm vi rà chữ.
    expect(files.length).toBeGreaterThan(0);
    for (const path of files) {
      const text = readFileSync(path, 'utf8');
      expect(text, path).not.toMatch(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/);
      expect(text, path).not.toContain('\uFFFD');
    }
    expect(css).toBe(css.normalize('NFC'));
    const contents = [...css.matchAll(/content:\s*'([^']*)'/g)].map((m) => m[1]);
    expect(contents.length).toBeGreaterThan(0);
    expect(contents.every((text) => text === '')).toBe(true);
  });
});

describe('vòng 72 S5 — thanh cuộn và biểu đồ còn sót', () => {
  it('tương phản cưỡng bức: thanh cuộn theo màu hệ thống, con trượt không bị viền trong suốt làm hẹp', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Lớp nền cũ: thanh cuộn mảnh, con trượt xám điều khiển,
    // họ WebKit viền trong suốt 2px cắt nền theo hộp đệm nên
    // phần thấy được chỉ còn 6px trong khung 10px.
    expect(css).toContain('scrollbar-width: thin;');
    expect(css).toContain('border: 2px solid transparent;');
    expect(layerCode).toContain('scrollbar-color: CanvasText Canvas;');
    expect(layerCode).toContain(
      '::-webkit-scrollbar-thumb,\n' +
        '  aside::-webkit-scrollbar-thumb {\n' +
        '    background-color: CanvasText;\n' +
        '    border: none;\n' +
        '  }',
    );
    expect(layerCode).toContain('background-color: Highlight;');
  });

  it('tăng tương phản: thanh cuộn bề rộng thường, con trượt đậm; trục và đường nội trú đậm lên', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    expect(layerCode).toContain('scrollbar-width: auto;');
    expect(layerCode).toContain(
      'scrollbar-color: var(--his-mau3-text) var(--his-mau3-surface);',
    );
    expect(layerCode).toContain(
      '::-webkit-scrollbar {\n' + '    width: 16px;\n' + '    height: 16px;\n' + '  }',
    );
    // Trục ngang và đường nội trú cùng mang nét xám điều khiển
    // tại chỗ, chấm nội trú mang nền xám đó; vòng 71 mới đậm
    // nhãn và lưới nên ba phần này vẫn nhạt như cũ.
    expect(source.split('stroke="#768692"').length - 1).toBe(2);
    expect(source.split('fill="#768692"').length - 1).toBe(1);
    expect(layerCode).toContain(
      "main svg line[stroke='#768692'] {\n" + '    stroke: var(--his-mau3-text);\n' + '  }',
    );
    expect(layerCode).toContain(
      "main svg polyline[stroke='#768692'] {\n" +
        '    stroke: var(--his-mau3-muted);\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "main svg circle[fill='#768692'] {\n" + '    fill: var(--his-mau3-muted);\n' + '  }',
    );
  });

  it('in ấn: biểu đồ đen trắng còn lưới, chấm đặc và rỗng phân biệt, co vừa khổ giấy', () => {
    expect(layerCode).toContain('@media print {');
    // Vòng 71 mới trả vạch chú giải về đen; lưới biểu đồ xám
    // rất nhạt gần như mất trên giấy, hình vẽ giữ bề rộng tối
    // thiểu 560px tại chỗ nên khổ hẹp sẽ cắt phần phải.
    expect(source.split('className="h-auto min-w-[560px] max-w-full w-full"').length - 1).toBe(1);
    expect(layerCode).toContain(
      "main svg line[stroke='#D0D7DE'] {\n" +
        '    stroke: var(--his-mau3-control-border);\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "main svg circle[fill='#003087'] {\n" +
        '    fill: black;\n' +
        '    stroke: var(--his-mau3-surface);\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "main svg circle[fill='#768692'] {\n" +
        '    fill: var(--his-mau3-surface);\n' +
        '    stroke: black;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "main svg[class~='min-w-[560px]'] {\n" + '    min-width: 0;\n' + '  }',
    );
  });
});
