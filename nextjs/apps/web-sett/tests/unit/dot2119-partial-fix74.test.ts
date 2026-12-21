import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ChargeItemSchema, typedRows } from '@/lib/manage-api';
import {
  DepartmentSchema, PatiAreaSchema, WardDeptRelationSchema,
} from '@/lib/admin-ops';
import { baseApiTypedRows } from '@/lib/baseapi';

// dot-2119 (partial-fix74): spec .NET BaseDataController GetChargeItemPage
// PageResponseRow<List<SysChargeItemVO>> (rows); OrgServiceController
// List<SysDepartmentEntity/SysWardVEntity/SysDepartmentWardRelationVO>.
// dot-2242: phan admin-ops qua baseApiTypedRows da dao fail-closed;
// dot-2249 (partial-fix201): dao tiep typedRows ChargeItem
// (manage-api) fail-closed (spec GetChargeItemPage o test dot2249).
// settapi tien/don GIU NGUYEN cho user/vendor, khong cham vong nay.
describe('dot-2119/2242/2249 web-sett typed rows (partial-fix74/194/201)', () => {
  it('ChargeItem fail-closed (dot-2249); admin-ops fail-closed (nullable da dong dot-2293)', () => {
    const pageRows = typedRows(ChargeItemSchema).nullable().optional();
    expect(pageRows.parse(null)).toBeNull();
    expect(pageRows.parse(undefined)).toBeUndefined();
    // dot-2298: fixture du [Required] (field-level strict).
    const goodCharge = {
      sfxmId: 1, sfxmCode: 'A1', sfxmmc: 'Phi', sfdlCode: '01', py: 'P',
      dj: 1000, zfbl: 0, zfxz: '0', mzzybz: '0', sfbz: '1',
    };
    expect(pageRows.parse([goodCharge]))
      .toEqual([expect.objectContaining({ sfxmCode: 'A1', dj: 1000 })]);
    for (const junk of [null, 5, 'x', [1], true]) {
      expect(pageRows.safeParse([goodCharge, junk]).success).toBe(false);
    }
    // dot-2298: {} fail-closed (field-level da siet), [{}, null] fail.
    expect(pageRows.safeParse([{}]).success).toBe(false);
    expect(pageRows.safeParse([{}, null]).success).toBe(false);
    expect(pageRows.parse([])).toEqual([]);
    for (const schema of [DepartmentSchema, PatiAreaSchema, WardDeptRelationSchema] as Array<Parameters<typeof baseApiTypedRows>[0]>) {
      const rows = baseApiTypedRows(schema).nullable();
      expect(rows.parse(null)).toBeNull();
      // dot-2301: field-level strict — dong {} fail-closed.
      expect(rows.safeParse([{}]).success).toBe(false);
      expect(rows.safeParse([{}, null]).success).toBe(false);
      expect(rows.safeParse([5]).success).toBe(false);
      expect(rows.parse([])).toEqual([]);
      expect(rows.safeParse([null, 5]).success).toBe(false);
      expect(rows.safeParse({}).success).toBe(false);
    }
    // dot-2301: name object / thieu field bat buoc fail-closed.
    expect(baseApiTypedRows(DepartmentSchema).safeParse([
      { id: 'd1', code: 'KS01', name: {} },
    ]).success).toBe(false);
    expect(baseApiTypedRows(DepartmentSchema).safeParse([{ id: 'd1' }, null]).success).toBe(false);
  });
  it('manage-api typedRows strict (dot-2249), admin-ops qua baseApiTypedRows, settapi giu nguyen', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(manage).toContain('return z.array(rowSchema);');
    expect(manage).not.toContain('z.array(z.unknown())');
    expect(manage).not.toContain('typedRows<z.output<T>>(rowSchema).nullable()'); // dot-2293
    const admin = readFileSync(join(process.cwd(), 'src/lib/admin-ops.ts'), 'utf8');
    for (const raw of [
      'z.array(DepartmentSchema)', 'z.array(PatiAreaSchema)',
      'z.array(WardDeptRelationSchema)',
    ]) expect(admin).not.toContain(raw);
    const settapi = readFileSync(join(process.cwd(), 'src/lib/settapi.ts'), 'utf8');
    expect(settapi).toContain('z.array(z.object({}).passthrough())');
  });
});
