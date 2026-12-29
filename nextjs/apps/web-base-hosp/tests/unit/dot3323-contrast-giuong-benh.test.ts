import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3323 (PREMIUM contrast giường bệnh, web-base-hosp): sửa chữ
 * trắng-trên-trắng ở màn thanh-toan/giuong-benh — số giường, badge
 * trạng thái, header bảng, pill đếm, thẻ khu khóa màu tường minh
 * đậm/AA ngay trong WardBedClient, không sửa globals.css/Shell.
 * dot-3339 OCEAN: teal -> xanh biển đậm #073B5C/#0A4D73/trắng sạch.
 * Chỉ trình bày: dữ liệu/API/id/data-testid/aria giữ nguyên,
 * tiếng Việt có dấu.
 */
const appRoot = join(__dirname, '..', '..');
const src = readFileSync(join(appRoot, 'src/components/WardBedClient.tsx'), 'utf8');

function luminance(hex: string): number {
  const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3323 contrast giường bệnh', () => {
  it('số giường lớn đậm slate-950 trên nền sáng, ô giường khóa chữ đậm', () => {
    expect(src).toContain(
      'className="block text-xl font-extrabold tracking-tight text-slate-950">Giường {cell.cw}',
    );
    expect(src).toContain('text-left text-slate-900 shadow-sm');
    expect(src).toContain("'border-[#0A4D73] bg-[#DCEFF7] ring-2 ring-[#0A4D73]'");
    expect(src).toContain("'border-[#BFE0F0] bg-gradient-to-br from-white to-[#F4F9FC] hover:border-[#0A4D73]'");
  });

  it('badge Đang có BN nền #0A4D73 chữ trắng, không còn badge nhạt cũ', () => {
    expect(src).toContain('data-bed-status="occupied"');
    expect(src).toContain('rounded-full bg-[#0A4D73] px-2.5 py-1 text-xs font-bold text-white');
    expect(src).toContain('Đang có BN');
    expect(src).not.toContain('bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-800');
    expect(src).not.toMatch(/bg-teal-|border-teal-|text-teal-|ring-teal-/);
    // Chú thích 5 trạng thái: có dữ liệu #0A4D73/trắng, chưa có slate-200/slate-900.
    expect(src).toContain("'bg-[#0A4D73] text-white ring-[#073B5C]/30'");
    expect(src).toContain("'bg-slate-200 text-slate-900 ring-slate-400/60'");
  });

  it('header bảng + pill đếm + mã khu + tab active: nền đậm đi cùng chữ trắng', () => {
    expect(src).toContain('className="bg-[#073B5C] px-4 py-3 font-bold text-white">Mã khoa');
    expect(src).toContain('rounded-full bg-[#073B5C] px-4 py-2 text-sm font-semibold text-white');
    expect(src).toContain('rounded-md bg-[#073B5C] px-2 py-0.5 font-mono text-xs font-bold text-white');
    expect(src).toContain("'bg-[#073B5C] text-white shadow-md ring-1 ring-[#052A42]/30'");
    expect(src).toContain('border-l-4 border-[#0A4D73] pl-3 text-lg font-bold tracking-tight text-slate-950');
  });

  it('mọi dòng chữ trắng đều có nền đậm tường minh cùng dòng (không trắng-trên-trắng)', () => {
    const darkBg = /bg-(\[#073B5C\]|\[#0A4D73\]|red-700|amber-700)/;
    for (const line of src.split('\n')) {
      if (line.includes('text-white')) expect(line).toMatch(darkBg);
    }
    // Chữ phụ trên nền sáng không nhạt hơn slate-700.
    expect(src).not.toContain('text-slate-500');
    expect(src).not.toContain('text-slate-600');
  });

  it('cặp màu chính đạt tương phản AA (>= 4.5)', () => {
    expect(contrast('ffffff', '0A4D73')).toBeGreaterThanOrEqual(4.5); // badge ocean
    expect(contrast('ffffff', '073B5C')).toBeGreaterThanOrEqual(4.5); // header/pill ocean đậm
    expect(contrast('020617', 'ffffff')).toBeGreaterThanOrEqual(4.5); // số giường slate-950
    expect(contrast('0f172a', 'e2e8f0')).toBeGreaterThanOrEqual(4.5); // badge chưa có dữ liệu
  });

  it('giữ nguyên API/testid/aria/chức năng', () => {
    for (const url of [
      '/api/danh-muc/khu-benh',
      '/api/danh-muc/khu-theo-khoa',
      '/api/noi-tru/benh-nhan',
    ]) {
      expect(src).toContain(url);
    }
    for (const id of [
      'ward-bed-count',
      'area-widgets',
      'tab-giuong',
      'tab-cho-xep',
      'bed-grid',
      'patient-summary',
      'relations-table',
      'blocked-write-panel',
    ]) {
      expect(src).toContain(`data-testid="${id}"`);
    }
    expect(src).toContain('aria-pressed={selectedZyh === cell.zyh}');
    expect(src).toContain('onClick={() => setSelectedZyh(cell.zyh)}');
  });
});
