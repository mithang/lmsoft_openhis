import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 29 S5 web-mrqc — bảng số liệu chưa có số tabular (mẫu 3
 * giữ nguyên, không màu mới):
 * - Bảng chấm điểm/hạng mục là bảng số thật (Điểm trừ mỗi lỗi,
 *   Số lỗi 0–20, Điểm trừ, Thứ tự) kèm mã hạng mục/hồ sơ, nhưng
 *   cả globals.css lẫn component không đặt font-variant-numeric
 *   ở đâu, nên chữ số theo bề rộng tỉ lệ của phông hệ thống: cột
 *   số không thẳng hàng giữa các dòng, dấu thập phân lệch nhau,
 *   số 0 dễ lẫn chữ O trong mã.
 * - Sửa tối thiểu: th/td và input[type='number'] dùng số tabular
 *   cùng bề rộng kèm gạch chéo số 0. Ô nhập số phải khai riêng
 *   vì điều khiển biểu mẫu không kế thừa font-variant-numeric từ
 *   ô bảng chứa nó; bản in ô số lỗi vòng 28 dùng font: inherit
 *   nên kế thừa số tabular của ô bảng, không cần quy tắc in riêng.
 * - Không áp lên body/toàn trang: chữ thường ngoài bảng giữ
 *   nguyên bề rộng tỉ lệ như cũ.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const chamDiem = readFileSync(
  resolve(__dirname, '../../src/components/ChamDiemClient.tsx'),
  'utf8',
);
const hangMuc = readFileSync(
  resolve(__dirname, '../../src/components/HangMucClient.tsx'),
  'utf8',
);
const appTable = readFileSync(
  resolve(__dirname, '../../../../packages/ui-web/src/AppTable.tsx'),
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

describe('mrqc vòng 29 S5 — số tabular gạch chéo số 0 cho ô bảng và ô nhập số', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src và ui-web: cột số/mã trong bảng, component chưa tự đặt tabular', () => {
    expect(chamDiem).toContain("header: 'Điểm trừ mỗi lỗi'");
    expect(chamDiem).toContain("header: 'Số lỗi'");
    expect(chamDiem).toContain('type="number"');
    expect(hangMuc).toContain("header: 'Điểm trừ'");
    expect(hangMuc).toContain("header: 'Thứ tự'");
    expect(hangMuc).toContain('<input required type="number" min="0" step="0.01"');
    /* AppTable render cột vào td thật nên quy tắc td/th khớp. */
    expect(appTable).toContain('<td key={c.key}');
    expect(appTable).toContain('<th key={c.key}');
    /* Component không tự đặt tabular nên CSS toàn cục là chỗ duy
       nhất phải sửa; nếu component đổi, tiền đề này đỏ để xét lại. */
    expect(chamDiem).not.toContain('tabular-nums');
    expect(hangMuc).not.toContain('tabular-nums');
    expect(appTable).not.toContain('tabular-nums');
  });

  it('quy tắc chung: th/td và ô nhập số dùng tabular-nums slashed-zero, không áp toàn trang', () => {
    expect(code).toMatch(
      /\nth,\ntd,\ninput\[type='number'\] \{\n {2}font-variant-numeric: tabular-nums slashed-zero;\n\}/,
    );
    /* Đúng một khai báo font-variant-numeric trong toàn tệp và
       nằm ngoài mọi khối media (áp cả màn hình lẫn bản in). */
    expect(code.match(/font-variant-numeric/g)).toHaveLength(1);
    expect(code.indexOf('font-variant-numeric')).toBeLessThan(code.indexOf('@media print {'));
    expect(code).not.toMatch(/(^|\n)\s*(?:\*|body|html)[^{]*\{[^}]*font-variant-numeric/);
  });

  it('bản in giữ số tabular: ô số lỗi vòng 28 in bằng font inherit từ ô bảng', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /main td input\[type='number'\]\s*\{[^}]*display: inline-block !important;[^}]*font: inherit;/,
    );
    /* Không khai lại font-variant-numeric trong khối in. */
    expect(print).not.toContain('font-variant-numeric');
  });

  it('guard các vòng S5 trước giữ nguyên: focus 3px, nút chọn đậm chữ vòng 27, hover slate-50 vòng 25', () => {
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
    expect(code).toMatch(
      /button\.underline\[aria-pressed='true'\],\s*\nmain td button\[aria-pressed='true'\]\s*\{[^}]*font-weight: 700;/,
    );
    expect(code).toMatch(
      /\.hover\\:bg-slate-50:hover\s*\{[^}]*background-color: var\(--his-mau3-bg\);/,
    );
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /input:-webkit-autofill\s*\{[^}]*-webkit-text-fill-color: FieldText;/,
    );
  });
});
