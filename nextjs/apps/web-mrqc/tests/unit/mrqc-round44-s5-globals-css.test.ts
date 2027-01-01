import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 44 S5 web-mrqc — viền focus vẽ vào trong của khung cuộn
 * (vòng 4/19) làm ô kiểm đã chọn mất dấu focus (mẫu 3 giữ
 * nguyên, không màu mới), đếm trên src hiện tại:
 * - Hai họ ô kiểm nằm trong khung cuộn: ô chọn đơn của
 *   DonXinClient trong bảng overflow-x-auto và ô chọn người
 *   dùng của UserSelectorClient trong cây overflow-auto. Cả hai
 *   đều là hộp 20px (h-5 w-5), mặt hộp khi đã chọn nhuộm xanh
 *   mẫu 3 bằng accent-color vòng 1.
 * - Quy tắc vòng 4/19 đặt outline-offset: -3px cho mọi phần tử
 *   focus trong hai khung cuộn để mép khung không cắt viền tách
 *   ra ngoài. Với nút/liên kết rộng, viền vẽ vào trong vẫn nằm
 *   trên nền trắng nên thấy rõ; nhưng với ô kiểm 20px, viền 3px
 *   lùi vào trong nằm trọn trên mặt hộp đã chọn cùng mã xanh
 *   mẫu 3, tương phản 1:1 — tab tới ô đã chọn thì không thấy
 *   dấu focus, ô chưa chọn mặt trắng mới thấy.
 * - Trả offset của riêng ô kiểm trong hai khung cuộn về tách
 *   ra ngoài 2px như quy tắc nền vòng 12: nhãn chạm 44px quanh
 *   ô của DonXinClient chừa 12px mỗi phía, đệm p-3 của khung
 *   cây cũng chừa 12px, nên viền tách ra (3px, 4px ở
 *   prefers-contrast) không bị mép khung cắt. Độ ưu tiên
 *   0,4,1 thắng các quy tắc lùi vào trong ở chế độ thường
 *   (0,2,0), prefers-contrast (0,2,0) và forced-colors (0,3,0)
 *   nên không phải nhắc lại trong từng khối media; bề dày và
 *   màu viền vẫn theo từng chế độ vì quy tắc mới chỉ khai
 *   offset. Phần tử focus khác trong khung cuộn giữ nguyên
 *   viền vẽ vào trong vòng 4/19.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const donXin = readFileSync(
  resolve(__dirname, '../../src/components/DonXinClient.tsx'),
  'utf8',
);
const userSelector = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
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

/* Vùng mã thường trước khối media đầu tiên. */
const baseRegion = code.slice(0, code.indexOf('@media (max-width: 767px)'));

const CHECKBOX_FOCUS_OFFSET =
  /\.overflow-x-auto input\[type='checkbox'\]:focus-visible:focus-visible,\s*\.overflow-auto input\[type='checkbox'\]:focus-visible:focus-visible\s*\{\s*outline-offset: 2px;\s*\}/;

describe('mrqc vòng 44 S5 — ô kiểm đã chọn trong khung cuộn còn dấu focus', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
  });

  it('tiền đề thật trong src: ô kiểm 20px trong bảng cuộn ngang và cây cuộn hai chiều', () => {
    /* Bảng đơn xin cuộn ngang, ô kiểm nằm trong nhãn chạm 44px. */
    expect(donXin).toContain('<div className="mt-4 min-w-0 overflow-x-auto">');
    expect(donXin).toContain(
      '<label className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center cursor-pointer">',
    );
    expect(donXin).toContain('className="h-5 w-5 focus-visible:outline-2');
    /* Cây chọn người dùng cuộn hai chiều, đệm p-3 quanh cây. */
    expect(userSelector).toContain('max-h-[560px] overflow-auto');
    expect(userSelector).toContain('border border-[#D0D7DE] bg-white p-3');
    expect(userSelector).toContain('className="h-5 w-5 shrink-0 accent-[#003087]"');
    /* Hai quy tắc lùi viền vào trong vòng 4/19 là nửa còn lại
       của khiếm khuyết, và accent-color vòng 1 nhuộm mặt hộp. */
    expect(baseRegion).toMatch(/\.overflow-x-auto :focus-visible\s*\{\s*outline-offset: -3px;\s*\}/);
    expect(baseRegion).toMatch(/\.overflow-auto :focus-visible\s*\{\s*outline-offset: -3px;\s*\}/);
    expect(baseRegion).toMatch(
      /input\[type='checkbox'\],\s*input\[type='radio'\],\s*progress\s*\{\s*accent-color: var\(--his-mau3-blue\);\s*\}/,
    );
  });

  it('ô kiểm trong hai khung cuộn tách viền focus ra ngoài 2px, phần tử khác giữ viền vào trong', () => {
    expect(baseRegion).toMatch(CHECKBOX_FOCUS_OFFSET);
    /* Quy tắc mới đứng sau hai quy tắc lùi vào trong vòng 4/19
       và chỉ khai offset: bề dày 3px vòng 12, 4px ở
       prefers-contrast và màu Highlight ở forced-colors giữ
       nguyên theo từng chế độ. */
    expect(baseRegion.indexOf("input[type='checkbox']:focus-visible")).toBeGreaterThan(
      baseRegion.indexOf('.overflow-auto :focus-visible'),
    );
    const contrast = mediaBlock('@media (prefers-contrast: more) {');
    expect(contrast).toMatch(/:focus-visible:focus-visible\s*\{\s*outline-width: 4px;\s*\}/);
    const forced = mediaBlock('@media (forced-colors: active) {');
    expect(forced).toMatch(
      /:focus-visible:focus-visible\s*\{\s*outline: 3px solid Highlight;\s*outline-offset: 2px;\s*\}/,
    );
    /* Không đụng ô kiểm ngoài khung cuộn (vai trò, tùy chọn cây)
       và không lọt quy tắc vào khối in. */
    expect(code).not.toMatch(/(^|\n)input\[type='checkbox'\]:focus-visible/);
    const print = mediaBlock('@media print {');
    expect(print).not.toMatch(CHECKBOX_FOCUS_OFFSET);
  });

  it('guard các vòng S5 trước giữ nguyên: gỡ viền vùng sống, viền nút đang chọn, skip-link', () => {
    expect(code).toMatch(
      /span\[role='alert'\]:not\(\[class\*='bg-'\]\),\s*span\[role='status'\]:not\(\[class\*='bg-'\]\),\s*p\[role='alert'\]:not\(\[class\*='bg-'\]\),\s*p\[role='status'\]:not\(\[class\*='bg-'\]\)\s*\{\s*border: none;\s*\}/,
    );
    expect(code).toMatch(
      /\.overflow-x-auto \[aria-pressed='true'\]:focus-visible\s*\{\s*outline-color: var\(--his-mau3-surface\);\s*\}/,
    );
    expect(code).toMatch(
      /a\[href='#mrqc-main-content'\]:focus:focus\s*\{[^}]*outline-color: var\(--his-mau3-surface\);/,
    );
  });
});
