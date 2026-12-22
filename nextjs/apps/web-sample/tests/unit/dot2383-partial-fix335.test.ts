import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BaseApiMenuRowsSchema,
  DrugFormulationUsageRowsSchema,
  DrugUsageRowsSchema,
  SysDepartmentRowsSchema,
  SysOrgVoRowsSchema,
  SysUserVORowsSchema,
} from '@/lib/baseapi';

// dot-2383 (partial-fix335): residual web-sample — export
// record long BaseApiRowsSchema khong con caller production.
// Doi chieu spec .NET truc tiep HIS.BaseAPI + caller rieng
// web-sample (khong copy mu portal khac): ca 9 duong
// baseApi().post trong src/lib/baseapi.ts da dung schema
// typed rieng theo tung endpoint —
// CheckPwd BusResult<SysUserVEntity> (LoginController.cs:31)
// -> SysUserVSchema; GetMediUsageList
// BusResult<List<DrugUsageEntity>> (SystemController.cs:162)
// -> DrugUsageRowsSchema; GetDrugFormulationUsageList
// BusResult<List<DrugFormulationUsageVO>> (cs:174) ->
// DrugFormulationUsageRowsSchema; BuildLoginStatusOpr
// BusResult<OperatorModel> (LoginController.cs:62) ->
// OperatorModelSchema; GetUserInfo BusResult<UserIdentity>
// (cs:78) -> z.unknown() chi doc co/khong; OrgList
// BusResult<List<SysOrgVo>> (OrgServiceController.cs:41) ->
// SysOrgVoRowsSchema; GetsysDepartList
// BusResult<List<SysDepartmentEntity>> (cs:75) ->
// SysDepartmentRowsSchema (typed 20/20 dot-2333);
// GetSysUserPage BusResult<PageResponseRow<List<SysUserVO>>>
// (SysUserController.cs:28) -> SysUserSvcPageSchema
// (dot-2285); GetMenuList BusResult<List<SysModuleVO>>
// Data=null+SUCCESS la rong that (SystemController.cs:45-52)
// -> BaseApiMenuRowsSchema typed SysModuleRowSchema
// (dot-2346, caller cuoi cung cua record long da bo).
// git grep BaseApiRowsSchema tren web-sample: chi con dinh
// nghia + comment o baseapi.ts va test dot-2296 tu dung —
// khong route/page/lib nao import. Giu export chet la be
// mat tai su dung record long (dong {} lot) cho caller
// tuong lai; go han nhu web-sett dot-2358/web-or dot-2349,
// semantics 9 duong typed giu nguyen.
function srcFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? srcFiles(path) : [path];
  });
}

describe('dot-2383 web-sample go dead export record long (partial-fix335)', () => {
  it('khong con BaseApiRowsSchema/record long o bat ky file src nao', () => {
    const files = srcFiles(join(process.cwd(), 'src'));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const src = readFileSync(file, 'utf8');
      expect(src, file).not.toContain('BaseApiRowsSchema');
      expect(src, file).not.toContain('z.record(z.string(), z.unknown())');
    }
  });

  it('ca 9 duong post khoa schema typed rieng theo endpoint', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    for (const call of [
      "'/api/login/CheckPwd', envelope(parsed), SysUserVSchema",
      "'/api/system/GetMediUsageList', envelope(req), DrugUsageRowsSchema",
      "'/api/system/GetDrugFormulationUsageList', envelope(''), DrugFormulationUsageRowsSchema",
      "'/api/login/BuildLoginStatusOpr', envelope(userId), OperatorModelSchema",
      "'/api/login/GetUserInfo', envelope({ access_token: accessToken }), z.unknown()",
      "'/api/organize/OrgList', envelope(''), SysOrgVoRowsSchema",
      "'/api/organize/GetsysDepartList', envelope(''), SysDepartmentRowsSchema",
      "'/api/sysuser/GetSysUserPage', envelope(req), SysUserSvcPageSchema(req.offset, req.limit)",
      "'/api/system/GetMenuList', envelope(req), BaseApiMenuRowsSchema",
    ]) {
      expect(src).toContain(call);
    }
    expect(src.match(/baseApi\(\)\.post\(/g)).toHaveLength(9);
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
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    expect(BaseApiMenuRowsSchema.safeParse([{}]).success).toBe(false);
  });
});
