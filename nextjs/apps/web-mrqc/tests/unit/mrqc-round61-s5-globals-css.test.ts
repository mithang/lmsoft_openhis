import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 61 S5 web-mrqc — dấu hiệu thao tác của điều khiển gốc
 * trình duyệt còn thiếu (mẫu 3 giữ nguyên, không màu mới):
 * - Hai textarea duy nhất trong src (nội dung phản hồi
 *   TinNhanClient, kết quả lựa chọn chỉ đọc UserSelectorClient)
 *   đều w-full/max-w-full nhưng không mang utility resize- nào,
 *   nên trình duyệt cho kéo giãn cả hai chiều mặc định: kéo
 *   ngang làm ô rộng hơn thẻ chứa và bị overflow-x clip vòng 9
 *   cắt mất phần phải, vỡ bố cục trắng mẫu 3. Chỉ cho kéo dọc
 *   để đọc nội dung phản hồi/JSON dài, bề rộng giữ theo thẻ;
 *   trần chiều cao màn thấp 40dvh và bản in textarea chỉ đọc
 *   (field-sizing: content) giữ nguyên.
 * - Nút lịch trong ô ngày (PatientSearch ksrq/jsrq, ManageBrowse,
 *   TinNhanClient) và nút xóa chữ trong ô tìm kiếm (9 chỗ
 *   type=search) là nút bấm được của trình duyệt nhưng con trỏ
 *   vẫn mặc định như chữ thường ở Chrome, khác mọi đích bấm
 *   khác của portal đã có cursor-pointer. Trả con trỏ pointer
 *   cho đúng hai nút gốc đó, loại trừ ô khóa disabled để ô
 *   không bấm được không sáng như ô thường. Firefox không vẽ
 *   hai nút gốc này nên không bị ảnh hưởng; không thêm màu,
 *   forced-colors/print/hover-none không cần bản riêng vì con
 *   trỏ không hiện trên giấy và không bị hệ thống đổi màu.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const tinNhan = readFileSync(resolve(__dirname, '../../src/components/TinNhanClient.tsx'), 'utf8');
const userSelector = readFileSync(
  resolve(__dirname, '../../src/app/nguoi-dung/chon/UserSelectorClient.tsx'),
  'utf8',
);
const patientSearch = readFileSync(resolve(__dirname, '../../src/components/PatientSearch.tsx'), 'utf8');
const usersClient = readFileSync(resolve(__dirname, '../../src/app/nguoi-dung/UsersClient.tsx'), 'utf8');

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
  const end = code.indexOf('\n}', start);
  return end < 0 ? code.slice(start) : code.slice(start, end);
}

const print = mediaBlock('@media print {');
const forced = mediaBlock('@media (forced-colors: active) {');

describe('mrqc vòng 61 S5 — textarea chỉ kéo dọc, nút lịch/xóa gốc có con trỏ pointer', () => {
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

  it('tiền đề thật: hai textarea w-full không utility resize, ô ngày và ô tìm kiếm thật trong src', () => {
    expect(tinNhan).toContain("type: 'textarea'");
    expect(tinNhan).toContain('rows={3}');
    expect(userSelector).toContain('readOnly');
    expect(userSelector).toContain('w-full min-w-0 max-w-full rounded-md border');
    /* Không component nào tự khóa chiều kéo giãn. */
    expect(tinNhan).not.toContain('resize-');
    expect(userSelector).not.toContain('resize-');
    expect(patientSearch).toContain('type="date"');
    expect(patientSearch).toContain('name="ksrq"');
    expect(patientSearch).toContain('name="jsrq"');
    expect(usersClient).toContain('type="search"');
  });

  it('textarea chỉ kéo giãn dọc, đúng một quy tắc, ngoài mọi khối media', () => {
    expect(code.match(/resize: vertical;/g)).toHaveLength(1);
    expect(code).toMatch(/(^|\n)textarea \{\s*resize: vertical;\s*\}/);
    expect(code).not.toMatch(/resize: (both|horizontal|none)/);
    /* Quy tắc nền đứng trước khối tương phản, không lọt vào
       bản in hay forced-colors thành bản sao thừa. */
    expect(code.indexOf('resize: vertical;')).toBeLessThan(
      code.indexOf('@media (prefers-contrast: more)'),
    );
    expect(print).not.toContain('resize:');
    expect(forced).not.toContain('resize:');
  });

  it('nút lịch ô ngày và nút xóa ô tìm kiếm có con trỏ pointer, trừ ô khóa', () => {
    expect(code.match(/::-webkit-calendar-picker-indicator/g)).toHaveLength(1);
    expect(code.match(/::-webkit-search-cancel-button/g)).toHaveLength(1);
    expect(code).toMatch(
      /input\[type='date'\]:not\(:disabled\)::-webkit-calendar-picker-indicator,\s*input\[type='search'\]:not\(:disabled\)::-webkit-search-cancel-button \{\s*cursor: pointer;\s*\}/,
    );
    expect(print).not.toContain('calendar-picker-indicator');
    expect(forced).not.toContain('calendar-picker-indicator');
  });

  it('guard cũ giữ nguyên: trần textarea màn thấp, in textarea chỉ đọc, đếm nhãn ô kiểm', () => {
    expect(code).toMatch(/textarea \{\s*max-height: 40vh;\s*max-height: 40dvh;\s*\}/);
    expect(print).toMatch(/textarea\[readonly\] \{\s*display: block !important;/);
    expect(code.match(/label:not\(\.cursor-pointer\):has/g)).toHaveLength(7);
    expect(code).toMatch(/::placeholder \{\s*color: var\(--his-mau3-muted\);\s*opacity: 1;\s*\}/);
  });
});
