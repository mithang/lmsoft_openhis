import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 54 S5 web-mrqc — trạng thái đang xử lý aria-busy chưa có
 * dấu hiệu thị giác nào trong globals.css (mẫu 3 giữ nguyên,
 * không màu mới):
 * - src có 52 chỗ gắn aria-busy (17 tệp): nút đang gửi chỉ mờ
 *   opacity-50 như nút khóa thường, còn vùng kết quả/biểu mẫu/
 *   mục đang tải lại (PatientSearch, StaffByDuty, DrgGroupForm,
 *   ToanVanHoSo…) giữ nguyên nội dung cũ sáng rõ, chỉ chữ trạng
 *   thái ở nơi khác nói đang tải — rê chuột lên bảng kết quả cũ
 *   không có tín hiệu nào là dữ liệu đang được thay.
 * - Con trỏ progress là tín hiệu hệ thống cho "đang xử lý, vẫn
 *   thao tác được" (khác wait khóa toàn trang, khác not-allowed
 *   của nút khóa hẳn): áp cho đúng aria-busy='true' vì vài chỗ
 *   render aria-busy={loading} nên thuộc tính có mặt cả khi
 *   false. Không thêm màu, không đụng opacity/viền sẵn có; in
 *   ấn, forced-colors và prefers-contrast không cần bản riêng vì
 *   con trỏ không phải màu và không hiện trên giấy.
 */
const css = readFileSync(resolve(__dirname, '../../src/app/globals.css'), 'utf8');
/* Bỏ chú thích để các khẳng định chỉ xét mã thật. */
const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
const patientSearch = readFileSync(
  resolve(__dirname, '../../src/components/PatientSearch.tsx'),
  'utf8',
);
const tinNhan = readFileSync(resolve(__dirname, '../../src/components/TinNhanClient.tsx'), 'utf8');
const loginForm = readFileSync(resolve(__dirname, '../../src/components/LoginForm.tsx'), 'utf8');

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

const BUSY_CURSOR = /\[aria-busy='true'\]\s*\{\s*cursor: progress;\s*\}/;

describe('mrqc vòng 54 S5 — con trỏ progress cho aria-busy đang xử lý', () => {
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

  it('tiền đề thật trong src: vùng kết quả, ô chọn và nút đều gắn aria-busy theo trạng thái tải', () => {
    /* Biểu mẫu và vùng kết quả PatientSearch render cả
       aria-busy="false" khi không tải nên selector phải chốt
       đúng giá trị true, không dùng [aria-busy] trần. */
    expect(patientSearch).toContain('aria-busy={loading}');
    expect(patientSearch).toContain('data-testid="patient-search-result" aria-busy={loading}');
    /* Ô chọn bác sĩ đang tải danh sách, vẫn thao tác được. */
    expect(tinNhan).toContain('aria-busy={doctorsLoading || undefined}');
    /* Nút đang gửi kèm aria-disabled + opacity như nút khóa. */
    expect(loginForm).toContain('aria-busy={loading || undefined}');
    expect(loginForm).toContain('cursor-not-allowed opacity-50');
  });

  it('globals.css: đúng một quy tắc cursor progress cho aria-busy=true ở vùng thường', () => {
    expect(baseRegion).toMatch(BUSY_CURSOR);
    /* Chỉ một chỗ khai trong toàn tệp: không bản sao ở media
       nào, và không selector trần khớp cả aria-busy="false". */
    expect(code.match(/cursor: progress;/g)).toHaveLength(1);
    expect(code).not.toMatch(/\[aria-busy\]\s*\{/);
    expect(mediaBlock('@media print {')).not.toMatch(BUSY_CURSOR);
    expect(mediaBlock('@media (forced-colors: active) {')).not.toMatch(BUSY_CURSOR);
    expect(mediaBlock('@media (prefers-contrast: more) {')).not.toMatch(BUSY_CURSOR);
  });

  it('guard các vòng S5 trước giữ nguyên: nút khóa not-allowed, ô lỗi đứt nét, neo nhóm menu vòng 53', () => {
    expect(baseRegion).toMatch(
      /button:disabled,\s*input:disabled,\s*select:disabled,\s*textarea:disabled\s*\{\s*cursor: not-allowed;\s*\}/,
    );
    expect(baseRegion).toMatch(
      /\[aria-invalid='true'\]\s*\{\s*border-width: 2px;\s*border-style: dashed;\s*\}/,
    );
    expect(mediaBlock('@media (forced-colors: active) {')).toMatch(
      /nav button\[aria-expanded\]\[class\*='border-\[#003087\]'\]\s*\{\s*border-bottom: 3px solid Highlight;\s*\}/,
    );
    expect(mediaBlock('@media print {')).toMatch(
      /a\[href='#mrqc-main-content'\]\s*\{\s*display: none !important;\s*\}/,
    );
  });
});
