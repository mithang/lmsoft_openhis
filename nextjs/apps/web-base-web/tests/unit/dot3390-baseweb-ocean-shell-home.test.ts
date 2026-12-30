import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3390 (slice 3/6 vòng 8 web-base-web): premium ocean cho
 * Shell/sidebar/banner + trang chủ/biểu đồ. Khóa tương phản AA của
 * bảng màu ocean (#073B5C/#0A4D73/#0A5C8C/#1283C3 + trắng sạch),
 * vòng focus ocean trên mọi điều hướng, thẻ KPI/biểu đồ trắng viền
 * xanh nhạt, mobile không tràn ngang; logic dữ liệu/API giữ nguyên.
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

describe('dot-3390 tương phản AA bảng màu ocean', () => {
  it('chữ trắng trên sidebar ocean đậm và mục đang chọn đạt AA (≥4,5:1)', () => {
    expect(contrast('#FFFFFF', '#073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#FFFFFF', '#0A4D73')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#FFFFFF', '#0A5C8C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#EAF4FA', '#073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#9CCFE8', '#073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#C2DCEC', '#0A4D73')).toBeGreaterThanOrEqual(4.5);
  });

  it('chữ ocean trên nền trắng sạch đạt AA; #1283C3 chỉ nhấn/vạch, không làm chữ nhỏ', () => {
    expect(contrast('#073B5C', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#0A5C8C', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#476274', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#476274', '#F4F9FC')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('dot-3390 Shell premium ocean', () => {
  it('sidebar tự mang gradient ocean đậm chữ trắng, mục chọn #0A5C8C + vạch #1283C3', () => {
    expect(shell).toContain('bg-gradient-to-b from-[#073B5C] to-[#0A4D73] text-white');
    expect(shell).toContain("bg-[#0A5C8C] font-semibold text-white shadow-[inset_4px_0_0_#1283C3]");
    expect(shell).toContain('text-[#EAF4FA] hover:bg-white/10 hover:text-white');
  });

  it('mọi điều hướng có vòng focus nhìn rõ (sidebar, mở/đóng, breadcrumb, thanh dưới)', () => {
    expect(shell.match(/focus-visible:ring-2/g)?.length).toBeGreaterThanOrEqual(4);
    expect(shell).toContain('focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#073B5C]');
    expect(shell).toContain('focus-visible:ring-inset focus-visible:ring-[#1283C3]');
    expect(shell).toContain('min-h-[44px]');
    expect(shell).toContain('min-h-[56px]');
  });

  it('banner gọn sticky, nội dung chính chặn tràn ngang trên điện thoại', () => {
    expect(shell).toContain('his-topbar sticky top-0 z-30 flex min-h-[56px]');
    expect(shell).toContain('min-w-0 max-w-[1600px] flex-1 overflow-x-clip');
    expect(shell).toContain('his-bottom-nav lg:hidden');
    expect(shell).toContain('aria-current={active ? \'page\' : undefined}');
  });
});

describe('dot-3390 trang chủ + biểu đồ premium ocean', () => {
  it('hero ocean, thẻ KPI trắng viền xanh nhạt, hover/focus ocean', () => {
    expect(home).toContain('bg-gradient-to-br from-[#073B5C] to-[#0A4D73]');
    expect(home).toContain('border border-[#D7E6EF] bg-white p-4 shadow-sm transition hover:border-[#1283C3]');
    expect(home).toContain('focus-visible:ring-[#1283C3] focus-visible:ring-offset-2');
    expect(home).toContain('<li key={k.label} className="min-w-0">');
  });

  it('các mục trang chủ thẻ trắng viền xanh nhạt, đệm gọn trên điện thoại, không tràn', () => {
    expect(home.match(/rounded-2xl border border-\[#D7E6EF\] bg-white p-4 shadow-sm sm:p-5/g)).toHaveLength(4);
    expect(home).not.toMatch(/className="[^"]*\bw-\[\d{3,}px\]/);
    expect(home).toContain('min-h-[44px] min-w-0 flex-1 rounded-lg border border-[#A9C6D8]');
  });

  it('biểu đồ: hai đường ocean phân biệt bằng nét đứt, khung trắng/xanh nhạt cuộn trong khung', () => {
    expect(chart).toContain('stroke="#0A5C8C" strokeWidth="2.5"');
    expect(chart).toContain('stroke="#1283C3" strokeWidth="2.5" strokeDasharray="6 3"');
    // dot-3417: khung/chú giải dùng token ocean, vùng cuộn focus được.
    expect(chart).toContain('overflow-x-auto rounded-[var(--his-radius-md)] border border-[var(--his-ocean-border)] bg-[var(--his-ocean-bg)] p-2');
    expect(chart).toContain('role="region" aria-label="Biểu đồ số lượng người khám 12 tháng" tabIndex={0}');
    expect(chart).toContain('rounded-full bg-[var(--his-ocean-primary)]'); // vòng 28 S3: mẫu nét liền trong thẻ/chip chú giải
    expect(chart).toContain('border-dashed border-[var(--his-ocean-accent)]'); // vòng 28 S3: mẫu nét đứt ocean trong thẻ/chip chú giải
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
