import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 64 S5 web-mrqc — vệt chạm mặc định của trình duyệt di động
 * còn phủ lên điều khiển tương tác (mẫu 3 giữ nguyên, không màu
 * mới):
 * - Safari/Chrome di động vẽ vệt xám/xanh mờ mặc định của hệ
 *   thống phủ lên phần tử khi chạm tay, màu ngoài bảng mẫu 3 và
 *   phủ cả lên nút chính xanh #003087, tab đang chọn, hàng bảng
 *   bấm được của SysConfigClient, summary và nhãn ô kiểm.
 * - Dấu hiệu chạm đã nhận không mất: máy chỉ chạm có viền
 *   :active vẽ vào trong vòng 55/57, máy lai gắn chuột có nền/
 *   viền hover, focus bàn phím giữ viền vòng 12. Vệt mặc định
 *   chỉ còn là lớp màu thừa chồng lên các dấu hiệu đó.
 * - Tắt vệt cho đúng các họ điều khiển tương tác thật trong src
 *   (liên kết, nút gồm tab NoticeTabs, ô nhập/chọn, nhãn, summary
 *   và hàng bảng cursor-pointer) ở vùng mã thường; thuộc tính
 *   chỉ có tác dụng khi chạm tay nên máy để bàn, bản in,
 *   forced-colors và prefers-contrast không cần bản riêng và
 *   không bị đụng.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const sysConfig = readFileSync(
  resolve(__dirname, '../../src/components/SysConfigClient.tsx'),
  'utf8',
);
const donXin = readFileSync(resolve(__dirname, '../../src/components/DonXinClient.tsx'), 'utf8');
const noticeTabs = readFileSync(
  resolve(__dirname, '../../src/components/NoticeTabs.tsx'),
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

const forced = mediaBlock('@media (forced-colors: active) {');
const contrast = mediaBlock('@media (prefers-contrast: more) {');
const print = mediaBlock('@media print {');
const hoverNone = mediaBlock('@media (hover: none) {');
/* Vùng mã thường trước khối media đầu tiên. */
const baseRegion = code.slice(0, code.indexOf('@media (max-width: 767px)'));

describe('mrqc vòng 64 S5 — tắt vệt chạm mặc định ngoài mẫu 3 trên điều khiển tương tác', () => {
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

  it('tiền đề thật: hàng bảng/summary/tab bấm được và dấu hiệu chạm vòng 55/57 đã có', () => {
    /* Hàng bảng mã cấu hình bấm được cả dòng. */
    expect(sysConfig).toContain('className="cursor-pointer border-t border-slate-100');
    /* Summary chi tiết hạng mục bấm mở/đóng được. */
    expect(donXin).toContain('<summary');
    expect(donXin).toContain('cursor-pointer font-semibold');
    /* Tab thông báo là nút thật nên thuộc họ button. */
    expect(noticeTabs).toContain('role="tab"');
    /* Chạm không chờ double-tap và viền active khi giữ ngón tay
       là dấu hiệu chạm thay cho vệt mặc định của trình duyệt. */
    expect(baseRegion).toMatch(/touch-action: manipulation;/);
    expect(hoverNone).toMatch(/a:not\(:focus-visible\):active,/);
    expect(hoverNone).toMatch(/outline: 2px solid currentColor;/);
  });

  it('điều khiển tương tác không còn vệt chạm mặc định, đúng một quy tắc ở vùng thường', () => {
    expect(code.match(/-webkit-tap-highlight-color/g)).toHaveLength(1);
    expect(baseRegion).toMatch(
      /(^|\n)a,\nbutton,\ninput,\nselect,\ntextarea,\nlabel,\nsummary,\ntr\.cursor-pointer \{\s*-webkit-tap-highlight-color: transparent;\s*\}/,
    );
    /* Không nhân bản vào khối media: in/forced-colors/tương phản/
       máy chỉ chạm giữ nguyên quy tắc của các vòng trước. */
    expect(print).not.toContain('tap-highlight');
    expect(forced).not.toContain('tap-highlight');
    expect(contrast).not.toContain('tap-highlight');
    expect(hoverNone).not.toContain('tap-highlight');
  });

  it('guard cũ giữ nguyên: hover in vòng 63, nút chính Highlight vòng 62, textarea vòng 61', () => {
    expect(print).toMatch(
      /main a:hover,\s*main button:hover,\s*main tr:hover \{\s*color: inherit !important;\s*background-color: transparent !important;\s*\}/,
    );
    expect(forced).toMatch(
      /button\[class\*='bg-\[#003087\]'\],\s*a\[class\*='bg-\[#003087\]'\] \{\s*background: Highlight;\s*color: HighlightText;\s*\}/,
    );
    expect(code).toMatch(/(^|\n)textarea \{\s*resize: vertical;\s*\}/);
    expect(code.match(/label:not\(\.cursor-pointer\):has/g)).toHaveLength(7);
  });
});
