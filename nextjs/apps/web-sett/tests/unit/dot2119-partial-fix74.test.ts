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
// typedRows ChargeItem (manage-api) van loc lang = residual vong rieng.
// settapi tien/don GIU NGUYEN cho user/vendor, khong cham vong nay.
describe('dot-2119/2242 web-sett typed rows (partial-fix74/194)', () => {
  it('ChargeItem residual loc lang; admin-ops fail-closed, nullable giu null', () => {
    const pageRows = typedRows(ChargeItemSchema).nullable().optional();
    expect(pageRows.parse(null)).toBeNull();
    expect(pageRows.parse([{ sfxmCode: 'A1', dj: 1000 }, null, 'x']))
      .toEqual([expect.objectContaining({ sfxmCode: 'A1', dj: 1000 })]);
    for (const schema of [DepartmentSchema, PatiAreaSchema, WardDeptRelationSchema] as Array<Parameters<typeof baseApiTypedRows>[0]>) {
      const rows = baseApiTypedRows(schema).nullable();
      expect(rows.parse(null)).toBeNull();
      expect(rows.parse([{}])).toHaveLength(1);
      expect(rows.safeParse([{}, null]).success).toBe(false);
      expect(rows.safeParse([5]).success).toBe(false);
      expect(rows.parse([])).toEqual([]);
      expect(rows.safeParse([null, 5]).success).toBe(false);
      expect(rows.safeParse({}).success).toBe(false);
    }
    expect(baseApiTypedRows(DepartmentSchema).parse([
      { id: 'd1', code: 'KS01', name: {} },
    ])).toEqual([expect.objectContaining({ id: 'd1', code: 'KS01', name: null })]);
    expect(baseApiTypedRows(DepartmentSchema).safeParse([{ id: 'd1' }, null]).success).toBe(false);
  });
  it('manage-api residual giu loc, admin-ops qua baseApiTypedRows, settapi giu nguyen', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(manage).not.toContain('z.array(rowSchema)');
    const admin = readFileSync(join(process.cwd(), 'src/lib/admin-ops.ts'), 'utf8');
    for (const raw of [
      'z.array(DepartmentSchema)', 'z.array(PatiAreaSchema)',
      'z.array(WardDeptRelationSchema)',
    ]) expect(admin).not.toContain(raw);
    const settapi = readFileSync(join(process.cwd(), 'src/lib/settapi.ts'), 'utf8');
    expect(settapi).toContain('z.array(z.object({}).passthrough())');
  });
});
