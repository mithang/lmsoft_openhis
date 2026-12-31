import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 71 S5 web-base-web — khóa CSS mẫu 3 ở globals.css: thanh
 * trên xanh đậm, menu ngang trắng, không thanh bên, nội dung
 * trải hết màn hình, một màu xanh, không chuyển màu. Ba phần
 * còn sót quanh biểu đồ lượt khám được sửa: vạch chú giải nét
 * liền/nét đứt khi tương phản cưỡng bức, nhãn và lưới biểu đồ
 * khai bằng thuộc tính trình bày khi tăng tương phản, và vạch
 * chú giải đó khi in không in nền.
 */
const root = process.cwd();
const css = readFileSync(join(root, 'src/app/globals.css'), 'utf8');
// Chỉ lấy lớp của vòng này, dừng trước mốc vòng S5 kế tiếp để
// lớp vòng sau không lọt vào kiểm tra của vòng này.
const layerStart = css.indexOf('Vòng 71 S5 web-base-web');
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

describe('vòng 71 S5 — cấu trúc tệp CSS mẫu 3', () => {
  it('ngoặc nhọn cân bằng và chú thích đóng đúng, không sót', () => {
    expect(stripped.split('{').length - 1).toBe(stripped.split('}').length - 1);
    expect(css.split('/*').length - 1).toBe(css.split('*/').length - 1);
    expect(stripped).not.toContain('*/');
    expect(layer.length).toBeGreaterThan(0);
    // Lớp vòng 71 đứng sau lớp tiện ích ở đầu tệp và sau vòng 70
    // nên thắng tiện ích tại chỗ cùng độ ưu tiên khi hòa.
    expect(css.indexOf('Vòng 71 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('@tailwind utilities'),
    );
    expect(css.indexOf('Vòng 71 S5 web-base-web')).toBeGreaterThan(
      css.indexOf('Vòng 70 S5 web-base-web'),
    );
  });

  it('một xanh, không chuyển màu, lớp mới không thêm mã màu', () => {
    expect(stripped).not.toMatch(/(linear|radial|conic)-gradient/);
    expect(css).toContain('--his-mau3-blue: #003087;');
    expect(css).toContain('.his-topbar {\n  background-color: #003087;');
    expect(css).toContain('.his-menubar {\n  background-color: #ffffff;');
    expect(css).toContain('.his-main {\n  width: 100%;\n  max-width: none;');
    // Mã màu trong lớp vòng 71 chỉ nằm ở bộ chọn khớp lớp tiện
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

  it('globals.css không CJK, không ký tự thay thế, chuẩn NFC', () => {
    expect(css).not.toMatch(/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/);
    expect(css).not.toContain('\uFFFD');
    expect(css).toBe(css.normalize('NFC'));
    const contents = [...css.matchAll(/content:\s*'([^']*)'/g)].map((m) => m[1]);
    expect(contents.length).toBeGreaterThan(0);
    expect(contents.every((text) => text === '')).toBe(true);
  });
});

describe('vòng 71 S5 — vạch chú giải và biểu đồ còn sót', () => {
  it('tương phản cưỡng bức: vạch chú giải nét liền còn thấy, nét đứt vẫn xám hệ thống', () => {
    expect(layerCode).toContain('@media (forced-colors: active) {');
    // Vạch nét liền là nền xanh của span không bo góc nên vòng
    // 69 (chấm tròn/vuông) không chạm tới; hệ thống cưỡng bức
    // nền về màu nền nên vạch biến mất, chỉ còn chữ chú giải.
    expect(source.split('h-1.5 w-6 shrink-0 bg-[#003087]').length - 1).toBe(2);
    expect(source.split('border-t-[3px] border-dashed border-[#768692]').length - 1).toBe(2);
    expect(layerCode).toContain(
      "span[aria-hidden='true'][class~='h-1.5'][class~='w-6'][class~='bg-[#003087]'] {\n" +
        '    background-color: CanvasText;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "span[aria-hidden='true'][class~='border-dashed'][class~='border-[#768692]'] {\n" +
        '    border-top-color: GrayText;\n' +
        '  }',
    );
  });

  it('tăng tương phản: nhãn và lưới biểu đồ đậm lên như chữ phụ vòng 66', () => {
    expect(layerCode).toContain('@media (prefers-contrast: more) {');
    // Nhãn tháng/trục và lưới khai bằng thuộc tính trình bày
    // trong hình vẽ nên quy tắc chữ phụ/viền nhạt vòng 66 không
    // khớp; đường nội trú xám đã ở mức viền điều khiển nên giữ.
    expect(source.split('fill="#5A6B76"').length - 1).toBe(3);
    expect(source.split('stroke="#D0D7DE"').length - 1).toBe(1);
    expect(layerCode).toContain(
      "main svg text[fill='#5A6B76'] {\n" + '    fill: var(--his-mau3-text);\n' + '  }',
    );
    expect(layerCode).toContain(
      "main svg line[stroke='#D0D7DE'] {\n" +
        '    stroke: var(--his-mau3-control-border);\n' +
        '  }',
    );
  });

  it('in ấn: vạch chú giải còn dấu trên giấy trắng khi không in nền', () => {
    expect(layerCode).toContain('@media print {');
    // Nền xanh của vạch nét liền không in khi trình duyệt tắt
    // in nền, viền đứt xám điều khiển in nhạt; trả cả hai về
    // đen như chấm trạng thái vòng 69, nét liền/đứt vẫn phân
    // biệt hai chuỗi dữ liệu kèm chữ chú giải.
    expect(layerCode).toContain(
      "span[aria-hidden='true'][class~='h-1.5'][class~='w-6'][class~='bg-[#003087]'] {\n" +
        '    background-color: black;\n' +
        '  }',
    );
    expect(layerCode).toContain(
      "span[aria-hidden='true'][class~='border-dashed'][class~='border-[#768692]'] {\n" +
        '    border-top-color: black;\n' +
        '  }',
    );
  });
});
