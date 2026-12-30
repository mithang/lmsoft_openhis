import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 24 slice S3 web-base-web — a11y/form ở họ trang chưa sửa
 * vòng 20–23: tab + liên hệ dạng bào chế (DrugFormulationTabs,
 * FormulationUsageLink) và hồ sơ người dùng chỉ-đọc
 * (UserDetailClient). Vòng 20–23 đã phủ cơ sở/ứng dụng, lưới CRUD
 * dùng chung, khung duyệt/panel, danh mục/người dùng/bác sĩ.
 * Quy trình sáu bước: (1) Planning: rà WCAG 2.2 AA — khoảng trống
 * thật còn lại: điều hướng đổi ?tab= khi tiêu điểm đang trong
 * panel sắp ẩn làm rơi tiêu điểm về body; nút Thử lại của liên hệ
 * cách dùng tự gỡ khỏi DOM khi tải lại nên tiêu điểm rơi về body
 * dù tải thành công hay lỗi lại, ô chọn dạng bào chế chưa gắn
 * id/htmlFor và chưa mô tả bằng dòng đếm liên hệ; hồ sơ người
 * dùng lỗi tải không có đường thử lại tại chỗ, liên kết quay lại
 * chỉ có vòng ring accent kèm outline-none. Senior tự duyệt phạm
 * vi chỉ tiêu điểm/nhãn trình bày + thử lại cùng endpoint đọc,
 * không đổi nghiệp vụ, dữ liệu, route hay API; (2) Review kế
 * hoạch: chỉ ba file trên + test này, giữ nguyên chuỗi các test
 * cũ đã khóa (onRetry, role trạng thái vai trò, nhãn định danh);
 * (3) Development: ý định tiêu điểm chờ sau thử lại (thành công
 * về ô chọn/thẻ định danh, lỗi lại về vùng lỗi, rỗng về dòng
 * trạng thái, tải đầu không cướp), trả tiêu điểm về tab đích khi
 * panel chứa tiêu điểm bị ẩn bởi điều hướng, aria-describedby
 * cho ô chọn, viền focus-visible ocean ngoài ring; (4) Testing:
 * test khóa này (đỏ trước khi sửa) + test vòng 19/23 + tsc phạm
 * vi, không next build/login/POST; (5) Review kết quả: đối chiếu
 * đích chạm 44px và tương phản AA; (6) Publishing: parent
 * merge/push, worker chỉ commit nhánh.
 */

const appRoot = join(__dirname, '..', '..');
const read = (rel: string) => readFileSync(join(appRoot, rel), 'utf8');
const tabs = read('src/app/du-lieu-co-ban/dang-bao-che/DrugFormulationTabs.tsx');
const link = read('src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx');
const detail = read('src/app/quan-tri/nguoi-dung/[account]/UserDetailClient.tsx');
const all = [tabs, link, detail];

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('vòng 24 S3: đổi tab qua điều hướng không rơi tiêu điểm trong panel ẩn', () => {
  it('panel có ref riêng, chỉ trả tiêu điểm khi tiêu điểm đang trong panel sắp ẩn', () => {
    expect(tabs).toContain('panelRefs');
    expect(tabs).toContain('hiddenPanel?.contains(active)');
    expect(tabs).toContain('tabRefs.current[TABS.findIndex((t) => t.key === defaultTab)]?.focus();');
    expect(tabs).toContain("panelRefs.current.bang = el;");
    expect(tabs).toContain("panelRefs.current['lien-he'] = el;");
    expect(tabs).not.toMatch(/tabIndex=\{[1-9]/);
  });
});

describe('vòng 24 S3: thử lại liên hệ cách dùng giữ tiêu điểm, ô chọn gắn nhãn/mô tả', () => {
  it('ý định tiêu điểm chờ chỉ đặt khi thử lại, tải đầu không cướp tiêu điểm', () => {
    expect(link).toContain('retryFocusRef');
    expect(link).toContain('if (reloadSeq > 0) retryFocusRef.current = true;');
    expect(link).toContain('if (!retryFocusRef.current) return;');
    expect(link).toContain('retryFocusRef.current = false;');
  });
  it('thành công về ô chọn, rỗng về dòng trạng thái, lỗi lại về vùng lỗi', () => {
    expect(link).toContain('errorRef.current?.focus();');
    expect(link).toContain('(selectRef.current ?? emptyRef.current)?.focus();');
    expect(link).toContain('ref={errorRef}');
    expect(link).toContain('ref={emptyRef}');
    expect(link).toContain('ref={selectRef}');
    expect(link).toContain('tabIndex={-1}');
    expect(link).not.toMatch(/tabIndex=\{[1-9]/);
  });
  it('ô chọn dạng bào chế gắn id/htmlFor và mô tả bằng dòng đếm liên hệ', () => {
    expect(link).toContain('htmlFor="lien-he-jxcode"');
    expect(link).toContain('id="lien-he-jxcode"');
    expect(link).toContain('aria-describedby="lien-he-count"');
    expect(link).toContain('id="lien-he-count"');
  });
});

describe('vòng 24 S3: hồ sơ người dùng thử lại tại chỗ và viền tiêu điểm rõ', () => {
  it('lỗi tải hồ sơ có thử lại cùng endpoint, tiêu điểm về thẻ định danh/vùng lỗi', () => {
    expect(detail).toContain('retryFocusRef');
    expect(detail).toContain('setReloadSeq((n) => n + 1)');
    expect(detail).toContain('if (!retryFocusRef.current) return;');
    expect(detail).toContain('identityRef.current?.focus();');
    expect(detail).toContain('errorRef.current?.focus();');
    expect(detail).toContain('ref={identityRef}');
    expect(detail).toContain('ref={errorRef}');
    expect(detail).toContain('tabIndex={-1}');
    expect(detail).not.toMatch(/tabIndex=\{[1-9]/);
  });
  it('liên kết quay lại có viền focus-visible mẫu 3 #003087 ngoài ring', () => {
    expect(detail).not.toContain('focus-visible:outline-none');
    expect(detail).toContain(
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]',
    );
    expect(detail).toContain('focus-visible:ring-2 focus-visible:ring-[#003087]');
  });
});

describe('vòng 24 S3 (cập nhật vòng 38): đích chạm 44px và tương phản AA mẫu 3', () => {
  it('điều khiển giữ đích chạm tối thiểu 44px', () => {
    expect(tabs).toContain('min-h-[44px] min-w-[44px]');
    expect(link).toContain('min-h-[44px] w-full min-w-0');
    expect(detail).toContain('min-h-[44px] min-w-[44px]');
  });
  it('chữ mẫu 3/đỏ trạng thái đạt AA 4.5:1, viền/ring tiêu điểm đạt 3:1', () => {
    // Mẫu 3 một xanh phẳng #003087, không gradient tab (vòng 38 S4).
    expect(contrast('#ffffff', '#003087')).toBeGreaterThanOrEqual(4.5); // trắng/xanh tab chọn
    expect(contrast('#003087', '#ffffff')).toBeGreaterThanOrEqual(4.5); // xanh/trắng
    expect(contrast('#003087', '#f0f4f5')).toBeGreaterThanOrEqual(4.5); // xanh/nền xám
    expect(contrast('#4c6272', '#ffffff')).toBeGreaterThanOrEqual(4.5); // muted/trắng
    expect(contrast('#212b32', '#ffffff')).toBeGreaterThanOrEqual(4.5); // chữ/trắng
    expect(contrast('#212b32', '#f0f4f5')).toBeGreaterThanOrEqual(4.5); // chữ/nền xám
    expect(contrast('#991b1b', '#fef2f2')).toBeGreaterThanOrEqual(4.5); // red-800/red-50 khóa
    expect(contrast('#003087', '#ffffff')).toBeGreaterThanOrEqual(3); // viền focus
    expect(contrast('#003087', '#f0f4f5')).toBeGreaterThanOrEqual(3); // ring mẫu 3
  });
  it('không file nào dùng tabIndex dương', () => {
    for (const src of all) expect(src).not.toMatch(/tabIndex=\{[1-9]/);
  });
});
