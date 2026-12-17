import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const read = (p: string) => readFileSync(join(apps, p), 'utf8');

describe('dot-291 định dạng ngày/tiền/trạng thái', () => {
  it('ngày vào/ra viện Base HOSP + ngày đăng ký CIS qua formatCellValue', () => {
    const ward = read('web-base-hosp/src/components/WardBedClient.tsx');
    expect(ward).toContain("formatCellValue(selectedPatient.ryrq, 'ryrq')");
    expect(ward).toContain("formatCellValue(selectedPatient.cyrq, 'cyrq')");
    expect(ward).not.toContain('2024-10-24');
    const cis = read('web-cis/src/components/OutpRegSearch.tsx');
    expect(cis).toContain("formatCellValue(r.ghrq, 'ghrq')");
    expect(cis).not.toContain('kh: {r.kh}');
    expect(cis).not.toContain('mã: {r.ghzt}');
  });

  it('trạng thái zt hiện nhãn tiếng Việt, không mã thô; số thập phân MRMS dấu phẩy', () => {
    for (const app of readdirSync(apps).filter((a) => a.startsWith('web-'))) {
      const walk = (d: string): string[] =>
        readdirSync(d, { withFileTypes: true }).flatMap((e) =>
          e.isDirectory() ? walk(join(d, e.name)) : e.name.endsWith('.tsx') ? [join(d, e.name)] : [],
        );
      for (const f of walk(join(apps, app, 'src'))) {
        const s = readFileSync(f, 'utf8');
        expect(s, f).not.toContain('(zt=${');
        expect(s, f).not.toContain('`zt=${r.zt');
        expect(s, f).not.toContain('.toFixed(');
      }
    }
    expect(read('web-mrms/src/components/MrmsParity.tsx')).toContain('formatNumber(Math.round(g.avgDays * 10) / 10)');
    expect(read('web-sett/src/app/nguoi-dung/UsersClient.tsx')).toContain("'Đang dùng'");
  });
});
