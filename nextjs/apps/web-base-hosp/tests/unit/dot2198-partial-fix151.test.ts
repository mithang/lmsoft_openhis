import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { baseApiTypedRows } from '@/lib/baseapi';
import {
  PatiAreaSchema,
  requireWardBedRows,
  WardDeptRelationSchema,
} from '@/lib/ward-bed';

// dot-2198 partial-fix151 (verify191) — web-base-hosp ward-bed
// .nullable() -> [] siết fail-closed, residual catalog/ward-bed.
// Spec .NET đối chiếu trực tiếp:
// - OrgServiceController.GetsysPatiAreaList (cs:91-98) +
//   GetsysWardDeptRelation (cs:155-162): OrganizeId trống -> FAIL
//   40004, Data mặc định null (ApiClient ném theo code != 10000);
//   còn lại SUCCESS, Data = List service trả.
// - SysWardDmnService.GetbqList (cs:17-21) qua GetByWhereWithAttr
//   -> SqlSugar ToListAsync (SugarRepository.cs:497-500);
//   GetWardbyDept (cs:29-45) qua GetListBySqlQuery -> SqlQueryAsync
//   (SugarRepository.cs:571-580). 0 dòng = [], không nhánh null.
// => SUCCESS Data=null/undefined/không-mảng là payload lệch spec.
// Trước dot-2198: baseApiTypedRows(...).nullable() + rows ?? []
// nuốt thành rỗng giả (BFF khu-benh/khu-theo-khoa 200 total=0).
// BusResultSchema bọc data .nullable().optional() nên cần thêm
// requireWardBedRows chặn SUCCESS+null lọt qua ApiClient.
describe('dot-2198 web-base-hosp ward-bed SUCCESS payload fail-closed (partial-fix151)', () => {
  // dot-2223: dòng khu đủ field bắt buộc bqId/organizeId/zt.
  const area = { bqId: 1, bqCode: '00000012', bqmc: 'Khu A', organizeId: 'org-1', py: null, zt: '1' };
  const relation = { ks: 'K01', ksmc: 'Khoa A', bq: '00000012', bqmc: 'Khu A' };

  it('schema typedRows không còn nullable: null/undefined/không-mảng bị chặn, []/dòng thật giữ', () => {
    // dot-2223: khai kiểu chung (PatiArea có field bắt buộc).
    const cases: Array<[Parameters<typeof baseApiTypedRows>[0], unknown]> = [
      [PatiAreaSchema, area],
      [WardDeptRelationSchema, relation],
    ];
    for (const [schema, row] of cases) {
      const rows = baseApiTypedRows(schema);
      expect(rows.safeParse(null).success).toBe(false);
      expect(rows.safeParse(undefined).success).toBe(false);
      expect(rows.safeParse({}).success).toBe(false);
      expect(rows.parse([])).toEqual([]);
      expect(rows.parse([row])).toEqual([row]);
      for (const bad of [[null], [5], ['x'], [[1]], [row, null]]) {
        expect(rows.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
      }
    }
  });

  it('requireWardBedRows: null/undefined/không-mảng throw tường minh (cả 2 endpoint)', () => {
    for (const bad of [null, undefined, {}, 'x', 0, true]) {
      expect(() => requireWardBedRows(bad as never, 'khu bệnh'), JSON.stringify(bad)).toThrow(
        /khu bệnh.*SUCCESS phải trả danh sách/,
      );
      expect(() => requireWardBedRows(bad as never, 'quan hệ khoa–khu'), JSON.stringify(bad)).toThrow(
        /quan hệ khoa–khu.*SUCCESS phải trả danh sách/,
      );
    }
  });

  it('rỗng thật [] và dòng thật giữ nguyên văn', () => {
    expect(requireWardBedRows([], 'khu bệnh')).toEqual([]);
    expect(requireWardBedRows([area], 'khu bệnh')).toEqual([area]);
    expect(requireWardBedRows([relation], 'quan hệ khoa–khu')).toEqual([relation]);
  });

  it('consumer ward-bed không còn .nullable()/rows ?? [] cho 2 endpoint', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/ward-bed.ts'), 'utf8');
    expect(src).not.toContain('baseApiTypedRows(PatiAreaSchema).nullable()');
    expect(src).not.toContain('baseApiTypedRows(WardDeptRelationSchema).nullable()');
    expect(src).not.toContain('return rows ?? [];');
    expect(src).toContain("requireWardBedRows(rows, 'khu bệnh')");
    expect(src).toContain("requireWardBedRows(rows, 'quan hệ khoa–khu')");
  });
});
