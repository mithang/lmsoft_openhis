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

describe('vòng 24 S2 thẻ liên hệ (cập nhật vòng 38 S4 — mẫu 3)', () => {
  it('trắng phẳng full màn hình, một xanh #003087, không gradient/token ocean', () => {
    // Vòng 37 đã chuyển FormulationUsageLink sang mẫu 3; vòng 38 S4
    // bỏ guard defect cũ, khóa hiện trạng mẫu 3 thay thế.
    expect(src).not.toContain('gradient');
    expect(src).not.toContain('var(--his-ocean-');
    expect(src).not.toContain('#073B5C');
    expect(src).not.toContain('#0A4D73');
    expect(src).toContain('w-full max-w-none bg-white text-[#1f2a33] shadow-none');
    expect(src).toContain('focus-visible:outline-[#003087]');
    // Câu giới thiệu nghiệp vụ cũ giữ nguyên.
    expect(src).toContain(
      'Chọn một dạng bào chế để xem các cách dùng liên hệ của nó. Liên hệ cách dùng mới ghi ở mục quản trị dạng bào chế bên dưới.',
    );
  });

  it('ô chọn dạng bào chế 44px, nhãn gắn mô tả đếm liên hệ', () => {
    expect(src).toContain('htmlFor="lien-he-jxcode"');
    expect(src).toContain('aria-describedby="lien-he-count"');
    expect(src).toContain('min-h-[44px] w-full min-w-0 rounded-sm border border-[#768692] bg-white');
  });
});

describe('vòng 24 S2 huy hiệu đếm và chip cách dùng', () => {
  it('số đếm liên hệ là dòng phẳng 44px, giữ nguyên câu đếm và aria-live', () => {
    expect(src).toContain('data-testid="lien-he-count"');
    expect(src).toContain('role="status" aria-live="polite"');
    expect(src).toContain(
      'mt-3 flex min-h-[44px] w-full max-w-none flex-wrap items-center text-sm font-medium text-[#1f2a33]',
    );
    expect(src).not.toContain('rounded-full');
    expect(src).toContain(
      'Dạng bào chế {selectedLabel} liên hệ {linkedLabels.length} cách dùng.',
    );
    // Ghi chú trạng thái ngừng dùng/lẫn vẫn hiện bằng chữ trong ngoặc.
    expect(src).toContain("{statusNote ? ` (${statusNote})` : ''}");
  });

  it('danh sách cách dùng có nhãn truy cập, nhãn giữ nguyên', () => {
    expect(src).toContain('data-testid="lien-he-codes"');
    expect(src).toContain(
      'aria-label={`Danh sách cách dùng liên hệ với dạng bào chế ${selectedLabel}`}',
    );
    expect(src).toContain('px-3 py-1 text-sm font-medium');
  });

  it('trạng thái rỗng giữ nguyên câu chữ và testid', () => {
    expect(
      (src.match(/data-testid="lien-he-empty"/g) ?? []).length,
    ).toBe(2);
    expect(src).toContain('data-testid="lien-he-empty" role="status"');
    expect(src).toContain('Chưa có dữ liệu liên hệ dạng bào chế – cách dùng.');
    expect(src).toContain('data-testid="lien-he-codes-empty"');
    expect(src).toContain('Dạng bào chế này chưa liên hệ cách dùng nào.');
  });
});

describe('vòng 24 S2 không đổi nghiệp vụ, đích chạm và tương phản AA', () => {
  it('giữ nguyên API đọc, testid, không POST mới, không màu ngoài mẫu 3', () => {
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

  it('ô chọn, chip và dòng đếm tối thiểu 44px, vòng tiêu điểm mẫu 3 rõ', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(src).toContain('focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#003087]');
    expect(src).toContain('focus:border-[#003087]');
  });

  it('cặp chữ/nền mẫu 3 dùng trong thẻ đạt AA ≥ 4.5:1', () => {
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'F0F4F5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('1F2A33', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('425466', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(4.5);
  });
});
