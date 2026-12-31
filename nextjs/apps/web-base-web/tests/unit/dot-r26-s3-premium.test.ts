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

describe('vòng 26 S3 panel dữ liệu khởi tạo mẫu 3 (cập nhật vòng 36 S1)', () => {
  it('thẻ trắng viền xám mẫu 3, eyebrow + tiêu đề phân cấp + phạm vi chữ thường', () => {
    expect(src).not.toContain('gradient');
    expect(src).toContain('rounded-sm border border-[#d8dde0] border-t-4 border-t-[#003087] bg-white shadow-none'); // vòng 66 S2: khung panel trắng vạch trên một xanh, bỏ dải tiêu đề xám
    expect(src).toContain('Từ điển · Dữ liệu khởi tạo');
    expect(src).toContain(
      'text-xl font-extrabold tracking-tight text-[#212b32]',
    );
    expect(src).toContain('Dữ liệu khởi tạo phía máy khách');
    expect(src).toContain('Chỉ đọc · Gồm mục vô hiệu');
    // Câu nghiệp vụ cũ giữ nguyên.
    expect(src).toContain(
      'Từ điển dùng chung và cơ sở cấp cao nhất như dữ liệu gốc nạp cho giao diện, gồm cả mục vô hiệu.',
    );
  });

  it('thẻ số liệu trắng viền xám, số vi-VN đều cột từ dữ liệu thật', () => {
    expect(src).toContain('min-h-[44px] rounded-sm border border-[#d8dde0] bg-white px-3 py-2.5');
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
      'inline-flex min-h-[44px] items-center text-sm font-semibold text-[#4c6272]',
    );
  });

  it('mục từ điển thành thẻ trắng, trạng thái rỗng viền liền (vòng 74 S2 bỏ viền đứt)', () => {
    expect(src).toContain(
      'overflow-hidden rounded-sm border border-[#d8dde0] bg-white shadow-none',
    );
    expect(src).toContain('rounded-sm border border-[#d8dde0] border-l-4 border-l-[#003087] bg-white');
    expect(src).not.toContain('border-dashed');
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
    expect(src).toContain('bg-[#003087]');
    expect(src).not.toContain('var(--his-ocean-');
  });

  it('nút và ô tìm tối thiểu 44px, tiêu điểm #003087 rõ', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(10);
    expect(src).toContain('focus-visible:outline-[#003087]');
    expect(src).not.toContain('min-h-[24px]');
  });

  it('cặp chữ/nền mẫu 3 dùng trong panel đạt AA ≥ 4.5:1', () => {
    expect(contrast('212B32', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('212B32', 'F0F4F5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('4C6272', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('4C6272', 'F0F4F5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(4.5);
  });
});
