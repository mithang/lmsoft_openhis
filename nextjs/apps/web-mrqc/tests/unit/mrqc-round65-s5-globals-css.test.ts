import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 65 S5 web-mrqc — residual vòng 61 ở con trỏ điều khiển
 * chọn gốc trình duyệt (mẫu 3 giữ nguyên, không màu mới):
 * - Vòng 61 trả con trỏ pointer cho nút lịch ô ngày và nút xóa
 *   ô tìm kiếm, nhưng ô chọn select (11 chỗ trong src: loại mẫu
 *   ChamDiemClient/HangMucClient, bác sĩ TinNhanClient, khoa và
 *   cỡ trang UsersClient, bộ lọc ManageBrowse/PatientSearch...)
 *   không chỗ nào mang cursor-pointer nên con trỏ vẫn mặc định
 *   như chữ thường, dù bấm vào là mở danh mục chọn — khác nút
 *   bấm, liên kết, summary và nhãn ô kiểm của portal.
 * - Nút tăng/giảm gốc của ô số (số lỗi ChamDiemClient, điểm trừ
 *   và thứ tự HangMucClient) cũng là nút bấm được của trình
 *   duyệt còn con trỏ mặc định như hai nút gốc vòng 61; bản in
 *   đã ẩn nút tăng/giảm trong ô bảng từ vòng 22/33 nên không
 *   đụng.
 * - Trả con trỏ pointer cho select chưa khóa và nút tăng/giảm
 *   của ô số chưa khóa. Select đang aria-busy (chọn bác sĩ
 *   TinNhanClient lúc tải danh sách) phải giữ con trỏ progress
 *   vòng 54 nên loại trừ aria-busy='true' — selector select
 *   trần kèm :not có độ ưu tiên cao hơn [aria-busy='true'].
 *   Select/ô số khóa disabled giữ not-allowed như cũ. Không
 *   thêm màu; con trỏ không hiện trên giấy và không bị
 *   forced-colors/prefers-contrast/hover-none đổi nên các khối
 *   đó không cần bản riêng.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const chamDiem = readFileSync(resolve(__dirname, '../../src/components/ChamDiemClient.tsx'), 'utf8');
const hangMuc = readFileSync(resolve(__dirname, '../../src/components/HangMucClient.tsx'), 'utf8');
const tinNhan = readFileSync(resolve(__dirname, '../../src/components/TinNhanClient.tsx'), 'utf8');
const usersClient = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/UsersClient.tsx'),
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

describe('mrqc vòng 65 S5 — select và nút tăng/giảm ô số có con trỏ pointer', () => {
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

  it('tiền đề thật: select và ô số thật trong src, không chỗ nào tự mang cursor-pointer', () => {
    expect(chamDiem).toContain('<select');
    expect(chamDiem).toContain('type="number"');
    expect(hangMuc).toContain('name="Score"');
    expect(hangMuc).toContain('name="Px"');
    expect(tinNhan).toContain('aria-busy={doctorsLoading || undefined}');
    expect(usersClient).toContain('name="nguoi-dung-department"');
    expect(usersClient).toContain('name="nguoi-dung-page-size"');
    /* Bốn tệp này không tự đặt con trỏ pointer cho select/ô số. */
    for (const src of [chamDiem, hangMuc, tinNhan, usersClient]) {
      expect(src).not.toContain('cursor-pointer');
    }
  });

  it('select chưa khóa, không đang bận có con trỏ pointer, đúng một quy tắc ngoài khối media', () => {
    expect(code.match(/select:not\(:disabled\):not\(\[aria-busy='true'\]\)/g)).toHaveLength(1);
    expect(code).toMatch(
      /(^|\n)select:not\(:disabled\):not\(\[aria-busy='true'\]\),\ninput\[type='number'\]:not\(:disabled\)::-webkit-inner-spin-button,\ninput\[type='number'\]:not\(:disabled\)::-webkit-outer-spin-button \{\s*cursor: pointer;\s*\}/,
    );
    /* Quy tắc nền đứng trước khối tương phản, không sao thừa
       vào bản in, forced-colors, prefers-contrast, hover-none. */
    expect(code.indexOf("select:not(:disabled):not([aria-busy='true'])")).toBeLessThan(
      code.indexOf('@media (prefers-contrast: more)'),
    );
    expect(print).not.toContain("select:not(:disabled)");
    expect(forced).not.toContain("select:not(:disabled)");
    expect(contrast).not.toContain("select:not(:disabled)");
    expect(hoverNone).not.toContain("select:not(:disabled)");
  });

  it('con trỏ cũ giữ nguyên: progress khi bận, not-allowed khi khóa, nút gốc vòng 61', () => {
    expect(code).toMatch(/\[aria-busy='true'\] \{\s*cursor: progress;\s*\}/);
    expect(code).toMatch(
      /button:disabled,\ninput:disabled,\nselect:disabled,\ntextarea:disabled \{\s*cursor: not-allowed;\s*\}/,
    );
    expect(code).toMatch(
      /input\[type='date'\]:not\(:disabled\)::-webkit-calendar-picker-indicator,\s*input\[type='search'\]:not\(:disabled\)::-webkit-search-cancel-button \{\s*cursor: pointer;\s*\}/,
    );
    /* Bản in vẫn ẩn nút tăng/giảm ô số trong ô bảng vòng 22/33. */
    expect(print).toMatch(
      /main td input\[type='number'\]::-webkit-inner-spin-button,\s*main td input\[type='number'\]::-webkit-outer-spin-button \{\s*-webkit-appearance: none;/,
    );
    expect(code.match(/::-webkit-inner-spin-button/g)).toHaveLength(2);
    expect(code.match(/::-webkit-outer-spin-button/g)).toHaveLength(2);
  });
});
