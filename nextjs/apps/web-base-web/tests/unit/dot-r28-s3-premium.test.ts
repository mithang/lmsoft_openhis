import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 28 slice S3 web-base-web — premium ocean họ biểu đồ số
 * lượng người khám 12 tháng (VisitNumChart, trang chủ).
 * Quy trình: Planning → Review → Development → Testing → Review
 * → Publishing (chỉ commit branch, không merge/push). Thiết kế
 * senior tự duyệt ghi ở docs/round28-s3-premium.md: họ này chưa
 * có slice premium riêng vòng 13–27, tránh các họ đã nâng.
 * Không đổi API, nghiệp vụ, route, data-testid; không POST mới.
 */
const src = readFileSync('src/components/VisitNumChart.tsx', 'utf8');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 28 S3 biểu đồ người khám premium ocean', () => {
  it('dòng phân loại + huy hiệu phạm vi theo tài khoản đăng nhập', () => {
    expect(src).toContain('Thống kê · 12 tháng');
    expect(src).toContain('Theo tài khoản đăng nhập');
    expect(src).toContain(
      '<span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />',
    );
    expect(src).toContain(
      'rounded-full border border-[var(--his-ocean-border)] bg-[var(--his-ocean-tint)]',
    );
  });

  it('tổng ngoại trú/nội trú thành thẻ số liệu vạch gradient, số thật vi-VN', () => {
    expect(
      (src.match(/absolute inset-x-0 top-0 h-1 bg-\[image:var\(--his-gradient-primary\)\]/g) ?? [])
        .length,
    ).toBeGreaterThanOrEqual(2);
    expect(src).toContain('Tổng ngoại trú — nét liền');
    expect(src).toContain('Tổng nội trú — nét đứt');
    expect(src).toContain('{formatNumber(data.outpatientTotal)}');
    expect(src).toContain('{formatNumber(data.inpatientTotal)}');
    expect(src).toContain('text-2xl font-extrabold tabular-nums text-[var(--his-ocean-deep)]');
    expect(src).toContain('border-l-4 border-l-[var(--his-ocean-primary)] bg-white');
    expect(src).toContain('border-l-4 border-l-[var(--his-ocean-accent)] bg-white');
  });

  it('khung biểu đồ/bảng viền trên xanh nhấn, chú giải chip ghi rõ kiểu nét', () => {
    expect(
      (src.match(/border-t-4 border-t-\[var\(--his-ocean-accent\)\]/g) ?? []).length,
    ).toBeGreaterThanOrEqual(2);
    expect(src).toContain('Ngoại trú — nét liền');
    expect(src).toContain('Nội trú — nét đứt');
    expect(src).toContain('border-t-[3px] border-dashed border-[var(--his-ocean-accent)]');
  });
});

describe('vòng 28 S3 không đổi nghiệp vụ, đích chạm và tương phản AA', () => {
  it('giữ nguyên testid, nhãn truy cập, đường vẽ và nhánh lỗi không số 0 giả', () => {
    expect(src).toContain('data-testid="visit-num-chart"');
    expect(src).toContain('data-testid="visit-num-error"');
    expect(src).toContain('aria-label="Biểu đồ số lượng người khám 12 tháng"');
    expect(src).toContain('aria-label="Bảng số lượng người khám theo tháng"');
    expect(src).toContain(
      'ngoại trú tổng ${formatNumber(data.outpatientTotal)} người, nội trú tổng ${formatNumber(data.inpatientTotal)} người',
    );
    expect(src).toContain("stroke=\"#0A5C8C\"");
    expect(src).toContain("stroke=\"#1283C3\"");
    expect(src).toContain('strokeDasharray="6 3"');
    expect(src).not.toMatch(/method:\s*'(POST|PUT|PATCH|DELETE)'/);
    expect(src).not.toContain('fetch(');
    expect(src).not.toMatch(/\b(teal|emerald|amber|indigo|violet|purple|fuchsia|slate)-[0-9]/);
  });

  it('huy hiệu, thẻ số liệu và chip chú giải tối thiểu 44px', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(5);
    expect(src).not.toMatch(/min-h-\[(2[0-9]|3[0-9]|4[0-3])px\]/);
    expect(src).toContain('focus-visible:outline-[var(--his-ocean-primary)]');
  });

  it('cặp chữ/nền ocean dùng trong biểu đồ đạt AA ≥ 4.5:1', () => {
    // deep/header/primary/chữ phụ trên trắng, nền trang và tint.
    expect(contrast('073B5C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('073B5C', 'F4F9FC')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A4D73', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A4D73', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A5C8C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('476274', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('476274', 'F4F9FC')).toBeGreaterThanOrEqual(4.5);
  });
});
