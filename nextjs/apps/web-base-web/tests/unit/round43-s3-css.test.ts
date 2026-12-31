import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 43 S3 web-base-web: rà CSS trang chủ trong globals.css
 * theo mẫu 3 — trắng chủ đạo, một xanh biển duy nhất #003087,
 * không chuyển màu, không thẻ nhiều màu, không bóng nặng hay bo
 * góc lớn, bảng trắng đầu xám nhạt, nội dung trải hết màn hình,
 * tương phản AA, ngoặc và chú thích CSS toàn vẹn.
 *
 * Hai lỗi thật nhỏ được sửa ở lớp mẫu 3 cuối tệp (lớp thắng khi
 * hiển thị), không đổi tên class nào đang dùng:
 * 1. Bảng trang chủ (AppTable của gói ui-web: đầu bảng
 *    text-slate-700, ô text-slate-800, viền dòng
 *    border-slate-100, di chuột hover:bg-slate-50) trước đây
 *    giữ xám xanh slate riêng vì lớp cuối chỉ nhuộm
 *    slate-500/600/900, border-slate-200 và hover slate-100.
 *    Nay cả bốn utility đó trả về chữ #212b32, viền #d8dde0 và
 *    nền di chuột #f0f4f5 của mẫu 3. Selector thanh bên
 *    `aside .text-slate-800` có độ ưu tiên cao hơn nên chữ sáng
 *    trên nền xanh đậm và ngoại lệ nút phiên không bị ảnh hưởng.
 * 2. Dải giới thiệu trang chủ (.his-home-hero) nay nền trắng,
 *    nhưng chấm trạng thái trong dải vẫn xanh lá/vàng rất nhạt
 *    vốn dành cho nền xanh đậm (khoảng 1,52:1 và 1,44:1 trên
 *    trắng). Nay chấm trả về màu trạng thái đậm kèm chữ qua
 *    token sẵn có: --his-success trên trắng đạt AA và
 *    --his-warning trên trắng 7,09:1. Vòng 53 S1 token
 *    --his-success là xanh mẫu 3 #003087 (11,85:1 trên trắng),
 *    không còn xanh lá lớp cũ.
 */
const globals = readFileSync(
  join(process.cwd(), 'src/app/globals.css'),
  'utf8',
);
const appTable = readFileSync(
  join(process.cwd(), '../../packages/ui-web/src/AppTable.tsx'),
  'utf8',
);
const marker = globals.indexOf('Vòng 36 S3 web-base-web');
const block = globals
  .slice(marker)
  .replace(/\/\*[\s\S]*?\*\//g, '');
const noComments = globals.replace(/\/\*[\s\S]*?\*\//g, '');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) =>
    parseInt(hex.slice(i, i + 2), 16) / 255,
  );
  const linear = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(fg: string, bg: string): number {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort(
    (a, b) => b - a,
  );
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 43 S3 — CSS trang chủ mẫu 3', () => {
  it('ngoặc cân, chú thích đóng đủ, không đóng sớm, không xung đột', () => {
    expect(marker).toBeGreaterThan(0);
    let depth = 0;
    for (const ch of noComments) {
      if (ch === '{') depth += 1;
      if (ch === '}') depth -= 1;
      expect(depth).toBeGreaterThanOrEqual(0);
    }
    expect(depth).toBe(0);
    expect(globals.split('/*').length - 1).toBe(
      globals.split('*/').length - 1,
    );
    // Sau khi bỏ chú thích đúng cặp, không còn dấu mở/đóng sót:
    // một chú thích đóng sớm sẽ để lại phần chữ thừa chứa dấu.
    expect(noComments).not.toContain('/*');
    expect(noComments).not.toContain('*/');
    expect(globals).not.toContain('<<<<<<<');
    expect(globals).not.toContain('>>>>>>>');
  });

  it('không chuyển màu, một xanh duy nhất, trắng/xám chủ đạo', () => {
    expect(noComments).not.toContain('linear-gradient');
    expect(noComments).not.toContain('radial-gradient');
    const hexes = new Set(
      [...block.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) =>
        m[0].toLowerCase(),
      ),
    );
    expect([...hexes].sort()).toEqual(
      [
        '#000000',
        '#003087',
        '#212b32',
        '#4c6272',
        '#768692',
        '#d8dde0',
        '#e8edee',
        '#f0f4f5',
        '#ffdd00',
        '#ffffff',
      ].sort(),
    );
  });

  it('bảng trang chủ: slate còn sót trả về mẫu 3', () => {
    // Utility thật của bảng dùng trên trang chủ.
    for (const cls of [
      'text-slate-700',
      'text-slate-800',
      'border-slate-100',
      'hover:bg-slate-50',
    ]) {
      expect(appTable, cls).toContain(cls);
    }
    expect(block).toContain(
      '.hover\\:bg-slate-50:hover,\n.hover\\:bg-slate-100:hover {\n' +
        '  background-color: #f0f4f5;\n}',
    );
    expect(block).toContain(
      '.border-slate-100,\n.border-slate-200,\n.border-teal-200 {\n' +
        '  border-color: #d8dde0;\n}',
    );
    expect(block).toContain(
      '.text-slate-700,\n.text-slate-800,\n.text-slate-900 {\n' +
        '  color: #212b32;\n}',
    );
    // Bảng trắng, đầu bảng xám nhạt chữ tối như đã chốt.
    expect(block).toContain('main table,');
    expect(block).toContain('background-color: #ffffff;');
    expect(block).toContain('thead:not(.bg-amber-100) th,');
    expect(block).toContain('background-color: #e8edee;');
    // Thanh bên nền đậm vẫn thắng nhờ độ ưu tiên cao hơn, nút
    // phiên nền trắng giữ chữ xanh đậm.
    expect(noComments).toContain('aside .text-slate-800 {');
    expect(block).toContain(
      'aside .his-session-action.text-slate-800 {',
    );
  });

  it('chấm trạng thái dải giới thiệu trắng đạt tương phản', () => {
    expect(block).toContain(
      '.his-home-hero {\n  background-color: #ffffff;',
    );
    const heroDot = block.indexOf(
      '.his-home-hero .his-status-dot {\n' +
        '  background-color: var(--his-success);\n}',
    );
    const heroWarn = block.indexOf(
      '.his-home-hero .his-status-dot--warn {\n' +
        '  background-color: var(--his-warning);\n}',
    );
    expect(heroDot).toBeGreaterThan(0);
    // Cảnh báo khai sau để thắng khi chấm mang cả hai class.
    expect(heroWarn).toBeGreaterThan(heroDot);
    // Màu sáng dành cho nền đậm không còn hiệu lực trong dải
    // trắng ở lớp cuối; vòng 53 S1 bỏ hẳn xanh lá/mint khỏi tệp,
    // chấm trên nền đậm là trắng.
    expect(block.toLowerCase()).not.toContain('#6ee7b7');
    expect(block.toLowerCase()).not.toContain('#fcd34d');
    expect(noComments.toLowerCase()).not.toContain('#6ee7b7');
    expect(noComments.toLowerCase()).not.toContain('#047857');
    // Token trạng thái khai một lần ở đầu tệp với đúng giá trị:
    // trạng thái tốt trỏ về xanh mẫu 3, nền xám mẫu 3.
    expect(noComments).toContain('--his-success: var(--his-mau3-blue);');
    expect(noComments).toContain('--his-success-bg: var(--his-mau3-bg);');
    expect(noComments).toContain('--his-warning: #92400e;');
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'f0f4f5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('92400e', 'ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('trải hết màn hình, bo góc nhỏ, không bóng nặng', () => {
    expect(block).toContain('width: 100%;');
    expect(block).toContain('max-width: none;');
    expect(block).toContain('margin-inline: 0;');
    expect(block).not.toMatch(/max-width:\s*\d/);
    expect(block).not.toContain('margin-inline: auto');
    expect(block).not.toMatch(
      /border-radius:\s*(?:[5-9]|\d{2,})px/,
    );
    expect(block).toContain('border-radius: 4px;');
    expect(block).toContain('box-shadow: none;');
    expect(block).not.toMatch(
      /box-shadow:\s*0\s+(?:[3-9]|\d{2,})px/,
    );
  });

  it('tương phản AA cho chữ trang chủ và viền điều khiển', () => {
    expect(contrast('212b32', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('212b32', 'f0f4f5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('212b32', 'e8edee')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('4c6272', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('768692', 'ffffff')).toBeGreaterThanOrEqual(3);
  });
});
