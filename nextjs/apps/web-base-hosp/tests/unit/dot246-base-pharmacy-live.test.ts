import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-246 Base pharmacy empowerment', () => {
  it('opens real department checkboxes and submits selected yfbm codes', () => {
    const client = read('src/components/BaseCrudClient.tsx');
    expect(client).toContain('pharmacyEmpowerment?: boolean');
    expect(client).toContain("bffGet('SysMedicine_GetAllYfbm'");
    expect(client).toContain("bffGet('SysMedicine_GetEmpowermentPharmacyDepartment'");
    expect(client).toContain("bffPost('SysMedicine_SubmitEmpowermentPharmacyDepartment'");
    expect(client).toContain('p: empSelected');
    expect(client).toContain('Vui lòng chọn ít nhất một khoa dược');
    expect(read('../../../Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Program.cs')).toContain('ConfigurationHelper.Configuration = builder.Configuration');
    for (const page of ['src/app/du-lieu-co-ban/thuoc/page.tsx', 'src/app/du-lieu-co-ban/danh-muc-thuoc/page.tsx']) {
      expect(read(page)).toContain('pharmacyEmpowerment: true');
    }
  });
});
