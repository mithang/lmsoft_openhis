import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-3330 (FIX PREMIUM KPI hero giường bệnh, web-checker FAIL):
 * panel "Chỉ số cấu hình" ở màn thanh-toan/giuong-benh hiện 3 ô
 * trắng trống, chữ trắng-trên-trắng. Thẻ KPI nằm trong
 * ThanhToanHero (ngoài WardBedClient): lớp dùng chung `.his-kpi`
 * trong globals.css đặt bg-white, gradient kính trắng mờ cũ phủ
 * lên nền trắng thành ô trắng đục. Sửa: gradient đậm đục theo
 * accent + nền khóa bg-slate-950, số/nhãn trắng tường minh, badge
 * số thứ tự gradient sáng chữ đậm, pill đếm trắng chữ slate-950.
 * Chỉ trình bày: giữ nguyên highlights/dữ liệu/API/chức năng.
 */
const appRoot = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const hero = read('src/app/thanh-toan/ThanhToanHero.tsx');
const globals = read('src/app/globals.css');
const bedPage = read('src/app/thanh-toan/giuong-benh/page.tsx');

function luminance(hex: string): number {
  const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('dot-3330 KPI hero giường bệnh hết trắng-trên-trắng', () => {
  it('nguyên nhân được khóa: .his-kpi nền trắng nên KPI không dùng gradient trắng mờ', () => {
    // Lớp dùng chung vẫn đặt bg-white cho .his-kpi (globals.css) —
    // vì vậy thẻ KPI hero tuyệt đối không được dùng gradient kính
    // trắng trong suốt phủ lên nó nữa.
    expect(globals).toMatch(/\.his-kpi \{\s*@apply[^}]*bg-white/);
    expect(hero).not.toContain('from-white/[0.18]');
    expect(hero).not.toContain('to-white/[0.06]');
    expect(hero).not.toContain('hover:bg-white/15');
  });

  it('thẻ KPI gradient đậm đục theo accent + nền khóa slate-950', () => {
    expect(hero).toContain('data-testid="thanh-toan-kpi"');
    expect(hero).toContain(
      'bg-slate-950 bg-gradient-to-br p-4 pt-5 text-right text-white',
    );
    expect(hero).toContain('${a.kpi}');
    for (const kpi of [
      "kpi: 'from-[#042f2e] via-teal-900 to-[#0b5563]'",
      "kpi: 'from-[#082f49] via-sky-900 to-cyan-900'",
      "kpi: 'from-[#1e1b4b] via-indigo-900 to-violet-900'",
      "kpi: 'from-[#2e1065] via-purple-900 to-fuchsia-900'",
      "kpi: 'from-[#022c22] via-emerald-900 to-teal-900'",
      "kpi: 'from-[#451a03] via-amber-900 to-orange-900'",
    ]) {
      expect(hero).toContain(kpi);
    }
  });

  it('số + nhãn trắng tường minh, badge/pill tương phản rõ, có biểu tượng panel', () => {
    expect(hero).toContain('Chỉ số cấu hình');
    expect(hero).toContain('M3 3v18h18');
    expect(hero).toContain(
      'pl-10 text-right text-[22px] font-extrabold leading-snug tracking-tight text-white tabular-nums',
    );
    expect(hero).toContain(
      'border-t border-white/25 pt-1.5 text-right text-[13px] font-medium leading-snug text-white',
    );
    // Badge số thứ tự: gradient sáng (a.step) đi cùng chữ đậm *-950.
    expect(hero).toContain('rounded-full bg-gradient-to-br px-1.5');
    expect(hero).toContain('${a.step}');
    expect(hero).toContain("String(hi + 1).padStart(2, '0')");
    // Pill đếm chỉ số: nền trắng đục, chữ slate-950.
    expect(hero).toContain(
      'rounded-full bg-white px-2.5 py-0.5 text-[12px] font-extrabold text-slate-950',
    );
    expect(hero).toContain('{highlights.length} chỉ số');
  });

  it('mọi cặp màu KPI đạt AA >= 4.5 (điểm sáng nhất của gradient)', () => {
    // Chữ trắng trên điểm sáng nhất (to-*) của từng gradient KPI.
    for (const lightest of [
      '0b5563', // teal
      '164e63', // cyan-900
      '4c1d95', // violet-900
      '701a75', // fuchsia-900
      '134e4a', // teal-900 (emerald)
      '7c2d12', // orange-900 (amber)
      '020617', // slate-950 nền khóa
    ]) {
      expect(contrast('ffffff', lightest), lightest).toBeGreaterThanOrEqual(4.5);
    }
    // Chữ đậm *-950 trên điểm tối nhất của badge gradient sáng.
    for (const [fg, bg] of [
      ['042f2e', '22d3ee'],
      ['082f49', '22d3ee'],
      ['1e1b4b', 'a78bfa'],
      ['2e1065', 'e879f9'],
      ['022c22', '2dd4bf'],
      ['451a03', 'fb923c'],
      ['020617', 'ffffff'], // pill đếm
    ]) {
      expect(contrast(fg, bg), `${fg}/${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('giữ nguyên dữ liệu giường bệnh + chức năng, hero không nút/API giả', () => {
    for (const keep of [
      "{ value: '17 trường', label: 'Trường trên lưới và biểu mẫu của màn hình' }",
      "{ value: '6 trường bắt buộc', label: 'Thông tin phải nhập khi tạo hoặc sửa' }",
      "{ value: 'Mã/Tên', label: 'Phạm vi tìm kiếm trên lưới dữ liệu' }",
      '<WardBedClient />',
      "listAction: 'SysWardBed_GetGridJson'",
    ]) {
      expect(bedPage).toContain(keep);
    }
    expect(hero).not.toContain('<button');
    expect(hero).not.toContain('fetch(');
    expect(hero).not.toContain('href=');
    expect(hero).toContain('data-testid="thanh-toan-hero"');
    expect(hero).toContain('aria-label="Thông tin cấu hình màn hình"');
  });
});
