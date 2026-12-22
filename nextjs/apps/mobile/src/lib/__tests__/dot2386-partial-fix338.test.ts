import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  BaseApiMenuRowsSchema,
  DrugFormulationUsageRowsSchema,
  DrugUsageRowsSchema,
  SysDepartmentRowsSchema,
  SysOrgVoRowsSchema,
  SysUserVORowsSchema,
} from '../base-api';

// dot-2386 (verify383 partial-fix338): residual mobile — export
// record long BaseApiRowsSchema khong con caller production.
// Doi chieu spec .NET truc tiep HIS.BaseAPI + caller rieng
// mobile (khong copy mu portal khac): ca 7 duong
// postBaseChecked trong src/lib/base-api.ts da dung schema
// typed rieng theo tung endpoint —
// CheckPwd BusResult<SysUserVEntity> (LoginController.cs:31)
// -> SysUserVSchema; GetMediUsageList
// BusResult<List<DrugUsageEntity>> (SystemController.cs:162)
// -> DrugUsageRowsSchema; GetDrugFormulationUsageList
// BusResult<List<DrugFormulationUsageVO>> (cs:174) ->
// DrugFormulationUsageRowsSchema; GetMenuList
// BusResult<List<SysModuleVO>> Data=null+SUCCESS la rong that
// (cs:45-52) -> BaseApiMenuRowsSchema typed SysModuleRowSchema
// (dot-2335, caller cuoi cung cua record long da bo); OrgList
// BusResult<List<SysOrgVo>> (OrgServiceController.cs:41) ->
// SysOrgVoRowsSchema (dot-2334); GetsysDepartList
// BusResult<List<SysDepartmentEntity>> (cs:75) ->
// SysDepartmentRowsSchema (dot-2334); GetSysUserPage
// BusResult<PageResponseRow<List<SysUserVO>>>
// (SysUserController.cs:28) -> SysUserSvcPageSchema(0, 5)
// (dot-2284). git grep BaseApiRowsSchema tren mobile: chi con
// dinh nghia + comment o base-api.ts va 2 test cu tu dung
// (dot2115/dot2286) — khong app/src nao import. Giu export
// chet la be mat tai su dung record long (dong {} lot) cho
// caller tuong lai; go han nhu web-sample dot-2383/web-or
// dot-2349, semantics 7 duong typed giu nguyen.
function prodFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (name === '__tests__') return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? prodFiles(path) : [path];
  });
}

describe('dot-2386 mobile go dead export record long (partial-fix338)', () => {
  it('khong con BaseApiRowsSchema/record long o bat ky file production nao', () => {
    const files = [
      ...prodFiles(join(process.cwd(), 'src')),
      ...prodFiles(join(process.cwd(), 'app')),
    ];
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const src = readFileSync(file, 'utf8');
      expect(src).not.toContain('BaseApiRowsSchema');
      expect(src).not.toContain('z.record(z.string(), z.unknown())');
    }
  });

  it('ca 7 duong postBaseChecked khoa schema typed rieng theo endpoint', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/base-api.ts'), 'utf8');
    for (const call of [
      "'/api/login/CheckPwd', envelope(parsed), SysUserVSchema",
      "'/api/system/GetMediUsageList', envelope(req), DrugUsageRowsSchema",
      "'/api/system/GetDrugFormulationUsageList',",
      'DrugFormulationUsageRowsSchema,',
      "'/api/system/GetMenuList',",
      'BaseApiMenuRowsSchema,',
      "'/api/organize/OrgList', envelope(''), SysOrgVoRowsSchema",
      "'/api/organize/GetsysDepartList',",
      'SysDepartmentRowsSchema,',
      "'/api/sysuser/GetSysUserPage',",
      'SysUserSvcPageSchema(0, 5),',
    ]) {
      expect(src).toContain(call);
    }
    // 7 cho goi (dinh nghia ham la postBaseChecked<T>().
    expect(src.match(/postBaseChecked\(/g)).toHaveLength(7);
  });

  it('semantics typed giu nguyen: [] rong that, menu null -> [], dong rac fail', () => {
    for (const schema of [
      DrugUsageRowsSchema,
      DrugFormulationUsageRowsSchema,
      SysOrgVoRowsSchema,
      SysDepartmentRowsSchema,
      SysUserVORowsSchema,
    ]) {
      expect(schema.parse([])).toEqual([]);
      expect(schema.safeParse(null).success).toBe(false);
      expect(schema.safeParse([null]).success).toBe(false);
    }
    // Dong {} thieu danh tinh fail o schema co field bat buoc;
    // DrugFormulationUsage 3 field nullable (guard cu) giu nguyen.
    for (const schema of [
      DrugUsageRowsSchema,
      SysOrgVoRowsSchema,
      SysDepartmentRowsSchema,
      SysUserVORowsSchema,
    ]) {
      expect(schema.safeParse([{}]).success).toBe(false);
    }
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    expect(BaseApiMenuRowsSchema.safeParse([{}]).success).toBe(false);
  });
});
