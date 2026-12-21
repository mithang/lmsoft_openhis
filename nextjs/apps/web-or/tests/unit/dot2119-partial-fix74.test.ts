import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ChargeItemSchema, HisDoctorSchema, typedRows } from '@/lib/manage-api';

// dot-2119 (partial-fix74): spec .NET LISController
// BusResult<List<HisDoctorEntity>>, BaseDataController GetChargeItemPage
// BusResult<PageResponseRow<List<SysChargeItemVO>>> (rows).
describe('dot-2119 web-or typed rows guard ngoai BaseAPI (partial-fix74)', () => {
  it('HisDoctor/ChargeItem: loc dong rac, giu dong that + guard field cu', () => {
    expect(typedRows(HisDoctorSchema).parse([
      { RYDM: '000000', RYXM: 'Quan tri', RYLXDH: {} }, null, 5, 'x', [1],
      { RYDM: 2, RYXM: 'Bac si' },
    ])).toEqual([
      expect.objectContaining({ RYDM: '000000', RYLXDH: null }),
      expect.objectContaining({ RYDM: '2', RYXM: 'Bac si' }),
    ]);
    const pageRows = typedRows(ChargeItemSchema).nullable().optional();
    expect(pageRows.parse(null)).toBeNull();
    expect(pageRows.parse(undefined)).toBeUndefined();
    expect(pageRows.parse([{ sfxmCode: 'A1', dj: 1000 }, null, 'x']))
      .toEqual([expect.objectContaining({ sfxmCode: 'A1', dj: 1000 })]);
  });
  it('rong giu rong, khong phai mang / 0 dong hop le fail-closed', () => {
    for (const schema of [HisDoctorSchema, ChargeItemSchema]) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5]]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('manage-api khong con z.array strict da guard', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(src).not.toContain('z.array(HisDoctorSchema)');
    expect(src).not.toContain('z.array(rowSchema)');
  });
});
