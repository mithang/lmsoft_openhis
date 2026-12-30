import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 25 slice S3 web-base-web — premium ocean họ panel bác sĩ
 * ngoại trú theo chức vụ (DutyDoctors, trang chức vụ). Quy trình:
 * Planning → Review → Development → Testing → Review →
 * Publishing (chỉ commit branch, không merge/push). Thiết kế
 * senior tự duyệt ghi ở docs/round25-s3-premium.md: họ này chưa
 * có slice premium riêng vòng 13–24 (vòng 18 S3 chỉ chạm 4 dòng
 * token, vòng 23 S3 là a11y tiêu điểm), tránh các họ đã nâng ở
 * vòng 13–24. Mẫu: docs/ux-redesign-senior-approve.md mục 3.3/5
 * + thẻ vạch gradient/huy hiệu vòng 20–24. Không đổi API,
 * nghiệp vụ, route, data-testid; không POST mới.
 */
const src = readFileSync(
  'src/app/du-lieu-co-ban/chuc-vu/DutyDoctors.tsx',
  'utf8',
);

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 25 S3 thẻ bác sĩ theo chức vụ premium ocean', () => {
  it('thẻ trắng vạch gradient, eyebrow + tiêu đề phân cấp + huy hiệu phạm vi', () => {
    expect(src).toContain(
      'absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]',
    );
    expect(src).toContain('aria-labelledby="duty-doctors-heading"');
    expect(src).toContain('Dữ liệu cơ bản · Nhân sự');
    expect(src).toContain(
      'text-xl font-extrabold tracking-tight text-[var(--his-ocean-deep)]',
    );
    expect(src).toContain('Chỉ đọc · Theo chức vụ');
    expect(src).toContain(
      'Danh sách chỉ đọc theo chức vụ đã chọn ở bảng trên.',
    );
    // Tiêu đề nghiệp vụ cũ và điểm tiêu điểm vòng 23 S3 giữ nguyên.
    expect(src).toContain(
      'Bác sĩ ngoại trú — chức vụ “{dutyName || \'chưa rõ tên chức vụ\'}”',
    );
    expect(src).toContain('ref={headingRef}');
    expect(src).toContain('tabIndex={-1}');
  });

  it('trạng thái rỗng viền đứt căn giữa, dòng nguồn thành chip điểm nhấn', () => {
    expect(src).toContain('data-testid="duty-doctors-empty"');
    expect(src).toContain(
      'border border-dashed border-[var(--his-ocean-border)]',
    );
    expect(src).toContain(
      'Chưa có bác sĩ ngoại trú nào cho chức vụ này',
    );
    expect(src).toContain(
      '<span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />',
    );
    expect(src).toContain('Nguồn: bác sĩ theo chức vụ từ hệ thống gốc.');
  });

  it('bảng trong panel xanh rất nhạt, số đếm huy hiệu vạch trái số vi-VN', () => {
    expect(src).toContain(
      'rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-2 sm:p-3',
    );
    expect(src).toContain('data-testid="duty-doctors-count"');
    expect(src).toContain('role="status" aria-live="polite"');
    expect(src).toContain(
      'border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)]',
    );
    expect(src).toContain(
      "Tổng số: {rows.length.toLocaleString('vi-VN')} bác sĩ.",
    );
    expect(src).toContain('tabular-nums');
  });
});

describe('vòng 25 S3 không đổi nghiệp vụ, đích chạm và tương phản AA', () => {
  it('giữ nguyên API đọc, testid, không POST mới, không màu ngoài ocean', () => {
    expect(src).toContain(
      'fetch(`/api/danh-muc/bac-si-theo-chuc-vu?dutyCode=${encodeURIComponent(dutyCode)}`',
    );
    expect(src).not.toMatch(/method:\s*'(POST|PUT|PATCH|DELETE)'/);
    for (const id of [
      'duty-doctors',
      'duty-doctors-error',
      'duty-doctors-loading',
      'duty-doctors-empty',
      'duty-doctors-table',
      'duty-doctors-count',
    ]) {
      expect(src).toContain(`data-testid="${id}"`);
    }
    expect(src).not.toMatch(/\b(teal|emerald|amber|indigo|violet|purple|fuchsia)-[0-9]/);
    expect(src).not.toContain('#1283C3');
    expect(src).not.toContain('#F4F9FC');
  });

  it('huy hiệu, chip và số đếm tối thiểu 44px, vòng tiêu điểm ocean rõ', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect(src).toContain(
      'focus-visible:outline-[var(--his-ocean-primary)]',
    );
  });

  it('cặp chữ/nền ocean dùng trong thẻ đạt AA ≥ 4.5:1', () => {
    // deep trên trắng/tint/nền trang, header trên tint/trắng,
    // chữ phụ trên trắng, trắng trên primary.
    expect(contrast('073B5C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('073B5C', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('073B5C', 'F4F9FC')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A4D73', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A4D73', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('476274', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '0A5C8C')).toBeGreaterThanOrEqual(4.5);
  });
});
