import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-225: mzzybz (ChargeCategory/Form) và crkbz (SysMedicineStorageIOMode/Form) là select gốc. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-225 select cố định Base Web', () => {
  it('mzzybz/crkbz là select required có option rỗng như gốc', () => {
    expect(read('src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx')).toContain("name: 'mzzybz', label: 'Cờ ngoại trú/nội trú', type: 'select', required: true");
    const t = read('src/app/du-lieu-co-ban/phuong-thuc-nhap-xuat/page.tsx');
    expect(t).toContain("name: 'crkbz', label: 'Cờ xuất/nhập kho', type: 'select', required: true");
    expect(t).toContain("{ value: '0', label: 'Nhập kho' }");
    expect(read('src/components/BaseCrudClient.tsx')).toContain('f.defaultValue ??');
  });
});
