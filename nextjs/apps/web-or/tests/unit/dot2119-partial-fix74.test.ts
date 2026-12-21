import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ChargeItemSchema, HisDoctorSchema, typedRows } from '@/lib/manage-api';

// dot-2119 (partial-fix74) đã đảo ở dot-2218 (partial-fix170):
// spec .NET LISController HisDoctorQuery
// BusResult<List<HisDoctorEntity>>, BaseDataController
// GetChargeItemPage BusResult<PageResponseRow<List<SysChargeItemVO>>>
// (rows) — dòng null/số/chuỗi/mảng lồng là payload lệch spec,
// fail-closed thay vì lọc lặng thành danh sách thiếu dòng. Rỗng
// thật [] và rows null/undefined (PageResponseRow.rows là T?)
// giữ nguyên, field nullable hợp lệ giữ null.
describe('dot-2119 web-or typed rows guard ngoai BaseAPI (partial-fix74, dao dot-2218)', () => {
  it('HisDoctor/ChargeItem: dong that + nullable hop le giu nguyen, dong rac fail-closed', () => {
    expect(typedRows(HisDoctorSchema).parse([
      { RYDM: '000000', RYXM: 'Quan tri', RYLXDH: null },
      { RYDM: '2', RYXM: 'Bac si', RYLXDH: null },
    ])).toEqual([
      expect.objectContaining({ RYDM: '000000', RYLXDH: null }),
      expect.objectContaining({ RYDM: '2', RYXM: 'Bac si' }),
    ]);
    for (const badRow of [null, 5, 'x', [1], true]) {
      expect(
        typedRows(HisDoctorSchema).safeParse([{ RYDM: '000000' }, badRow]).success,
        String(badRow),
      ).toBe(false);
      expect(
        typedRows(ChargeItemSchema).safeParse([{ sfxmId: 1, sfxmCode: 'A1', sfxmmc: 'Phi', sfdlCode: '01', py: 'P', dj: 1000, zfbl: 0, zfxz: '0', mzzybz: '0', sfbz: '1' }, badRow]).success,
        String(badRow),
      ).toBe(false);
    }
    const pageRows = typedRows(ChargeItemSchema).nullable().optional();
    expect(pageRows.parse(null)).toBeNull();
    expect(pageRows.parse(undefined)).toBeUndefined();
    expect(pageRows.parse([{ sfxmId: 1, sfxmCode: 'A1', sfxmmc: 'Phi', sfdlCode: '01', py: 'P', dj: 1000, zfbl: 0, zfxz: '0', mzzybz: '0', sfbz: '1', ybdm: null, gg: null, sccj: null, dllx: null }]))
      .toEqual([expect.objectContaining({ sfxmCode: 'A1', dj: 1000, ybdm: null })]);
    expect(pageRows.safeParse([{ sfxmId: 1, sfxmCode: 'A1', sfxmmc: 'Phi', sfdlCode: '01', py: 'P', dj: 1000, zfbl: 0, zfxz: '0', mzzybz: '0', sfbz: '1' }, null]).success).toBe(false);
  });
  it('rong giu rong, khong phai mang / toan dong rac fail-closed', () => {
    for (const schema of [HisDoctorSchema, ChargeItemSchema]) {
      const rows = typedRows(schema);
      expect(rows.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5, [null, 5]]) {
        expect(rows.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });
  it('manage-api khong con loc lang dong rac', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(src).not.toContain('rows.flatMap(');
    expect(src).toContain('return z.array(rowSchema);');
  });
});
