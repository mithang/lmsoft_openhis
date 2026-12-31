import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3390 (slice 3/6 vòng 8 web-base-web), cập nhật vòng 36 S1
 * theo mẫu 3 đã chốt: thanh trên xanh biển đậm phẳng #003087, menu
 * ngang trắng, KHÔNG sidebar, trắng chủ đạo, nội dung full màn
 * hình không gom giữa, không gradient/thẻ nhiều màu. Khóa tương
 * phản AA của bảng màu mẫu 3, vòng focus #003087 trên mọi điều
 * hướng, thẻ KPI/biểu đồ trắng viền xám, mobile không tràn ngang;
 * logic dữ liệu/API giữ nguyên. Cập nhật vòng 51 S2: khóa thẻ chỉ
 * số theo chuỗi outline đặc 2px vòng 50 S3 (thay
 * `focus-visible:outline-none` chỉ kèm ring, tiêu điểm biến mất ở
 * forced-colors), kèm khóa âm chống quay lại chuỗi cũ.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const shell = read('src/components/Shell.tsx');
const home = read('src/app/page.tsx');
const chart = read('src/components/VisitNumChart.tsx');

function luminance(hex: string): number {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3390 tương phản AA bảng màu mẫu 3', () => {
  it('chữ trắng trên thanh trên #003087 và mục đang chọn đạt AA (≥4,5:1)', () => {
    expect(contrast('#FFFFFF', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#EAF4FA', '#003087')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#C2DCEC', '#003087')).toBeGreaterThanOrEqual(4.5);
  });

  it('chữ mẫu 3 trên nền trắng đạt AA', () => {
    expect(contrast('#003087', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#212B32', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#4C6272', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#4C6272', '#F0F4F5')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('dot-3390 Shell mẫu 3', () => {
  it('thanh trên #003087 phẳng, menu ngang trắng, không sidebar/gradient', () => {
    expect(shell).toContain('his-topbar w-full bg-[#003087] text-white');
    expect(shell).toContain('his-menubar sticky top-0 z-30 w-full bg-white');
    expect(shell).toContain("bg-[#003087] font-semibold text-white");
    expect(shell).toContain('shadow-[inset_0_-4px_0_#003087]');
    expect(shell).not.toContain('<aside');
    expect(shell).not.toContain('his-sidebar');
    expect(shell).not.toContain('bg-gradient');
  });

  it('mọi điều hướng có vòng focus nhìn rõ (menu ngang, mở/đóng, breadcrumb, thanh dưới)', () => {
    expect(shell.match(/focus-visible:ring-2/g)?.length).toBeGreaterThanOrEqual(4);
    expect(shell).toContain('focus-visible:ring-inset focus-visible:ring-white');
    expect(shell).toContain('focus-visible:ring-inset focus-visible:ring-[#003087]');
    expect(shell).toContain('min-h-[44px]');
    expect(shell).toContain('min-h-[56px]');
  });

  it('menu ngang sticky, nội dung full màn hình chặn tràn ngang trên điện thoại', () => {
    expect(shell).toContain('his-menubar sticky top-0 z-30 w-full bg-white');
    expect(shell).toContain('his-main w-full min-w-0 flex-1 overflow-x-clip');
    expect(shell).not.toContain('max-w-[1600px]');
    expect(shell).toContain('his-bottom-nav lg:hidden');
    expect(shell).toContain('aria-current={active ? \'page\' : undefined}');
  });
});

describe('dot-3390 trang chủ + biểu đồ mẫu 3', () => {
  it('đầu trang trắng vạch trên #003087 full màn hình, thẻ KPI trắng viền xám', () => {
    expect(home).not.toContain('his-home-hero');
    expect(home).toContain('mb-6 w-full max-w-none overflow-hidden rounded-sm border border-[#D0D7DE] border-t-4 border-t-[#003087] bg-white p-4 shadow-none');
    expect(home).not.toContain('gradient');
    expect(home).toContain('block h-full min-h-[44px] min-w-0 break-words rounded-sm border border-[#D0D7DE] border-t-2 border-t-[#003087] bg-white p-4 shadow-none');
    expect(home).toContain('hover:border-[#003087] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003087] focus-visible:ring-2 focus-visible:ring-[#003087] focus-visible:ring-offset-2');
    expect(home).not.toContain('focus-visible:outline-none');
    expect(home).toContain('<li key={k.label} className="min-w-0">');
  });

  it('các mục trang chủ thẻ trắng viền xám, đệm gọn trên điện thoại, không tràn', () => {
    expect(home.match(/mt-6 w-full min-w-0 max-w-none (?:scroll-mt-24 )?rounded-sm border border-\[#D0D7DE\] bg-white p-4 shadow-none sm:p-5/g)).toHaveLength(4);
    expect(home).not.toMatch(/className="[^"]*\bw-\[\d{3,}px\]/);
    expect(home).toContain('flex min-h-[44px] min-w-0 items-center gap-1.5 break-words rounded-sm px-2 py-1.5 text-sm font-medium text-[#003087]');
  });

  it('biểu đồ: ngoại trú #003087 nét liền, nội trú xám nét đứt, khung trắng cuộn trong khung', () => {
    expect(chart).toContain('stroke="#003087" strokeWidth="2.5"');
    expect(chart).toContain('stroke="#768692" strokeWidth="2.5" strokeDasharray="6 3"');
    expect(chart).toContain('overflow-x-auto rounded-sm border border-[#D0D7DE] bg-white p-2'); // vòng 84 S2: rounded-[2px] về rounded-sm
    expect(chart).toContain('role="region" aria-label="Biểu đồ số lượng người khám 12 tháng" tabIndex={0}');
    expect(chart).toContain('h-1.5 w-6 shrink-0 bg-[#003087]');
    expect(chart).toContain('border-t-[3px] border-dashed border-[#768692]');
    expect(chart).not.toContain('#d97706');
    expect(chart).not.toContain('amber-600');
  });

  it('giữ nguyên logic dữ liệu/API trang chủ, không thêm lời gọi mới', () => {
    for (const call of [
      'getMediUsageList()',
      'getDrugFormulationUsageList()',
      'getOrgList(operator)',
      'getDepartList(operator)',
      'getSysUserPage(1, 1, undefined, operator)',
      'getMenuList(operator)',
      'getRegAppList(operator)',
      'fetchVisitNum(operator)',
    ]) {
      expect(home).toContain(call);
    }
    // Chỉ xuất hiện 1 lần trong chú thích HARD-BAN, không có lời gọi thật.
    expect(home.match(/GetNewFieldUniqueValue/g)).toHaveLength(1);
    expect(shell).not.toMatch(/(^|[^a-zA-Z])fetch\(/);
  });
});
