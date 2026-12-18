import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const read = (p: string) => readFileSync(join(apps, p), 'utf8');

describe('dot-381 ngày/tiền/trạng thái', () => {
  it('CIS trạng thái nội trú có nhãn + ngày qua formatCellValue', () => {
    const a = read('web-cis/src/components/InpatientInfoSearch.tsx');
    expect(a).toContain("return 'Đã xuất viện (mã 3)'");
    expect(a).not.toContain("Trạng thái nội trú (mã)");
    expect(a).toContain("formatCellValue(row.birth, 'birth')");
    const b = read('web-cis/src/components/PatientRecord360Search.tsx');
    expect(b).toContain('zybzLabel(inpatient.data.zybz)');
    expect(b).not.toContain("Trạng thái nội trú (mã)");
  });
  it('Base Web phạm vi ngoại/nội trú có nhãn, không hiện mã thô', () => {
    expect(read('web-base-web/src/components/ChargeFeeBrowse.tsx')).toContain('mzzybzLabel(r.mzzybz)');
    expect(read('web-base-web/src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx')).toContain('mzzybzLabel(row.mzzybz)');
  });
});
