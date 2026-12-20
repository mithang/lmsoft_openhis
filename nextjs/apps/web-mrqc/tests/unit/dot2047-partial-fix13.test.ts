import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
describe('dot-2047 partial-fix13 MRQC', () => {
  it('fmt/text object/bool khong con [object Object]/true tho', () => {
    for (const f of ['BllxTree','TinNhanClient','ChamDiemClient','HangMucClient','StaffByDuty','PatientSearch','DonXinClient','SsoAdminGrids']) {
      const s = read(`src/components/${f}.tsx`);
      // dot-2057: thống nhất '—' thay JSON thô/Có-Không sai nhãn.
      expect(s, f).not.toContain('JSON.stringify(v)');
      expect(s, f).toContain("typeof v === 'boolean' || typeof v === 'object') return '—'");
    }
  });
  it('placeholder dung … thay ...', () => {
    expect(read('src/app/page.tsx')).toContain('mã tra nhanh…"');
    expect(read('src/components/PatientSearch.tsx')).toContain('số giường…"');
  });
});
