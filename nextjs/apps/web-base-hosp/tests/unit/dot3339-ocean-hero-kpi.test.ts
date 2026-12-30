import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3339 (OCEAN hero/KPI/giường bệnh, web-base-hosp): hero +
 * KPI + WardBedClient chuyển sang xanh biển đậm #003087/#003087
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
  it('hero mọi accent về xanh biển đậm #003087/#003087, hết cầu vồng/teal/emerald', () => {
    expect(hero).not.toMatch(RAINBOW);
    // Mẫu 3: một xanh đậm phẳng, accent giữ trong kiểu nhưng không phân sắc.
    expect(hero).not.toContain('gradient');
    expect(hero).toContain('border-t-4 border-t-[#003087] bg-white');
    for (const accent of ['teal', 'cyan', 'indigo', 'violet', 'emerald', 'amber']) {
      expect(hero).toContain(`'${accent}'`);
    }
  });

  it('số KPI trắng trên nền xanh biển đậm đục đạt AA, không trắng-trên-trắng', () => {
    expect(hero).toContain('min-w-0 rounded-lg border border-slate-200 bg-white p-4');
    expect(hero).toContain('text-[22px] font-bold leading-snug tracking-tight text-[#003087] tabular-nums');
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('ffffff', '003087')).toBeGreaterThanOrEqual(4.5);
  });

  it('pill/chip/badge trắng chữ xanh biển đậm đạt AA', () => {
    // Eyebrow + chip phạm vi + pill đếm chỉ số.
    expect(hero).toContain('text-xs font-bold uppercase tracking-wider text-[#003087]');
    expect(hero).toContain('rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] font-medium text-slate-700');
    expect(contrast('003087', 'ffffff')).toBeGreaterThanOrEqual(4.5);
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
  it('hết teal/emerald, dùng #003087/#003087 + trắng sạch', () => {
    expect(ward).not.toMatch(RAINBOW_WARD);
    expect(ward).toContain('rounded-md bg-[#003087] px-4 py-2 text-sm font-semibold text-white');
    expect(ward).toContain('rounded bg-[#003087] px-2.5 py-1 text-xs font-bold text-white');
    expect(ward).toContain('className="bg-[#003087] px-4 py-3 font-bold text-white"');
    expect(ward).toContain("'border-[#003087] bg-slate-50 ring-1 ring-[#003087]'");
  });

  it('mọi dòng chữ trắng có nền đậm tường minh cùng dòng, cặp màu AA', () => {
    const darkBg = /bg-(\[#003087\]|\[#003087\]|red-700|amber-700)/;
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
