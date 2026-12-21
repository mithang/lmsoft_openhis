import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SysDepartmentRowsSchema, SysOrgVoRowsSchema } from '../base-api';

// dot-2334 (verify326 partial-fix286): đóng residual verify325 —
// probeOrgList/probeDepartList còn BaseApiRowsSchema record lỏng,
// dòng {}/thiếu/trắng/sai kiểu lọt thành probe "ok" giả ở
// connection.ts runProbe. Spec .NET trực tiếp:
// - OrgList OrgServiceController.cs:41-50 SUCCESS Data=
//   List<SysOrgVo> (7 field string?); SysOrgDmnService.cs:11-32
//   lọc zt=="1", Adapt từ SysOrganizeEntity, OrganizeId=Id gán
//   tay. Entity: Id PK Nullable:False, TopOrganizeId/Name
//   [Required] Nullable:False, ParentId/Code/gjjgdm nullable.
//   Probe read-only 2026-12-21 Sys_Organize 2 dòng: cột NOT NULL
//   Id/TopOrganizeId/Name/zt null/trắng 0/2; gjjgdm null 1/2,
//   Code/ParentId cột YES nullable.
// - GetsysDepartList OrgServiceController.cs:74-83 SUCCESS vô
//   điều kiện Data=List<SysDepartmentEntity> đủ 20 field;
//   SysDepartmentDmnService.cs:22-25 không lọc zt/org nên
//   zt='0' hợp lệ. Probe kế thừa dot-2313..2333: 18 dòng,
//   id/organizeId/topOrganizeId/name/code/zt/creatorCode/
//   createTime + mzzybz/yjbz NOT NULL null/trắng 0/18;
//   ParentId/px/iscz/ybksbm2 null 18/18, ybksbm 1/18,
//   LastModifyTime/LastModifierCode 7/18, py/zxks/zlks nullable.
const goodOrg = {
  topOrganizeId: 'top1',
  organizeId: 'org1',
  code: 'BV01',
  name: 'Benh vien',
  parentId: null,
  gjjgdm: null,
  zt: '1',
};
const goodDept = {
  id: 'd1',
  organizeId: 'org1',
  topOrganizeId: 'top1',
  parentId: null,
  name: 'Khoa Noi',
  code: 'KN',
  py: null,
  mzzybz: 1,
  yjbz: false,
  creatorCode: '000000',
  createTime: '2026-01-01T00:00:00',
  lastModifyTime: null,
  lastModifierCode: null,
  px: null,
  zt: '1',
  zxks: null,
  ybksbm: null,
  iscz: null,
  ybksbm2: null,
  zlks: null,
};

describe('dot-2334 mobile probe org/depart fail-closed (partial-fix286)', () => {
  it('org: dòng đúng spec + [] rỗng thật qua, nullable giữ nguyên', () => {
    expect(SysOrgVoRowsSchema.parse([])).toEqual([]);
    expect(SysOrgVoRowsSchema.parse([goodOrg])).toEqual([goodOrg]);
    expect(SysOrgVoRowsSchema.safeParse(null).success).toBe(false);
  });

  it('org: dòng {}/thiếu/trắng/sai kiểu field bắt buộc fail', () => {
    for (const junk of [
      {},
      { ...goodOrg, organizeId: undefined },
      { ...goodOrg, organizeId: '  ' },
      { ...goodOrg, topOrganizeId: null },
      { ...goodOrg, name: '' },
      { ...goodOrg, name: 5 },
      { ...goodOrg, zt: null },
      { ...goodOrg, code: 5 },
      { ...goodOrg, parentId: true },
      { ...goodOrg, gjjgdm: {} },
      null,
      'x',
    ]) {
      expect(SysOrgVoRowsSchema.safeParse([goodOrg, junk]).success).toBe(false);
    }
  });

  it('depart: dòng đúng spec 20/20 + [] + zt=0 qua', () => {
    expect(SysDepartmentRowsSchema.parse([])).toEqual([]);
    expect(SysDepartmentRowsSchema.parse([goodDept])).toEqual([goodDept]);
    expect(SysDepartmentRowsSchema.parse([{ ...goodDept, zt: '0' }])[0]?.zt).toBe('0');
    expect(SysDepartmentRowsSchema.safeParse(null).success).toBe(false);
  });

  it('depart: dòng {}/thiếu/trắng/sai kiểu field bắt buộc fail', () => {
    for (const junk of [
      {},
      { ...goodDept, id: ' ' },
      { ...goodDept, code: undefined },
      { ...goodDept, name: null },
      { ...goodDept, organizeId: '' },
      { ...goodDept, topOrganizeId: 5 },
      { ...goodDept, zt: null },
      { ...goodDept, creatorCode: '  ' },
      { ...goodDept, createTime: null },
      { ...goodDept, mzzybz: '1' },
      { ...goodDept, mzzybz: 1.5 },
      { ...goodDept, yjbz: 1 },
      { ...goodDept, px: '2' },
      { ...goodDept, parentId: 5 },
      { ...goodDept, lastModifyTime: true },
      null,
    ]) {
      expect(SysDepartmentRowsSchema.safeParse([goodDept, junk]).success).toBe(false);
    }
  });

  it('caller khóa schema typed, không còn record lỏng cho org/depart', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/base-api.ts'), 'utf8');
    const orgFn = src.slice(
      src.indexOf('export async function probeOrgList'),
      src.indexOf('export async function probeDepartList'),
    );
    expect(orgFn).toContain('SysOrgVoRowsSchema');
    expect(orgFn).not.toContain('BaseApiRowsSchema');
    const departFn = src.slice(
      src.indexOf('export async function probeDepartList'),
      src.indexOf('export async function probeSysUserPage'),
    );
    expect(departFn).toContain('SysDepartmentRowsSchema');
    expect(departFn).not.toContain('BaseApiRowsSchema');
  });
});
