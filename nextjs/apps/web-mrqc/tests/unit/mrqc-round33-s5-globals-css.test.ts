import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 33 S5 web-mrqc — đích chạm và cỡ chữ màn hình còn sót trên
 * giấy ở các phần tử dữ liệu được hiện lại khi in (mẫu 3 giữ
 * nguyên, không màu mới), đếm trên src hiện tại:
 * - Các vòng in trước đã bỏ chiều cao chạm 44px (min-height: 0)
 *   cho liên kết trong main (vòng 27), nút lọc viên đang chọn
 *   (vòng 24) và nút gạch chân mang dữ liệu (vòng 25), nhưng bề
 *   rộng chạm tối thiểu min-w-[44px] của chính các phần tử đó
 *   chưa được bỏ ở đâu: nút mã cấu hình SysConfigClient, nút lọc
 *   trạng thái DonXinClient/TinNhanClient và liên kết
 *   HangMucTypes đều mang min-w-[44px], nên trên giấy chúng vẫn
 *   bị kéo rộng tối thiểu 44px dù chữ ngắn hơn, cột mã trong
 *   bảng in bị đội rộng không cần thiết. Nút đang chọn trong ô
 *   bảng và nhãn ô kiểm đã bỏ min-width từ vòng 24/25 nên không
 *   đụng.
 * - Ô số lỗi trong ô bảng (ChamDiemClient) mang text-base và
 *   khối khổ hẹp max-width 767px nâng mọi ô nhập lên 16px chống
 *   iOS phóng to; khổ in A4 trừ lề 16mm chỉ còn khoảng 673px nên
 *   khối khổ hẹp cũng khớp khi in, selector ô nhập của nó (độ ưu
 *   tiên 0,2,1) thắng font: inherit của quy tắc in vòng 28
 *   (0,1,3), số lỗi in ra 16px thay vì cỡ 9.5pt của bảng in,
 *   dòng bảng cao và cột Số lỗi rộng hơn các cột còn lại.
 * - Bỏ min-width ở ba quy tắc hiện lại trên và ghim cỡ chữ ô số
 *   theo bảng in bằng !important; trên màn hình đích chạm 44px
 *   và cỡ chữ 16px chống phóng to giữ nguyên.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const sysConfig = readFileSync(
  resolve(__dirname, '../../src/components/SysConfigClient.tsx'),
  'utf8',
);
const donXin = readFileSync(resolve(__dirname, '../../src/components/DonXinClient.tsx'), 'utf8');
const tinNhan = readFileSync(resolve(__dirname, '../../src/components/TinNhanClient.tsx'), 'utf8');
const hangMucTypes = readFileSync(
  resolve(__dirname, '../../src/components/HangMucTypes.tsx'),
  'utf8',
);
const chamDiem = readFileSync(resolve(__dirname, '../../src/components/ChamDiemClient.tsx'), 'utf8');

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

describe('mrqc vòng 33 S5 — in bỏ bề rộng chạm 44px và cỡ chữ 16px còn sót', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: ba họ phần tử hiện lại khi in đều mang min-w-[44px], ô số mang text-base', () => {
    expect(sysConfig).toContain(
      'inline-flex min-h-[44px] min-w-[44px] max-w-full items-center break-words [overflow-wrap:anywhere] rounded-sm px-1 text-left font-medium text-[#003087] underline',
    );
    expect(donXin).toContain('min-h-[44px] min-w-[44px] break-words [overflow-wrap:anywhere] rounded-full border px-4');
    expect(tinNhan).toContain(
      'min-h-[44px] min-w-[44px] max-w-full break-words [overflow-wrap:anywhere] rounded-full border px-4',
    );
    expect(hangMucTypes).toContain('inline-flex min-h-[44px] items-center min-w-[44px]');
    expect(chamDiem).toContain('type="number"');
    expect(chamDiem).toContain(
      'className="min-h-[44px] w-24 rounded-md border border-slate-300 px-2 text-base',
    );
    /* Khối khổ hẹp nâng ô nhập lên 16px và bảng in là 9.5pt: hai
       tiền đề của cảnh cỡ chữ ô số khi in. */
    const narrow = mediaBlock('@media (max-width: 767px) {');
    expect(narrow).toMatch(
      /input:not\(\[type='checkbox'\]\):not\(\[type='radio'\]\)[\s\S]*?font-size: 16px;/,
    );
    const print = mediaBlock('@media print {');
    expect(print).toMatch(/table\[class\]\s*\{[^}]*font-size: 9\.5pt;/);
    expect(print).toMatch(/main td input\[type='number'\]\s*\{[^}]*font: inherit;/);
  });

  it('in: liên kết, nút lọc viên đang chọn và nút gạch chân bỏ cả bề rộng chạm tối thiểu', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /a,\s*\n\s*main a\[class\]\s*\{[^}]*min-height: 0;[^}]*min-width: 0;[^}]*border: none;[^}]*padding: 0;/,
    );
    expect(print).toMatch(
      /button\.rounded-full\[aria-pressed='true'\]\s*\{[^}]*display: inline-block !important;[^}]*min-height: 0;[^}]*min-width: 0;/,
    );
    expect(print).toMatch(
      /main button\.underline\s*\{[^}]*display: inline !important;[^}]*min-height: 0;[^}]*min-width: 0;[^}]*padding: 0;/,
    );
    /* Chỉ bỏ trong khối in: ngoài khối in không quy tắc nào chạm
       vào min-width của các phần tử này, đích chạm màn hình giữ
       nguyên 44px của component. */
    const screenRegion = code.slice(0, code.indexOf('@media print {'));
    expect(screenRegion).not.toMatch(/button\.underline\s*\{[^}]*min-width/);
    expect(screenRegion).not.toMatch(/rounded-full\[aria-pressed='true'\]\s*\{[^}]*min-width/);
  });

  it('in: ô số trong ô bảng theo cỡ chữ bảng in, thắng text-base và khối khổ hẹp 16px', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /main td input\[type='number'\]\s*\{[^}]*font: inherit;[^}]*font-size: inherit !important;/,
    );
    /* Ô số của biểu mẫu vẫn ẩn và ô sai vẫn giữ viền đứt nét
       vòng 28 như cũ. */
    expect(print).toMatch(
      /main td input\[type='number'\]\[aria-invalid='true'\]\s*\{[^}]*border: 1px dashed currentColor;/,
    );
  });

  it('guard các vòng S5 trước giữ nguyên: in vòng 24/25/32, focus màn hình 3px', () => {
    const print = mediaBlock('@media print {');
    expect(print).toMatch(
      /main td button\[aria-pressed='true'\]\s*\{[^}]*min-width: 0;[^}]*font-weight: 700;/,
    );
    expect(print).toMatch(
      /main td label:has\(> input\[type='checkbox'\]:checked\)\s*\{[^}]*min-width: 0;/,
    );
    expect(print).toMatch(/a\[href='#mrqc-main-content'\]\s*\{[^}]*display: none !important;/);
    expect(print).toMatch(
      /:focus-visible:focus-visible,\s*\n\s*\.outline-none:focus\s*\{[^}]*outline: none !important;/,
    );
    expect(code).toMatch(
      /:focus-visible:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--his-mau3-blue\);/,
    );
  });
});
