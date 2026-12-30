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

describe('vòng 27 S2 nhóm chi tiết premium ocean', () => {
  it('thẻ trắng vạch gradient, dòng phân loại + tiêu đề phân cấp + huy hiệu đếm mục', () => {
    expect(src).toContain(
      'absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]',
    );
    expect(src).toContain('Chi tiết · Chỉ đọc');
    expect(src).toContain(
      'text-xl font-extrabold tracking-tight text-[var(--his-ocean-deep)]',
    );
    expect(src).toContain(
      "{g.rows.length.toLocaleString('vi-VN')} mục thông tin",
    );
    expect(src).toContain('tabular-nums');
    expect(src).toContain(
      '<span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />',
    );
  });

  it('dòng thông tin thành thẻ nhỏ vạch trái trên panel xanh rất nhạt', () => {
    expect(src).toContain(
      'rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)]',
    );
    expect(src).toContain('border-l-4 border-l-[var(--his-ocean-accent)] bg-white');
    expect(src).toContain('hover:bg-[var(--his-ocean-tint)]');
    expect(src).toContain('text-[var(--his-ocean-text-muted)]');
    expect(src).toContain('text-[var(--his-ocean-text)]');
  });

  it('trạng thái rỗng viền đứt căn giữa, giữ nguyên câu chữ trung thực', () => {
    expect(src).toContain('border border-dashed border-[var(--his-ocean-border)]');
    expect(src).toContain('Chưa có thông tin chi tiết để hiển thị.');
    expect(src).toContain('Nhóm này chưa có thông tin chi tiết.');
    expect(src).toContain("r.value.trim() === '' ? '—' : r.value");
  });
});

describe('vòng 27 S2 không đổi nghiệp vụ, đích chạm và tương phản AA', () => {
  it('giữ nguyên testid, nhãn truy cập, khóa React, không POST mới', () => {
    expect(src).toContain('data-testid="detail-groups"');
    expect(src).toContain('data-testid="detail-groups-empty"');
    expect(src).toContain('aria-labelledby={`detail-group-title-${gi}`}');
    expect(src).toContain('id={`detail-group-title-${gi}`}');
    expect(src).toContain('key={`${g.title}-${gi}`}');
    expect(src).toContain('key={`${r.label}-${ri}`}');
    expect(src).not.toMatch(/method:\s*'(POST|PUT|PATCH|DELETE)'/);
    expect(src).not.toContain('fetch(');
    expect(src).not.toMatch(/\b(teal|emerald|amber|indigo|violet|purple|fuchsia|slate)-[0-9]/);
    expect(src).not.toContain('bg-[#');
  });

  it('huy hiệu và thẻ dòng tối thiểu 44px (chỉ đọc, không phần tử tương tác)', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(src).not.toMatch(/min-h-\[(2[0-9]|3[0-9]|4[0-3])px\]/);
  });

  it('cặp chữ/nền ocean dùng trong nhóm chi tiết đạt AA ≥ 4.5:1', () => {
    // deep/header/primary/chữ phụ trên trắng, nền trang và tint.
    expect(contrast('073B5C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('073B5C', 'F4F9FC')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A4D73', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A5C8C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('476274', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('476274', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('102A3C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('102A3C', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
  });
});
