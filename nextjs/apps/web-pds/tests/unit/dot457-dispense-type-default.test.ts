import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-457: default `type` của DispensingMedicineToKs (phát thuốc cho khoa) = 6.
 * Gốc: HandOutMedicineToks.cshtml hardcode par["type"] = 6 (nhà thuốc phát thuốc cho khoa);
 * EnumDanJuLX.keshifayao = 6 "Phát thuốc cho khoa", còn 1 = yaopinruku "Nhập kho thuốc".
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-457 default loại phát cho khoa', () => {
  it('cap-phat-khoa default type = 6, không phải 1', () => {
    const page = read('src/app/cap-phat-khoa/page.tsx');
    expect(page).toContain("{ name: 'type', label: 'Loại phát', type: 'number', defaultValue: '6' }");
    expect(page).not.toContain("{ name: 'type', label: 'Loại phát', type: 'number', defaultValue: '1' }");
  });
});
