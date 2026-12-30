import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 24 slice S2 web-base-web — premium ocean họ liên hệ dạng bào
 * chế – cách dùng (FormulationUsageLink, tab "Liên hệ cách dùng"
 * trang dạng bào chế thuốc). Quy trình: Planning → Review →
 * Development → Testing → Review → Publishing (chỉ commit branch,
 * không merge/push). Thiết kế senior tự duyệt ghi ở
 * docs/round24-s2-premium.md: họ này chưa có slice premium riêng
 * (vòng 18 S3 chỉ chạm 2 dòng token, vòng 15/17 sửa logic, vòng 19
 * S2 a11y), tránh SystemAppsClient/AppOrgAuthClient/
 * BaseDot160Tools đã làm và OrgsClient đã chết. Mẫu:
 * docs/ux-redesign-senior-approve.md mục 3.3/5/6.4 + thẻ vạch
 * gradient/huy hiệu vòng 20–23. Không đổi API, nghiệp vụ, route,
 * data-testid; không POST mới.
 */
const src = readFileSync(
  'src/app/du-lieu-co-ban/dang-bao-che/FormulationUsageLink.tsx',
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

describe('vòng 24 S2 thẻ liên hệ premium ocean', () => {
  it('thẻ trắng vạch gradient, eyebrow + tiêu đề phân cấp + huy hiệu phạm vi', () => {
    expect(src).toContain(
      'absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]',
    );
    expect(src).toContain('aria-labelledby="lien-he-heading"');
    expect(src).toContain('Dữ liệu cơ bản · Dược');
    expect(src).toContain(
      'text-xl font-extrabold tracking-tight text-[var(--his-ocean-deep)]',
    );
    expect(src).toContain('Liên hệ dạng bào chế – cách dùng');
    expect(src).toContain('Chỉ đọc · Theo dạng bào chế');
    // Câu giới thiệu nghiệp vụ cũ giữ nguyên.
    expect(src).toContain(
      'Chọn một dạng bào chế để xem các cách dùng liên hệ của nó. Liên hệ cách dùng mới ghi ở mục quản trị dạng bào chế bên dưới.',
    );
  });

  it('vùng chọn thành panel xanh rất nhạt, huy hiệu tổng số từ dữ liệu thật', () => {
    expect(src).toContain(
      'rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-3 sm:p-4',
    );
    expect(src).toContain(
      "Tổng số {jxOptions.length.toLocaleString('vi-VN')} dạng bào chế",
    );
    expect(src).toContain('tabular-nums');
  });
});

describe('vòng 24 S2 huy hiệu đếm và chip cách dùng', () => {
  it('số đếm liên hệ là huy hiệu vạch trái, giữ nguyên câu đếm và aria-live', () => {
    expect(src).toContain('data-testid="lien-he-count"');
    expect(src).toContain('role="status" aria-live="polite"');
    expect(src).toContain(
      'border-l-4 border-l-[var(--his-ocean-primary)] bg-[var(--his-ocean-tint)]',
    );
    expect(src).toContain(
      'Dạng bào chế {selectedLabel} liên hệ {linkedLabels.length} cách dùng.',
    );
    // Ghi chú trạng thái ngừng dùng/lẫn vẫn hiện bằng chữ trong ngoặc.
    expect(src).toContain('({statusNote})');
  });

  it('chip cách dùng điểm nhấn trang trí aria-hidden, nhãn giữ nguyên', () => {
    expect(src).toContain('data-testid="lien-he-codes"');
    expect(src).toContain(
      'aria-label={`Danh sách cách dùng liên hệ với dạng bào chế ${selectedLabel}`}',
    );
    expect(src).toContain(
      '<span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />',
    );
    expect(src).toContain('px-3 py-1 text-sm font-medium');
  });

  it('trạng thái rỗng viền đứt ocean, giữ nguyên câu chữ và testid', () => {
    expect(
      (src.match(/border border-dashed border-\[var\(--his-ocean-border\)\]/g) ?? [])
        .length,
    ).toBe(3);
    expect(src).toContain('data-testid="lien-he-empty" role="status"');
    expect(src).toContain('Chưa có dữ liệu liên hệ dạng bào chế – cách dùng.');
    expect(src).toContain('data-testid="lien-he-codes-empty"');
    expect(src).toContain('Dạng bào chế này chưa liên hệ cách dùng nào.');
  });
});

describe('vòng 24 S2 không đổi nghiệp vụ, đích chạm và tương phản AA', () => {
  it('giữ nguyên API đọc, testid, không POST mới, không màu ngoài ocean', () => {
    expect(src).toContain("fetch('/api/drug-formulations'");
    expect(src).not.toMatch(/method:\s*'(POST|PUT|PATCH|DELETE)'/);
    for (const id of [
      'lien-he-error',
      'lien-he-loading',
      'lien-he-empty',
      'lien-he-jxcode',
      'lien-he-count',
      'lien-he-codes',
      'lien-he-codes-empty',
    ]) {
      expect(src).toContain(`data-testid="${id}"`);
    }
    expect(src).not.toMatch(/\b(teal|emerald|amber|indigo|violet|purple|fuchsia)-[0-9]/);
  });

  it('ô chọn, chip và huy hiệu tối thiểu 44px, vòng tiêu điểm ocean rõ', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(6);
    expect(src).toContain('focus-visible:outline-[var(--his-ocean-primary)]');
    expect(src).toContain('ring-[var(--his-ocean-accent)]');
  });

  it('cặp chữ/nền ocean dùng trong thẻ đạt AA ≥ 4.5:1', () => {
    // deep trên trắng/tint, header trên tint/trắng, chữ phụ trên
    // trắng/nền trang, trắng trên primary (điểm nhấn chip).
    expect(contrast('073B5C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('073B5C', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A4D73', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A4D73', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('476274', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('476274', 'F4F9FC')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '0A5C8C')).toBeGreaterThanOrEqual(4.5);
  });
});
