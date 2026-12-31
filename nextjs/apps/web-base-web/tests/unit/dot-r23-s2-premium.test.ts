import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 23 slice S2 web-base-web — premium ocean họ công cụ phụ trợ
 * trong BaseDot160Tools (tỉ lệ BHYT theo tính chất + xuất Excel
 * nhân viên). Quy trình: Planning → Review → Development → Testing
 * → Review → Publishing (chỉ commit branch, không merge/push).
 * Thiết kế senior tự duyệt ghi ở docs/round23-s2-premium.md: họ này
 * chưa có slice premium riêng vòng 13–22 (dot-3412 trước vòng 13,
 * vòng 13 S5 chỉ thêm nút chọn cột), tránh AppOrgAuthClient,
 * SystemAppsClient, shell/home/login/cơ sở đã nâng. Mẫu:
 * docs/ux-redesign-senior-approve.md mục 3.3/5/6.5 + thẻ vạch
 * gradient/chip/huy hiệu vòng 20–22. Không đổi API, nghiệp vụ,
 * route, data-testid; không POST mới.
 */
const src = readFileSync('src/components/BaseDot160Tools.tsx', 'utf8');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 23 S2 thẻ công cụ mẫu 3 (cập nhật vòng 36 S1)', () => {
  it('cả hai thẻ trắng viền xám mẫu 3, eyebrow + tiêu đề phân cấp + phạm vi chữ thường', () => {
    expect(src).not.toContain('gradient');
    expect((src.match(/rounded-sm border border-\[#d8dde0\] border-t-4 border-t-\[#003087\] forced-colors:border-t-\[Highlight\] bg-white p-4 shadow-none sm:p-5/g) ?? []).length).toBe(2); // vòng 66 S2: khung panel trắng vạch trên một xanh
    expect(src).toContain('Danh mục thu phí');
    expect(src).toContain('BHYT · Theo tính chất');
    expect(src).toContain('Quản trị người dùng');
    expect(src).toContain('Excel · Dữ liệu nhân viên');
    expect((src.match(/text-xl font-extrabold tracking-tight text-\[#212b32\]/g) ?? []).length).toBe(2);
    // Tiêu đề và nhãn vùng cũ giữ nguyên.
    expect(src).toContain('aria-label="Tỉ lệ BHYT hạng mục phí"');
    expect(src).toContain('>Tỉ lệ BHYT theo tính chất</h2>');
    expect(src).toContain('aria-label="Xuất Excel nhân viên"');
    expect(src).toContain('>Xuất Excel nhân viên</h2>');
  });

  it('vùng nhập panel trắng viền xám mẫu 3 (vòng 65 S2 bỏ nền xám cũ)', () => {
    expect(src).toContain('rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white p-3 shadow-none sm:grid-cols-3 sm:p-4');
  });
});

describe('vòng 23 S2 huy hiệu trạng thái bằng chữ', () => {
  it('đã tải chỉ hiện khi mã ô nhập khớp mã đã tải, đếm dòng vi-VN đều cột', () => {
    expect(src).toContain('{loaded && loadedCode === xmbm.trim() ? (');
    expect(src).toContain('Đã tải mã {loadedCode}');
    expect(src).toContain("{rows.length.toLocaleString('vi-VN')} dòng tỉ lệ");
    // Cảnh báo lệch mã cũ vẫn còn, không mạo danh dữ liệu mã khác.
    expect(src).toContain('{loaded && loadedCode !== xmbm.trim() ? (');
  });

  it('chưa lưu và số cột đã chọn là huy hiệu vạch trái, giữ nguyên câu chữ', () => {
    expect(src).toContain('border-l-4 border-l-[#003087] forced-colors:border-l-[Highlight] bg-white');
    expect(src).toContain('Có thay đổi chưa lưu');
    expect(src).toContain('Đã chọn {chosen.length} / {STAFF_EXPORT_COLS.length} cột xuất.');
    expect(src).toContain('aria-live="polite"');
  });

  it('ô tích cột là thẻ trắng viền xám, đã chọn viền #003087 + nền xám, focus rõ', () => {
    expect(src).toContain('rounded-sm border border-[#d8dde0] bg-white px-3 py-2');
    expect(src).toContain('has-[:checked]:border-[#003087]');
    expect(src).toContain('has-[:checked]:font-semibold');
    expect(src).toContain('focus-within:outline-[#003087]');
    expect(src).toContain('data-testid="staff-export-select-all"');
    expect(src).toContain('data-testid="staff-export-clear-cols"');
  });

  it('ô số tỉ lệ căn phải đều cột, tên tính chất đậm mực mẫu 3', () => {
    expect(src).toContain('text-right text-base tabular-nums');
    expect(src).toContain('font-semibold text-[#212b32]">{identityText(r.xzmc)');
  });
});

describe('vòng 23 S2 không đổi nghiệp vụ và tương phản AA', () => {
  it('giữ nguyên action API, không POST mới ngoài hai action ghi cũ', () => {
    const posts = [...src.matchAll(/bffPost\('([A-Za-z_]+)'/g)].map((m) => m[1]);
    expect(posts.sort()).toEqual(['Staff_OutpatientExport', 'SysChargeItem_SaveYbblValue']);
    expect(src).toContain("bffGet('SysChargeItem_GetYbbxblData'");
    expect((src.match(/method: 'POST'/g) ?? []).length).toBe(1);
    // Vòng 25 S4b: cùng điều kiện, chuyển disabled gốc sang hằng
    // saveUnavailable cho aria-disabled + guard (giữ tiêu điểm).
    expect(src).toContain('const saveUnavailable = busy || !loaded || !rows.length || loadedCode !== xmbm.trim();');
    expect(src).toContain('aria-disabled={saveUnavailable}');
  });

  it('mọi cặp chữ/nền mới đạt tương phản AA (>= 4.5)', () => {
    expect(contrast('212b32', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('212b32', 'f0f4f5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('4c6272', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('991b1b', 'fef2f2')).toBeGreaterThanOrEqual(4.5); // lỗi red-800/red-50
  });

  it('đích chạm tối thiểu 44px và focus-visible #003087 còn nguyên', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(9);
    expect(src).toContain('focus-visible:outline-[#003087]');
    expect(src).toContain('focus:ring-2 focus:ring-[#003087]');
  });
});
