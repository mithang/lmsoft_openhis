import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 56 S5 web-mrqc — residual vòng 55: nút vừa khóa hẳn
 * (aria-disabled) vừa đang xử lý (aria-busy) hiện con trỏ
 * progress thay vì not-allowed (mẫu 3 giữ nguyên, không màu mới):
 * - Vòng 54 thêm [aria-busy='true'] { cursor: progress } độ ưu
 *   tiên (0,1,0). Phần lớn nút đang gửi trong src (25 chỗ mang cả
 *   hai thuộc tính, ví dụ LoginForm/ChamDiemClient) chỉ mang
 *   utility trần cursor-not-allowed cũng (0,1,0) nhưng nằm trong
 *   @tailwind utilities ở đầu tệp, nên quy tắc busy đứng sau thắng
 *   ở hòa độ ưu tiên: nút đã khóa hẳn vẫn mời rê chuột như vùng
 *   đang tải còn thao tác được.
 * - Họ aria-disabled:cursor-not-allowed (SsoAdminGrids) là (0,2,0)
 *   nên không mắc; nút disabled thật cũng không mắc vì
 *   button:disabled (0,1,1) đã thắng busy.
 * - Quy tắc gộp cả hai thuộc tính (0,2,0) trả not-allowed cho nút
 *   khóa hẳn bất kể component có mang utility trần hay không,
 *   trong khi vùng chỉ aria-busy (kết quả PatientSearch) giữ
 *   progress vòng 54. Không thêm màu; con trỏ không hiện trên giấy
 *   và không bị forced-colors/prefers-contrast đổi nên không cần
 *   bản riêng trong các khối đó.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const loginForm = readFileSync(resolve(__dirname, '../../src/components/LoginForm.tsx'), 'utf8');
const chamDiem = readFileSync(resolve(__dirname, '../../src/components/ChamDiemClient.tsx'), 'utf8');
const ssoAdminGrids = readFileSync(
  resolve(__dirname, '../../src/components/SsoAdminGrids.tsx'),
  'utf8',
);
const patientSearch = readFileSync(
  resolve(__dirname, '../../src/components/PatientSearch.tsx'),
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

const BUSY_ONLY = /\[aria-busy='true'\]\s*\{\s*cursor: progress;\s*\}/;
const DISABLED_AND_BUSY =
  /\[aria-disabled='true'\]\[aria-busy='true'\]\s*\{\s*cursor: not-allowed;\s*\}/;

describe('mrqc vòng 56 S5 — nút aria-disabled + aria-busy giữ cursor not-allowed', () => {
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

  it('tiền đề thật trong src: nút đang gửi mang cả hai thuộc tính và chỉ utility trần cursor-not-allowed', () => {
    expect(loginForm).toContain(
      "aria-disabled={loading || undefined} aria-busy={loading || undefined} className={loading ? 'cursor-not-allowed opacity-50' : ''}",
    );
    expect(chamDiem).toContain(
      "aria-disabled={saving || undefined} aria-busy={saving || undefined} className={saving ? 'cursor-not-allowed opacity-50' : ''}",
    );
    /* Họ aria-disabled: đã (0,2,0) nên vốn không bị busy đè. */
    expect(ssoAdminGrids).toContain('aria-disabled:cursor-not-allowed');
    /* Vùng kết quả chỉ aria-busy, không khóa: phải giữ progress. */
    expect(patientSearch).toContain(
      '<div className="mt-4" data-testid="patient-search-result" aria-busy={loading}>',
    );
    /* Utilities đứng đầu tệp nên utility trần thua busy ở hòa (0,1,0). */
    expect(code.indexOf('@tailwind utilities;')).toBeLessThan(code.indexOf("[aria-busy='true']"));
  });

  it('quy tắc gộp hai thuộc tính trả not-allowed, đứng sau quy tắc busy vòng 54 trong vùng thường', () => {
    expect(baseRegion).toMatch(DISABLED_AND_BUSY);
    /* Đứng ngay sau busy để người đọc thấy cặp ngoại lệ, dù độ ưu
       tiên (0,2,0) so với (0,1,0) đã đủ thắng utility trần. */
    expect(baseRegion.indexOf("[aria-disabled='true'][aria-busy='true']")).toBeGreaterThan(
      baseRegion.indexOf("[aria-busy='true'] {"),
    );
    /* Chỉ một chỗ khai trong toàn tệp, không bản riêng ở các khối
       tương phản/in ấn (con trỏ không bị các chế độ đó đổi). */
    expect(code.match(/\[aria-disabled='true'\]\[aria-busy='true'\]/g)).toHaveLength(1);
    expect(mediaBlock('@media (prefers-contrast: more) {')).not.toMatch(DISABLED_AND_BUSY);
    expect(mediaBlock('@media (forced-colors: active) {')).not.toMatch(DISABLED_AND_BUSY);
    expect(mediaBlock('@media print {')).not.toMatch(DISABLED_AND_BUSY);
  });

  it('guard các vòng S5 trước giữ nguyên: busy-only progress vòng 54, disabled thật not-allowed, chạm :active vòng 55', () => {
    expect(baseRegion).toMatch(BUSY_ONLY);
    expect(baseRegion).toMatch(
      /button:disabled,\s*input:disabled,\s*select:disabled,\s*textarea:disabled\s*\{\s*cursor: not-allowed;\s*\}/,
    );
    expect(mediaBlock('@media (hover: none) {')).toMatch(
      /button:not\(:disabled\):not\(\[aria-disabled='true'\]\):not\(:focus-visible\):active/,
    );
  });
});
