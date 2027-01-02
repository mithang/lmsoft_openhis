import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 66 S5 web-mrqc — cuộn chuỗi (scroll chaining) ở khung
 * cuộn nội dung (mẫu 3 giữ nguyên, không màu mới):
 * - Menu thả xuống và menu hệ thống của Shell đã có
 *   overscroll-behavior: contain từ vòng 4/6, nhưng chỉ trong
 *   khối màn thấp; bảy khung cuộn nội dung thật ở khổ thường
 *   chưa có: cây người dùng overflow-auto chặn cao 560px
 *   (UserSelectorClient), danh mục hạng mục overflow-y-auto
 *   max-h-64 (DonXinClient) và năm khung bảng overflow-x-auto
 *   (ChamDiemClient, DonXinClient, DrgGroupForm,
 *   SysConfigClient, ToanVanHoSo).
 * - Cuộn hết cây/danh mục thì trang sau cuộn tiếp, mất vị trí
 *   đang xem; vuốt ngang hết bảng trên máy cảm ứng/trackpad
 *   kích hoạt cử chỉ lùi/tiến trang của trình duyệt.
 * - Chặn theo đúng trục cuộn của từng khung: khung hai chiều
 *   chặn cả hai, khung dọc chỉ chặn trục y, khung ngang chỉ
 *   chặn trục x — chặn cả hai trục ở khung bảng ngang sẽ bẫy
 *   cuộn dọc của trang khi con trỏ nằm trên bảng (overflow-x
 *   auto khiến trục y cũng thành khung cuộn theo đặc tả).
 *   Không thêm màu; thuộc tính chỉ tác động lúc cuộn nên bản
 *   in, forced-colors, prefers-contrast và hover-none không
 *   cần bản riêng.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const userSelector = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);
const donXin = readFileSync(resolve(__dirname, '../../src/components/DonXinClient.tsx'), 'utf8');
const chamDiem = readFileSync(resolve(__dirname, '../../src/components/ChamDiemClient.tsx'), 'utf8');
const sysConfig = readFileSync(
  resolve(__dirname, '../../src/components/SysConfigClient.tsx'),
  'utf8',
);
const drgGroupForm = readFileSync(
  resolve(__dirname, '../../src/components/DrgGroupForm.tsx'),
  'utf8',
);
const toanVan = readFileSync(resolve(__dirname, '../../src/components/ToanVanHoSo.tsx'), 'utf8');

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

describe('mrqc vòng 66 S5 — khung cuộn nội dung không cuộn chuỗi sang trang', () => {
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

  it('tiền đề thật: bảy khung cuộn trong src, không chỗ nào tự đặt overscroll', () => {
    expect(userSelector).toContain('max-h-[560px] overflow-auto');
    expect(donXin).toContain('max-h-64 overflow-y-auto');
    for (const src of [chamDiem, donXin, drgGroupForm, sysConfig, toanVan]) {
      expect(src).toContain('overflow-x-auto');
      expect(src).not.toContain('overscroll');
    }
    expect(userSelector).not.toContain('overscroll');
  });

  it('chặn cuộn chuỗi đúng trục, đúng một quy tắc ngoài khối media', () => {
    expect(code).toMatch(
      /(^|\n)\.overflow-auto \{\s*overscroll-behavior: contain;\s*\}\n\.overflow-y-auto \{\s*overscroll-behavior-y: contain;\s*\}\n\.overflow-x-auto \{\s*overscroll-behavior-x: contain;\s*\}/,
    );
    /* Ba quy tắc mới đứng trước khối tương phản, không sao
       thừa vào bản in, forced-colors, prefers-contrast,
       hover-none. */
    expect(code.indexOf('.overflow-auto {\n  overscroll-behavior: contain;')).toBeLessThan(
      code.indexOf('@media (prefers-contrast: more)'),
    );
    for (const block of [print, forced, contrast, hoverNone]) {
      expect(block).not.toContain('overscroll-behavior');
    }
    /* Khung bảng ngang không bị chặn trục y: chỉ một khai báo
       overscroll-behavior-y và một khai báo -x trong toàn tệp. */
    expect(code.match(/overscroll-behavior-y: contain;/g)).toHaveLength(1);
    expect(code.match(/overscroll-behavior-x: contain;/g)).toHaveLength(1);
  });

  it('hai khung menu Shell ở màn thấp vòng 4/6 giữ nguyên contain cả hai trục', () => {
    const lowHeight = mediaBlock('@media (max-height: 500px) {');
    expect(lowHeight).toMatch(
      /nav li > ul \{\s*max-height: calc\(100vh - 9rem\);\s*max-height: calc\(100dvh - 9rem\);\s*overflow-y: auto;\s*overscroll-behavior: contain;\s*\}/,
    );
    expect(lowHeight).toMatch(
      /details > nav \{\s*max-height: calc\(100vh - 9rem\);\s*max-height: calc\(100dvh - 9rem\);\s*overflow-y: auto;\s*overscroll-behavior: contain;\s*\}/,
    );
    /* Tổng ba khai báo contain hai trục: hai menu cũ và cây
       người dùng mới. */
    expect(code.match(/(^|\n)\s*overscroll-behavior: contain;/g)).toHaveLength(3);
  });
});
