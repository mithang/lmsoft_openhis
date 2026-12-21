import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MedicineSchema, requireMedicineRows, typedRows } from '@/lib/pds-api';

// dot-2295 (partial-fix247, verify287): đóng residual
// getMedicineList web-pds SUCCESS+Data null đội lốt mảng theo
// spec .NET trực tiếp:
// - BaseDataController.cs:52-65: BusResult<List<SysMedicineVVO>>,
//   itemData null → FAIL, SUCCESS chỉ khi Data = itemData
//   non-null (thiếu OrganizeId cũng FAIL).
// - SysMedicineService.cs:20,41: GetByWhereWithAttr (zt="1")
//   rồi Adapt<List<SysMedicineVVO>> — 0 thuốc là [] thật.
// Không nhánh SUCCESS+Data null rỗng thật. Envelope
// BusResultSchema bọc data .nullable().optional() nên guard ở
// loader là bắt buộc: trước đây null đội lốt Medicine[], caller
// .filter/.map/.find ném TypeError → 502 không tường minh và
// null bị cache 60s. [] thật giữ nguyên, không siết field-level.
describe('dot-2295 web-pds getMedicineList nullable fail-closed (partial-fix247)', () => {
  it('guard: [] thật + dòng đúng spec qua nguyên, null/thiếu ném lỗi tường minh', () => {
    expect(requireMedicineRows([])).toEqual([]);
    const rows = [{
      ypId: 980, ypCode: '00001904-1', ypmc: 'Aspirin', py: 'asplcrp',
      zxdw: 'vien', lsj: 1, djdw: 'hop', bzs: 1, bzdw: 'hop',
      zt: '1', ybbz: '1', dlCode: '01', zfxz: '1', zfbl: 0,
    }];
    expect(requireMedicineRows(rows)).toBe(rows);
    for (const bad of [null, undefined]) {
      expect(() => requireMedicineRows(bad)).toThrow(
        'Dữ liệu danh mục thuốc trả về không đúng định dạng',
      );
    }
  });

  it('schema rows: []/dòng thật qua, {}/all-null fail dot-2302, rác fail', () => {
    const schema = typedRows(MedicineSchema);
    expect(schema.parse([])).toEqual([]);
    expect(schema.parse([{
      ypId: 980, ypCode: '00001904-1', ypmc: 'Aspirin', py: 'asplcrp',
      zxdw: 'vien', lsj: 1, djdw: 'hop', bzs: 1, bzdw: 'hop',
      zt: '1', ybbz: '1', dlCode: '01', zfxz: '1', zfbl: 0,
    }])).toHaveLength(1);
    // dot-2302 field-level: {}/all-null fail-closed.
    expect(schema.safeParse([{ ypId: null, ypCode: null, ypmc: null }]).success).toBe(false);
    expect(schema.safeParse([{}]).success).toBe(false);
    for (const bad of [
      null, undefined, {}, 'x', 5, true,
      [null], [5], ['x'], [[]],
      [{
        ypId: 980, ypCode: '00001904-1', ypmc: 'Aspirin', py: 'asplcrp',
        zxdw: 'vien', lsj: 1, djdw: 'hop', bzs: 1, bzdw: 'hop',
        zt: '1', ybbz: '1', dlCode: '01', zfxz: '1', zfbl: 0,
      }, null],
    ]) {
      expect(schema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('source-lock: loader guard trước cache, các guard/fallback spec khác giữ nguyên', () => {
    const pds = readFileSync(join(process.cwd(), 'src/lib/pds-api.ts'), 'utf8');
    expect(pds).toContain('post<Medicine[] | null>(');
    expect(pds).toContain('return requireMedicineRows(data);');
    // Guard nằm trong loader của getCachedFullList: loader ném thì
    // getCachedFullList không set cache (chỉ set sau await loader).
    const loaderIdx = pds.indexOf("getCachedFullList(`medlist:${organizeId}`");
    const guardIdx = pds.indexOf('return requireMedicineRows(data);');
    expect(loaderIdx).toBeGreaterThan(-1);
    expect(guardIdx).toBeGreaterThan(loaderIdx);
    expect(pds).not.toContain('post<Medicine[]>(');
    // Không siết lây: Stock data null là rỗng thật (dot-2291),
    // pharmacy-departments guard dot-2294 giữ nguyên.
    expect(pds).toContain('return data?.drugStockInfos ?? [];');
    expect(pds).toContain('return requirePharmacyDeptRows(data);');
  });
});
