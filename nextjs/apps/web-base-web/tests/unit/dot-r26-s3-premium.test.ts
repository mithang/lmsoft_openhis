import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Vòng 26 slice S3 web-base-web — premium ocean họ panel dữ liệu
 * khởi tạo phía máy khách (ClientsDataPanel, trang từ điển).
 * Quy trình: Planning → Review → Development → Testing → Review
 * → Publishing (chỉ commit branch, không merge/push). Thiết kế
 * senior tự duyệt ghi ở docs/round26-s3-premium.md: họ này chưa
 * có slice premium riêng vòng 13–25, tránh các họ đã nâng.
 * Không đổi API, nghiệp vụ, route, data-testid; không POST mới.
 */
const src = readFileSync('src/components/ClientsDataPanel.tsx', 'utf8');

function luminance(hex: string): number {
  const channels = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const contrast = (fg: string, bg: string) => {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

describe('vòng 26 S3 panel dữ liệu khởi tạo premium ocean', () => {
  it('thẻ trắng vạch gradient, eyebrow + tiêu đề phân cấp + huy hiệu phạm vi', () => {
    expect(src).toContain(
      'absolute inset-x-0 top-0 h-1 bg-[image:var(--his-gradient-primary)]',
    );
    expect(src).toContain('Từ điển · Dữ liệu khởi tạo');
    expect(src).toContain(
      'text-xl font-extrabold tracking-tight text-[var(--his-ocean-deep)]',
    );
    expect(src).toContain('Dữ liệu khởi tạo phía máy khách');
    expect(src).toContain('Chỉ đọc · Gồm mục vô hiệu');
    // Câu nghiệp vụ cũ giữ nguyên.
    expect(src).toContain(
      'Từ điển dùng chung và cơ sở cấp cao nhất như dữ liệu gốc nạp cho giao diện, gồm cả mục vô hiệu.',
    );
  });

  it('thẻ số liệu vạch trái, số vi-VN đều cột từ dữ liệu thật', () => {
    expect(src).toContain('border-l-4 border-l-[var(--his-ocean-primary)]');
    expect(src).toContain("Number(value).toLocaleString('vi-VN')");
    expect(src).toContain('tabular-nums');
    expect(src).toContain(
      "{data.topOrganize.length.toLocaleString('vi-VN')} cơ sở",
    );
    expect(src).toContain(
      "{entries.length.toLocaleString('vi-VN')} mục",
    );
  });

  it('huy hiệu trạng thái cơ sở bằng chữ theo dữ liệu thật', () => {
    expect(src).toContain('{statusLabel(org.zt)}');
    expect(src).toContain("if (zt === '1') return 'Hiệu lực';");
    expect(src).toContain("if (zt === '0') return 'Vô hiệu';");
    expect(src).toContain(
      '<span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[image:var(--his-gradient-primary)]" />',
    );
  });

  it('mục từ điển thành thẻ trắng, trạng thái rỗng viền đứt', () => {
    expect(src).toContain(
      'overflow-hidden rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-white',
    );
    expect(src).toContain('border border-dashed border-[var(--his-ocean-border)]');
    expect(src).toContain('Loại này chưa có mục nào.');
    expect(src).toContain('Chưa có cơ sở cấp cao nhất nào.');
  });
});

describe('vòng 26 S3 không đổi nghiệp vụ, đích chạm và tương phản AA', () => {
  it('giữ nguyên API đọc, testid, nhãn truy cập, không POST mới', () => {
    expect(src).toContain('/api/base?action=ClientsData_GetClientsDataJson');
    expect(src).not.toMatch(/method:\s*'(POST|PUT|PATCH|DELETE)'/);
    expect(src).toContain('data-testid="clients-data-panel"');
    expect(src).toContain('data-testid="clients-data-clear-search"');
    expect(src).toContain('aria-label="Dữ liệu khởi tạo phía máy khách"');
    expect(src).toContain('aria-label="Tải lại dữ liệu khởi tạo phía máy khách"');
    expect(src).toContain('aria-label="Bảng cơ sở cấp cao nhất"');
    expect(src).not.toMatch(/\b(teal|emerald|amber|indigo|violet|purple|fuchsia)-[0-9]/);
    expect(src).not.toContain('bg-[#');
  });

  it('huy hiệu, chip, nút và ô tìm tối thiểu 44px, tiêu điểm ocean rõ', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(10);
    expect(src).toContain('focus-visible:outline-[var(--his-ocean-primary)]');
    expect(src).not.toContain('min-h-[24px]');
  });

  it('cặp chữ/nền ocean dùng trong panel đạt AA ≥ 4.5:1', () => {
    // deep/header/chữ phụ trên trắng, nền trang và tint;
    // trắng trên primary (nút tải lại, chip mã).
    expect(contrast('073B5C', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('073B5C', 'F4F9FC')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('073B5C', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A4D73', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('0A4D73', 'EDF5FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('476274', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('476274', 'F4F9FC')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '0A5C8C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '0A4D73')).toBeGreaterThanOrEqual(4.5);
  });
});
