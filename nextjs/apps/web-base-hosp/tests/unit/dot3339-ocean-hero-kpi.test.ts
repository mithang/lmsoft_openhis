import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3339 (OCEAN hero/KPI/giường bệnh, web-base-hosp): hero +
 * KPI + WardBedClient chuyển sang xanh biển đậm #073B5C/#0A4D73
 * và trắng sạch, bỏ accent cầu vồng/teal/emerald, điềm đạm
 * nghiêm túc. Số KPI chữ trắng trên nền xanh biển đậm đục đạt
 * AA, pill/chip/badge nền trắng chữ xanh biển đậm — không
 * trắng-trên-trắng. Chỉ trình bày: giữ dữ liệu/chức năng/testid.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const hero = read('src/app/thanh-toan/ThanhToanHero.tsx');
const ward = read('src/components/WardBedClient.tsx');

function luminance(hex: string): number {
  const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const RAINBOW =
  /\b(?:bg|text|from|via|to|ring|border|shadow)-(?:teal|emerald|violet|fuchsia|purple|indigo|amber|orange|rose|cyan|sky)-\d/;
// WardBed giữ hổ phách/đỏ làm tín hiệu cảnh báo/lỗi, chỉ cấm accent trang trí.
const RAINBOW_WARD =
  /\b(?:bg|text|from|via|to|ring|border|shadow)-(?:teal|emerald|violet|fuchsia|purple|indigo|orange|rose|cyan|sky)-\d/;

describe('dot-3339 ocean hero/KPI', () => {
  it('hero mọi accent về xanh biển đậm #073B5C/#0A4D73, hết cầu vồng/teal/emerald', () => {
    expect(hero).not.toMatch(RAINBOW);
    expect(hero).toContain("hero: 'from-[#052A42] via-[#073B5C] to-[#0A4D73]");
    expect(hero).toContain("kpi: 'from-[#073B5C] via-[#0A4D73] to-[#0B5A85]'");
    // Tên khóa accent giữ nguyên để trang gọi không đổi.
    for (const accent of ['teal', 'cyan', 'indigo', 'violet', 'emerald', 'amber']) {
      expect(hero).toContain(`${accent}: {`);
    }
  });

  it('số KPI trắng trên nền xanh biển đậm đục đạt AA, không trắng-trên-trắng', () => {
    expect(hero).toContain('bg-[#073B5C] bg-gradient-to-br p-4 pt-5 text-right text-white');
    expect(hero).toContain('text-[22px] font-extrabold leading-snug tracking-tight text-white tabular-nums');
    for (const bg of ['073B5C', '0A4D73', '0B5A85', '0B567E', '08466B', '052A42']) {
      expect(contrast('ffffff', bg), bg).toBeGreaterThanOrEqual(4.5);
    }
    expect(hero).not.toContain('from-white/[0.18]');
  });

  it('pill/chip/badge trắng chữ xanh biển đậm đạt AA', () => {
    // Eyebrow + chip phạm vi + pill đếm chỉ số.
    expect(hero).toContain('rounded-full bg-white px-3 py-1');
    expect(hero).toContain("eyebrow: 'text-[#073B5C]'");
    expect(hero).toContain('bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#073B5C]');
    expect(hero).toContain('bg-white px-2.5 py-0.5 text-[12px] font-extrabold text-[#073B5C]');
    expect(hero).toContain("step: 'from-white to-[#EAF4FA] text-[#073B5C]'");
    for (const bg of ['ffffff', 'EAF4FA', 'DCEFF7', 'F4F9FC']) {
      expect(contrast('073B5C', bg), bg).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('giữ nguyên dữ liệu/chức năng hero: không nút/link/API giả', () => {
    expect(hero).toContain('data-testid="thanh-toan-hero"');
    expect(hero).toContain('data-testid="thanh-toan-kpi"');
    expect(hero).toContain('{highlights.length} chỉ số');
    expect(hero).not.toContain('<button');
    expect(hero).not.toContain('fetch(');
    expect(hero).not.toContain('href=');
  });
});

describe('dot-3339 ocean giường bệnh (WardBedClient)', () => {
  it('hết teal/emerald, dùng #073B5C/#0A4D73 + trắng sạch', () => {
    expect(ward).not.toMatch(RAINBOW_WARD);
    expect(ward).toContain('bg-[#073B5C] px-4 py-2 text-sm font-semibold text-white');
    expect(ward).toContain('bg-[#0A4D73] px-2.5 py-1 text-xs font-bold text-white');
    expect(ward).toContain('className="bg-[#073B5C] px-4 py-3 font-bold text-white"');
    expect(ward).toContain("'border-[#0A4D73] bg-[#DCEFF7] ring-2 ring-[#0A4D73]'");
  });

  it('mọi dòng chữ trắng có nền đậm tường minh cùng dòng, cặp màu AA', () => {
    const darkBg = /bg-(\[#073B5C\]|\[#0A4D73\]|red-700|amber-700)/;
    for (const line of ward.split('\n')) {
      if (line.includes('text-white')) expect(line).toMatch(darkBg);
    }
    expect(contrast('ffffff', '073B5C')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('ffffff', '0A4D73')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('073B5C', 'EAF4FA')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('020617', 'DCEFF7')).toBeGreaterThanOrEqual(4.5);
  });

  it('giữ nguyên API/testid/aria/chức năng giường bệnh', () => {
    for (const url of [
      '/api/danh-muc/khu-benh',
      '/api/danh-muc/khu-theo-khoa',
      '/api/noi-tru/benh-nhan',
    ]) {
      expect(ward).toContain(url);
    }
    for (const id of ['ward-bed-count', 'area-widgets', 'bed-grid', 'patient-summary', 'relations-table']) {
      expect(ward).toContain(`data-testid="${id}"`);
    }
    expect(ward).toContain('onClick={() => setSelectedZyh(cell.zyh)}');
    expect(ward).toContain('Đang có BN');
  });
});
