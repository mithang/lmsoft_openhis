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

describe('vòng 25 S3 thẻ bác sĩ theo chức vụ mẫu 3 (cập nhật vòng 38 S4)', () => {
  it('thẻ trắng phẳng full màn hình, eyebrow xanh + tiêu đề + phạm vi chữ', () => {
    expect(src).not.toContain('gradient');
    expect(src).not.toContain('var(--his-ocean-');
    expect(src).toContain(
      'mt-6 w-full min-w-0 max-w-none rounded-sm border border-[#d0d7de] bg-white p-4 text-[#1f2a33] shadow-none',
    );
    expect(src).toContain('text-sm font-bold uppercase tracking-[0.14em] text-[#003087]');
    expect(src).toContain('aria-labelledby="duty-doctors-heading"');
    expect(src).toContain('Dữ liệu cơ bản · Nhân sự');
    expect(src).toContain(
      'mt-1 break-words rounded-sm text-xl font-bold text-[#1f2a33]',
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

  it('trạng thái rỗng trắng viền xám căn trái hết ngang (vòng 72 S2 bỏ căn giữa), dòng nguồn chữ phụ phẳng', () => {
    expect(src).toContain('data-testid="duty-doctors-empty"');
    expect(src).toContain(
      'mt-4 flex min-h-[44px] w-full min-w-0 max-w-none items-center justify-start rounded-sm border border-[#d0d7de] border-l-4 border-l-[#003087] bg-white px-4 py-4 text-left',
    );
    expect(src).not.toContain('border-dashed');
    expect(src).toContain(
      'Chưa có bác sĩ ngoại trú nào cho chức vụ này',
    );
    expect(src).toContain(
      'className="mt-3 flex min-h-[44px] w-full min-w-0 max-w-none items-center break-words text-left text-sm font-medium text-[#425466]"',
    );
    expect(src).toContain('Nguồn: bác sĩ theo chức vụ từ hệ thống gốc.');
  });

  it('bảng trong khung trắng đầu bảng xám nhạt, số đếm phẳng số vi-VN', () => {
    expect(src).toContain(
      'mt-4 w-full min-w-0 max-w-none overflow-x-auto rounded-sm border border-[#d0d7de] bg-white p-2 shadow-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] sm:p-3',
    );
    expect(src).toContain('[&_thead_th]:!bg-[#f0f4f5]');
    expect(src).toContain('[&_thead_th]:![background-image:none]');
    expect(src).toContain('data-testid="duty-doctors-count"');
    expect(src).toContain('role="status" aria-live="polite"');
    expect(src).toContain(
      'mt-3 flex min-h-[44px] items-center text-sm font-semibold tabular-nums text-[#1f2a33]',
    );
    expect(src).toContain(
      "Tổng số: {rows.length.toLocaleString('vi-VN')} bác sĩ.",
    );
    expect(src).toContain('tabular-nums');
  });
});

describe('vòng 25 S3 không đổi nghiệp vụ, đích chạm và tương phản AA', () => {
  it('giữ nguyên API đọc, testid, không POST mới, không màu ngoài mẫu 3', () => {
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

  it('phạm vi, trạng thái và số đếm tối thiểu 44px, vòng tiêu điểm mẫu 3 rõ', () => {
    expect((src.match(/min-h-\[44px\]/g) ?? []).length).toBeGreaterThanOrEqual(4);
    expect(src).toContain(
      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087]',
    );
  });

  it('cặp chữ/nền mẫu 3 dùng trong thẻ đạt AA ≥ 4.5:1', () => {
    expect(contrast('003087', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('003087', 'F0F4F5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('1F2A33', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('1F2A33', 'F0F4F5')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('425466', 'FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('FFFFFF', '003087')).toBeGreaterThanOrEqual(4.5);
  });
});
