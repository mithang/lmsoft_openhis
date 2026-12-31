import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 27 slice S2 web-base-web — premium ocean họ nhóm chi tiết
 * chỉ đọc (DetailGroups, trang chi tiết thuốc + hạng mục thu phí).
 * Quy trình: Planning → Review → Development → Testing → Review
 * → Publishing (chỉ commit branch, không merge/push). Thiết kế
 * senior tự duyệt ghi ở docs/round27-s2-premium.md: họ này chưa
 * có slice premium riêng vòng 13–26, tránh các họ đã nâng.
 * Không đổi API, nghiệp vụ, route, data-testid; không POST mới.
 */
const src = readFileSync('src/components/DetailGroups.tsx', 'utf8');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 27 S2 nhóm chi tiết mẫu 3 (cập nhật vòng 36 S1)', () => {
  it('thẻ trắng viền xám mẫu 3, dòng phân loại + tiêu đề + đếm mục chữ thường', () => {
    expect(src).not.toContain('gradient');
    // Vòng 78 S2 cập nhật stale: hộp rỗng DetailGroups rounded-none → rounded-sm.
    expect(src).toContain('rounded-sm border border-[#d8dde0] bg-white p-4 shadow-none sm:p-5');
    expect(src).toContain('Chi tiết · Chỉ đọc');
    expect(src).toContain(
      'text-xl font-extrabold tracking-tight text-[#212b32]',
    );
    expect(src).toContain(
      "{g.rows.length.toLocaleString('vi-VN')} mục thông tin",
    );
    expect(src).toContain('tabular-nums');
    expect(src).toContain('border-l-4 border-l-[#003087] pl-3');
  });

  it('dòng thông tin là khung trắng viền xám mẫu 3', () => {
    expect(src).toContain(
      'flex min-h-[44px] min-w-0 flex-col justify-start gap-0.5 rounded-sm border border-[#d8dde0] bg-white px-3 py-2 text-left shadow-none',
    );
    expect(src).toContain('text-[#4c6272]');
    expect(src).toContain('text-[#212b32]');
  });

  it('trạng thái rỗng trắng vạch trái một xanh căn trái (vòng 61 S2), giữ nguyên câu chữ trung thực', () => {
    expect(src).toContain(
      'rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white',
    );
    expect(src).not.toContain('border-dashed');
    expect(src).toContain('Chưa có thông tin chi tiết để hiển thị.');
    expect(src).toContain('Nhóm này chưa có thông tin chi tiết.');
    expect(src).toContain("r.value.trim() === '' || r.value.trim() === '—'");
  });
});

describe('vòng 27 S2 không đổi nghiệp vụ, đích chạm và tương phản AA', () => {
  it('giữ nguyên testid, nhãn truy cập, khóa React, không POST mới', () => {
    expect(src).toContain('data-testid="detail-groups"');
    expect(src).toContain('data-testid="detail-groups-empty"');
    expect(src).toContain('aria-labelledby={`detail-group-title-${uid}-${gi}`}');
    expect(src).toContain('id={`detail-group-title-${uid}-${gi}`}');
    expect(src).toContain('key={`${g.title}-${gi}`}');
    expect(src).toContain('key={`${r.label}-${ri}`}');
    expect(src).not.toMatch(/method:\s*'(POST|PUT|PATCH|DELETE)'/);
    expect(src).not.toContain('fetch(');
    expect(src).not.toMatch(/\b(teal|emerald|amber|indigo|violet|purple|fuchsia|slate)-[0-9]/);
    // Vòng 61 S2: hộp rỗng bỏ nền xám, về trắng mẫu 3.
    expect(src).not.toContain('bg-[#f0f4f5]');
    expect(src).not.toContain('var(--his-ocean-');
  });

  it('huy hiệu và thẻ dòng tối thiểu 44px (chỉ đọc, không phần tử tương tác)', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(src).not.toMatch(/min-h-\[(2[0-9]|3[0-9]|4[0-3])px\]/);
  });

  it('cặp chữ/nền mẫu 3 dùng trong nhóm chi tiết đạt AA ≥ 4.5:1', () => {
    expect(contrast('212B32', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('212B32', 'F0F4F5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('4C6272', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('4C6272', 'F0F4F5')).toBeGreaterThanOrEqual(4.5);
  });
});
