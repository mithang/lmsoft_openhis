import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 57 S5 web-mrqc — residual vòng 55 + 40: nhãn ô kiểm không
 * mang class cursor-pointer chưa có phản hồi chạm :active trên
 * máy chỉ chạm (mẫu 3 giữ nguyên, không màu mới):
 * - Vòng 40 cho mọi nhãn bọc ô kiểm con trực tiếp (trừ ô khóa
 *   aria-disabled) cursor pointer, vì cả dòng 44px bấm được:
 *   3 nhãn tùy chọn và nhãn người dùng trong cây của
 *   UserSelectorClient, nhãn vai trò của UserDetailClient.
 * - Vòng 55 thêm viền :active trong @media (hover: none) nhưng
 *   chỉ nhắm label.cursor-pointer — nhãn duy nhất mang class đó
 *   là nhãn chọn đơn của DonXinClient. Năm chỗ nhãn còn lại ở
 *   trên chạm vào không đổi gì trong lúc ngón tay đang giữ, dù
 *   cả dòng là đích chạm như nhãn DonXin.
 * - Thêm các nhãn đó vào chính quy tắc vòng 55 trong khối
 *   hover-none, loại trừ chính nhãn cursor-pointer đã có viền
 *   và ô khóa aria-disabled/disabled như vòng 40/55; màu viền
 *   theo chữ của chính nhãn (currentColor) nên forced-colors và
 *   prefers-contrast tự theo màu hệ thống/chữ chính, không cần
 *   bản riêng. Viền nằm trên nhãn, không đè viền focus-visible
 *   của ô kiểm con nên không phải loại trừ lúc focus bàn phím.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const userSelector = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);
const userDetail = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/[account]/UserDetailClient.tsx'),
  'utf8',
);
const donXin = readFileSync(resolve(__dirname, '../../src/components/DonXinClient.tsx'), 'utf8');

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
const hoverNone = mediaBlock('@media (hover: none) {');

const CHECKBOX_LABEL_ACTIVE =
  /label:not\(\.cursor-pointer\):has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\):not\(:disabled\)\):active,\s*a:not\(:focus-visible\):active,[\s\S]*?label\.cursor-pointer:active\s*\{\s*outline: 2px solid currentColor;\s*outline-offset: -2px;\s*\}/;

describe('mrqc vòng 57 S5 — nhãn ô kiểm không cursor-pointer có viền :active khi chạm', () => {
  it('không màu mới ngoài bảng mẫu 3, không gradient, không chữ CJK, ngoặc và chú thích cân', () => {
    const hexes = [...code.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
    for (const hex of hexes) expect(MAU3_HEX.has(hex), `màu ngoài mẫu 3: ${hex}`).toBe(true);
    expect(code).not.toMatch(/linear-gradient|radial-gradient|conic-gradient/);
    expect(code).not.toMatch(/\b(?:rgb|rgba|hsl|hsla)\s*\(/);
    expect(css).not.toMatch(/[㐀-鿿豈-﫿]/);
    expect(code.split('{').length).toBe(code.split('}').length);
    expect(css.split('/*').length).toBe(css.split('*/').length);
    /* Token mẫu 3 giữ nguyên. */
    expect(code).toContain('--his-mau3-blue: #003087;');
    expect(code).toContain('--his-mau3-surface: #ffffff;');
  });

  it('tiền đề thật trong src: năm chỗ nhãn ô kiểm không cursor-pointer, nhãn DonXin là chỗ duy nhất có class đó', () => {
    /* Ba nhãn tùy chọn UserSelectorClient giống hệt nhau, không cursor-pointer. */
    expect(
      userSelector.match(/<label className="flex min-h-\[44px\] items-center gap-2 text-sm text-slate-800">/g),
    ).toHaveLength(3);
    /* Nhãn người dùng trong cây và nhãn vai trò cũng không có class đó. */
    expect(userSelector).toContain('<label className="flex min-h-[44px] items-center gap-2">');
    expect(userDetail).toContain(
      "<label className={`flex min-h-[44px] min-w-0 max-w-full items-center gap-2 break-words [overflow-wrap:anywhere] text-sm text-slate-800${saving || confirming ? ' cursor-not-allowed' : ''}`}>",
    );
    expect(userDetail).toContain("aria-disabled={saving || confirming || undefined}");
    /* Nhãn chọn đơn DonXinClient đã có viền :active từ vòng 55. */
    expect(donXin).toContain(
      '<label className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center cursor-pointer">',
    );
  });

  it('selector :active cho nhãn ô kiểm còn lại nằm trong khối hover-none, cùng quy tắc vòng 55', () => {
    expect(hoverNone).toMatch(CHECKBOX_LABEL_ACTIVE);
    expect(hoverNone.indexOf("label:not(.cursor-pointer):has(> input[type='checkbox']")).toBeLessThan(
      hoverNone.indexOf('label.cursor-pointer:active'),
    );
    /* Cùng một khai báo viền với vòng 55, không nhân đôi. */
    expect(code.match(/outline: 2px solid currentColor;/g)).toHaveLength(1);
    /* Chỉ một chỗ khai trong toàn tệp: currentColor tự theo màu
       hệ thống ở forced-colors và chữ chính ở prefers-contrast,
       :active không hiện trên giấy nên không cần bản riêng. */
    expect(code.match(/label:not\(\.cursor-pointer\):has/g)).toHaveLength(1);
    expect(baseRegion).not.toMatch(CHECKBOX_LABEL_ACTIVE);
    expect(mediaBlock('@media (prefers-contrast: more) {')).not.toMatch(CHECKBOX_LABEL_ACTIVE);
    expect(mediaBlock('@media (forced-colors: active) {')).not.toMatch(CHECKBOX_LABEL_ACTIVE);
    expect(mediaBlock('@media print {')).not.toMatch(CHECKBOX_LABEL_ACTIVE);
  });

  it('guard các vòng S5 trước giữ nguyên: :active vòng 55, cursor pointer nhãn ô kiểm vòng 40, tắt viền hover dính', () => {
    expect(hoverNone).toMatch(
      /a:not\(:focus-visible\):active,\s*button:not\(:disabled\):not\(\[aria-disabled='true'\]\):not\(:focus-visible\):active,\s*summary:not\(:focus-visible\):active,\s*tr\.cursor-pointer:active,\s*label\.cursor-pointer:active\s*\{\s*outline: 2px solid currentColor;\s*outline-offset: -2px;\s*\}/,
    );
    expect(baseRegion).toMatch(
      /label:has\(> input\[type='checkbox'\]:not\(\[aria-disabled='true'\]\)\)\s*\{\s*cursor: pointer;\s*\}/,
    );
    expect(hoverNone).toMatch(
      /a:hover,\s*button:hover,\s*summary:hover,\s*tr\.cursor-pointer:hover,\s*label\.cursor-pointer:hover\s*\{\s*outline: none;\s*\}/,
    );
  });
});
