import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 67 S5 web-mrqc — hàng bảng bấm được chưa có
 * touch-action: manipulation (mẫu 3 giữ nguyên, không màu mới):
 * - Quy tắc chạm không chờ double-tap phóng to trong tệp này
 *   phủ a/button/input/select/textarea/label/summary, và vòng
 *   64 đã bổ sung tr.cursor-pointer vào danh sách tắt vệt chạm
 *   ngay phía dưới, nhưng danh sách touch-action phía trên
 *   vẫn bỏ sót hàng bảng đó.
 * - Hàng bảng SysConfigClient là đích bấm thật duy nhất không
 *   phải điều khiển gốc: cursor-pointer kèm onClick nạp mã và
 *   giá trị cấu hình vào biểu mẫu; chạm hai lần liên tiếp để
 *   chọn hai dòng kề nhau trên máy cảm ứng có thể bị trình
 *   duyệt hiểu là double-tap phóng to thay vì hai lần chọn,
 *   trong khi mọi đích bấm còn lại của portal đã được chặn.
 * - Thêm đúng tr.cursor-pointer vào cùng danh sách như vòng
 *   64; thuộc tính chỉ tác động lúc chạm tay nên bản in,
 *   forced-colors, prefers-contrast và hover-none không cần
 *   bản riêng, phóng to bằng hai ngón vẫn giữ.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const sysConfig = readFileSync(
  resolve(__dirname, '../../src/components/SysConfigClient.tsx'),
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

const print = mediaBlock('@media print {');
const forced = mediaBlock('@media (forced-colors: active) {');
const contrast = mediaBlock('@media (prefers-contrast: more) {');
const hoverNone = mediaBlock('@media (hover: none) {');

describe('mrqc vòng 67 S5 — hàng bảng bấm được không chờ double-tap phóng to', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
    expect(code).toContain('--his-mau3-blue: #003087;');
    expect(code).toContain('--his-mau3-surface: #ffffff;');
  });

  it('tiền đề thật: hàng bảng SysConfigClient bấm được, không tự đặt touch-action', () => {
    expect(sysConfig).toContain('className="cursor-pointer border-t border-slate-100 hover:bg-slate-100"');
    expect(sysConfig).toContain('onClick={() => { setCode(row.Code ?? \'\');');
    /* Hàng bảng là tr.cursor-pointer duy nhất trong src và
       component không mang utility touch- nào. */
    expect(sysConfig.match(/<tr[^>]*cursor-pointer/g)).toHaveLength(1);
    expect(sysConfig).not.toContain('touch-');
  });

  it('touch-action phủ đúng họ đích bấm vòng 64, đúng một khai báo ngoài khối media', () => {
    expect(code).toMatch(
      /(^|\n)a,\nbutton,\ninput,\nselect,\ntextarea,\nlabel,\nsummary,\ntr\.cursor-pointer \{\s*touch-action: manipulation;\s*\}/,
    );
    expect(code.match(/touch-action: manipulation;/g)).toHaveLength(1);
    /* Quy tắc đứng trước khối tương phản, không sao thừa vào
       bản in, forced-colors, prefers-contrast, hover-none. */
    expect(code.indexOf('touch-action: manipulation;')).toBeLessThan(
      code.indexOf('@media (prefers-contrast: more)'),
    );
    for (const block of [print, forced, contrast, hoverNone]) {
      expect(block).not.toContain('touch-action');
    }
  });

  it('danh sách tắt vệt chạm vòng 64 giữ nguyên cùng họ đích bấm', () => {
    expect(code).toMatch(
      /(^|\n)a,\nbutton,\ninput,\nselect,\ntextarea,\nlabel,\nsummary,\ntr\.cursor-pointer \{\s*-webkit-tap-highlight-color: transparent;\s*\}/,
    );
    expect(code.match(/-webkit-tap-highlight-color: transparent;/g)).toHaveLength(1);
  });
});
