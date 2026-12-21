import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PharmacyDeptSchema, requirePharmacyDeptRows, typedRows } from '@/lib/pds-api';

// dot-2294 (partial-fix246, verify286): đóng residual ưu tiên 1
// web-pds queryPharmacyDepartments `data ?? []` theo spec .NET
// trực tiếp:
// - PharmacyDepartmentController.cs:174-182:
//   resp.data = SelectEmpowermentYfbmByYp(req.ypId, req.organizeId);
//   resp.code = SUCCESS (trong CommonExecute — lỗi/auth/validate
//   đi nhánh FAIL ApiControllerBase.cs:54-91).
// - SysPharmacyDepartmentDmnService.cs:27,44:
//   List<SysPharmacyDepartmentVEntity> qua FindList(sql, param);
//   DmnServiceBase.cs:90-94 → SqlSugar Ado.SqlQuery<T>
//   (Shims/DbShims.cs:25-28) — luôn List, 0 dòng là [] thật
//   (thuốc chưa ủy quyền dược nào / ypId không tồn tại).
// Không nhánh SUCCESS+Data null rỗng thật (khác Stock/query
// yplist rỗng → data null, dot-2291 giữ fallback). Envelope
// BusResultSchema bọc data .nullable().optional() nên guard ở
// caller là bắt buộc; [] thật giữ nguyên, không siết field-level.
describe('dot-2294 web-pds pharmacy-departments nullable fail-closed (partial-fix246)', () => {
  it('guard: [] thật + dòng đúng spec qua nguyên, null/thiếu ném lỗi tường minh', () => {
    expect(requirePharmacyDeptRows([])).toEqual([]);
    const rows = [{
      yfbmId: 1, yfbmmc: 'Nha thuoc', yfbmCode: '00000018',
      OrganizeId: 'org-1', mzzybz: '3', yjbmjb: 1, ksCode: '01', zt: '1',
    }];
    expect(requirePharmacyDeptRows(rows)).toBe(rows);
    for (const bad of [null, undefined]) {
      expect(() => requirePharmacyDeptRows(bad)).toThrow(
        'Dữ liệu bộ phận nhà thuốc trả về không đúng định dạng',
      );
    }
  });

  it('schema rows: []/dòng thật qua, {}/all-null fail dot-2302, rác fail', () => {
    const schema = typedRows(PharmacyDeptSchema);
    expect(schema.parse([])).toEqual([]);
    expect(schema.parse([{
      yfbmId: 1, yfbmmc: 'Nha thuoc', yfbmCode: '00000018',
      OrganizeId: 'org-1', mzzybz: '1', yjbmjb: 1, ksCode: '01', zt: '1',
    }])).toHaveLength(1);
    // dot-2302 field-level: {}/all-null fail-closed.
    expect(schema.safeParse([{ yfbmId: null, yfbmmc: null }]).success).toBe(false);
    expect(schema.safeParse([{}]).success).toBe(false);
    for (const bad of [
      null, undefined, {}, 'x', 5, true,
      [null], [5], ['x'], [[]],
      [{
        yfbmId: 1, yfbmmc: 'Nha thuoc', yfbmCode: '00000018',
        OrganizeId: 'org-1', mzzybz: '1', yjbmjb: 1, ksCode: '01', zt: '1',
      }, null],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('source-lock: caller dùng guard, không còn data ?? [], Stock giữ fallback null thật', () => {
    const pds = readFileSync(join(process.cwd(), 'src/lib/pds-api.ts'), 'utf8');
    expect(pds).toContain('return requirePharmacyDeptRows(data);');
    expect(pds).toContain('post<PharmacyDept[] | null>(');
    expect(pds).not.toContain('return data ?? [];');
    // data null toàn phần của Stock/query là rỗng thật theo spec
    // (DrugStorageApp.cs:170, dot-2291) — không siết lây.
    expect(pds).toContain('return data?.drugStockInfos ?? [];');
  });
});
