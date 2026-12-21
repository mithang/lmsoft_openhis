import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DrugFormulationUsageRowsSchema,
  DrugUsageRowsSchema,
  SysDepartmentRowsSchema,
  SysOrgVoRowsSchema,
} from '@/lib/baseapi';

// dot-2288 (verify280 partial-fix240): baseApiTypedRows web-sso
// con loc dong rac lang cho drug/org/depart (dot-2118) — payload
// lech spec thanh danh sach thieu dong gia thanh cong o trang chu
// (Promise.allSettled page.tsx), route drug-usage/drug-formulations
// (502 khi nem) va probe connection-status. Spec .NET truc tiep
// (mau mobile dot-2286):
// - GetMediUsageList SystemController.cs:162-165 SUCCESS vo dieu
//   kien; DrugUsageDic SysMedicineService.cs:77-84 List tu
//   GetByWhereWithAttr (SugarRepository.cs:497-500 ToListAsync).
// - GetDrugFormulationUsageList SystemController.cs:174-177
//   SUCCESS vo dieu kien; SysMedicineService.cs:120-123
//   Adapt<List<DrugFormulationUsageVO>>.
// - OrgList OrgServiceController.cs:41-50 FAIL khi OrganizeId
//   trang (api-client nem theo code truoc schema), con lai
//   SUCCESS; GetOrganizeList SysOrgDmnService.cs:11-32
//   Adapt<List<SysOrgVo>> + OrganizeId=Id cs:28-31, khong null.
// - GetsysDepartList OrgServiceController.cs:75-82 FAIL/SUCCESS
//   nhu tren; GetList SysDepartmentDmnService.cs:22-25
//   FindAllWithAttr (SugarRepository.cs:466-468 ToListAsync).
// Khong endpoint nao co Data=null+SUCCESS (khac menu
// dot-2283/2287). Phan tu luon object entity/VO; DrugUsage
// yfId PK (DrugUsageEntity.cs:13-14)/yfCode/yfmc non-nullable
// (cs:18,22), SysDepartment id PK (SysDepartmentEntity.cs:15-16)
// thieu/sai kieu la lech spec. Field nullable that giu guard cu:
// SysOrgVo string? (SysOrgVo.cs:8-14), DrugFormulationUsageVO
// string? (DrugUsageExtendVO.cs:8-10), py/px nullable
// (DrugUsageEntity.cs:23,27). Khong siet field ngoai rowSchema.
describe('dot-2288 web-sso baseApiTypedRows strict (partial-fix240)', () => {
  it('payload dung spec pass nguyen output + guard nullable cu, rong that [] pass', () => {
    expect(DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: null, px: null, yplx: '1', zt: '1' },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: 1 },
    ])).toEqual([
      expect.objectContaining({ yfId: '1', py: null, px: null, yplx: '1' }),
      expect.objectContaining({ yfId: '3', px: -2, yplx: '1' }),
    ]);
    expect(DrugFormulationUsageRowsSchema.parse([
      { jxCode: '33', yfCode: '008', zt: '1' },
      { jxCode: null, yfCode: null, zt: null },
    ])).toHaveLength(2);
    expect(SysOrgVoRowsSchema.parse([
      { organizeId: 'o1', topOrganizeId: 'o1', name: 'Benh vien', parentId: null, code: null, gjjgdm: null, zt: '1' },
      {},
    ])).toHaveLength(2);
    // dot-2312: fixture khoa dung spec NOT NULL (name null/thieu
    // field la lech spec, khong con pass); nullable parentId null giu.
    // dot-2331 (partial-fix283): creatorCode/createTime NOT NULL
    // bat buoc du 20/20 field entity.
    expect(SysDepartmentRowsSchema.parse([
      { ...{ id: 'd1', code: 'KS01', name: 'Khoa noi', organizeId: 'o1', topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: true, creatorCode: '000000', createTime: '2024-03-28T15:11:22.477' }, parentId: null },
      { ...{ id: 'd1', code: 'KS01', name: 'Khoa noi', organizeId: 'o1', topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: true, creatorCode: '000000', createTime: '2024-03-28T15:11:22.477' }, id: 'd2', name: 'Khoa nhi', extra: 'giu' },
    ])).toEqual([
      expect.objectContaining({ id: 'd1', parentId: null }),
      expect.objectContaining({ id: 'd2', name: 'Khoa nhi', extra: 'giu' }),
    ]);
    for (const schema of [
      DrugUsageRowsSchema, DrugFormulationUsageRowsSchema,
      SysOrgVoRowsSchema, SysDepartmentRowsSchema,
    ]) {
      expect(schema.parse([])).toEqual([]);
    }
  });

  it('dong rac/null lech spec fail tuong minh thay loc lang (ke ca lan dong that)', () => {
    const goodDrug = { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc' };
    for (const bad of [null, 5, 'x', [1], true]) {
      expect(DrugUsageRowsSchema.safeParse([goodDrug, bad]).success, String(bad)).toBe(false);
      expect(DrugFormulationUsageRowsSchema.safeParse([{ jxCode: '33', yfCode: '008' }, bad]).success, String(bad)).toBe(false);
      expect(SysOrgVoRowsSchema.safeParse([{ organizeId: 'o1' }, bad]).success, String(bad)).toBe(false);
      expect(SysDepartmentRowsSchema.safeParse([{ id: 'd1', code: 'KS01', name: 'Khoa noi', organizeId: 'o1', topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: true, creatorCode: '000000', createTime: '2024-03-28T15:11:22.477' }, bad]).success, String(bad)).toBe(false);
    }
  });

  it('thieu/sai kieu field bat buoc fail: DrugUsage yfId/yfCode/yfmc, SysDepartment id', () => {
    for (const badRow of [
      { yfCode: '2', yfmc: 'Thieu id' },
      { yfId: 2, yfCode: '2', yfmc: 'Id so' },
      { yfId: '2', yfmc: 'Thieu code' },
      { yfId: '2', yfCode: '2' },
      { yfId: null, yfCode: '2', yfmc: 'Id null' },
      {},
    ]) {
      expect(DrugUsageRowsSchema.safeParse([
        { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc' }, badRow,
      ]).success).toBe(false);
    }
    for (const badRow of [{ name: 'Thieu id' }, { id: 2 }, { id: null }, {}]) {
      expect(SysDepartmentRowsSchema.safeParse([{ id: 'd1', code: 'KS01', name: 'Khoa noi', organizeId: 'o1', topOrganizeId: 'o1', zt: '1', mzzybz: 0, yjbz: true, creatorCode: '000000', createTime: '2024-03-28T15:11:22.477' }, badRow]).success).toBe(false);
    }
  });

  it('data null/thieu/khong mang kem SUCCESS fail-closed ca 4 schema (khong nhanh null spec)', () => {
    for (const schema of [
      DrugUsageRowsSchema, DrugFormulationUsageRowsSchema,
      SysOrgVoRowsSchema, SysDepartmentRowsSchema,
    ]) {
      for (const bad of [null, undefined, {}, 'x', 5]) {
        expect(schema.safeParse(bad).success, String(bad)).toBe(false);
      }
    }
  });

  it('source-lock: baseApiTypedRows strict z.array(rowSchema), khong loc lang', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain('return z.array(rowSchema);');
    expect(src).not.toContain('rows.flatMap');
    expect(src).not.toContain('Không có dòng dữ liệu hợp lệ');
    // Menu nullable->[] dot-2283/2287 giu nguyen, khong pha;
    // dot-2345 typed SysModuleRowSchema thay record long.
    expect(src).toContain('.array(SysModuleRowSchema)');
    expect(src).not.toContain('BaseApiRowsSchema.nullable()');
  });
});
