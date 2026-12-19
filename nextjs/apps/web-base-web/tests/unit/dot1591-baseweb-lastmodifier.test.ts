import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');

/**
 * dot-1591 — cột audit thứ 4 `LastModifierCode` ("Sửa cuối", grid gốc)
 * cho đúng 8 config đã có CreatorCode ở dot-1581 (grid gốc Base.Web
 * SysNation/SysNationality/SysMedicineClassification + HOSP.Web
 * SysChargeItem/Department/Ward/ChargeCategory/User; thứ tự gốc
 * CreatorCode → CreateTime → LastModifierCode → LastModifyTime).
 * Dữ liệu thật từng list: select * (Nation/Nationality/Classification),
 * a.* (SysChargeItem), dept.* (Department, TreeRow serialize toàn
 * entity), IQueryable + TreeRow (ChargeCategory cả base/org), tường
 * minh bq.LastModifierCode (Ward) / a.LastModifierCode (User); mọi
 * entity/VO khai prop string LastModifierCode. hideInForm (chỉ bảng,
 * không form/payload; BFF cũng cấm lastmodifiercode).
 * 22 config còn lại không thêm: grid Base.Web gốc không có cột này
 * (nhất quán nguồn dot-1581), SysMedicine SELECT vẫn thiếu
 * CreatorCode/LastModifierCode/LastModifyTime. flCode/badlCode/
 * nbdlCode allowlist chưa duyệt không mở; zhxz/ypcd giữ nguyên.
 */
const MODIFIER_ACTIONS = new Set([
  'SysChargeItem_GetGridJson',
  'Department_GetTreeGridJson',
  'Ward_GetGridJson',
  'ChargeCategory_GetTreeGridJson',
  'User_GetGridJson',
  'SysNation_GetGridJson',
  'SysNationality_GetGridJson',
  'SysMedicineClassification_GetGridJson',
]);

function crudPages(): { rel: string; src: string; action: string }[] {
  const appDir = join(root, 'src/app');
  const out: { rel: string; src: string; action: string }[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name === 'page.tsx') {
        const src = readFileSync(p, 'utf8');
        const m = src.match(/listAction: '([^']+)'/);
        if (m && src.includes('BaseCrudClient')) {
          out.push({ rel: relative(appDir, p), src, action: m[1] });
        }
      }
    }
  };
  walk(appDir);
  return out;
}

/** Đoạn fields: [{...}] cân bằng ngoặc của config CRUD. */
function fieldsSegment(src: string): string {
  const start = src.indexOf('fields: [{');
  expect(start).toBeGreaterThanOrEqual(0);
  let depth = 0;
  let quote = '';
  for (let i = start + 'fields: '.length; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === quote && src[i - 1] !== '\\') quote = '';
    } else if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error('fields segment không đóng ngoặc');
}

describe('dot-1591 BaseWeb cột Sửa cuối LastModifierCode', () => {
  it('30 config: đúng 8 config CreatorCode có LastModifierCode hideInForm, thứ tự audit gốc', () => {
    const pages = crudPages();
    expect(pages).toHaveLength(30);
    let modifierCount = 0;
    for (const { rel, src, action } of pages) {
      const seg = fieldsSegment(src);
      const names = [...seg.matchAll(/\{ name: '(\w+)'/g)].map((m) => m[1]);
      if (MODIFIER_ACTIONS.has(action)) {
        modifierCount++;
        expect(seg, rel).toContain(
          "{ name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }",
        );
        expect(seg.split("name: 'LastModifierCode'").length - 1, `${rel} đúng 1 lần`).toBe(1);
        expect(names.slice(-4), rel).toEqual([
          'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime',
        ]);
        expect(names[names.length - 5], rel).toBe('zt');
      } else {
        expect(seg, `${rel}: không thêm LastModifierCode`).not.toContain(
          "name: 'LastModifierCode'",
        );
      }
    }
    expect(modifierCount).toBe(8);
  });

  it('grid gốc 8 config: Sửa cuối giữa Thời gian tạo và Thời gian sửa cuối', () => {
    const grids: [string, string][] = [
      ...['SysNation', 'SysNationality', 'SysMedicineClassification'].map(
        (c) => ['Newtouch.HIS.Base/Newtouch.HIS.Base.Web/Views', c] as [string, string],
      ),
      ...['SysChargeItem', 'Department', 'Ward', 'ChargeCategory', 'User'].map(
        (c) => ['Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.Web/Views', c] as [string, string],
      ),
    ];
    for (const [base, c] of grids) {
      const idx = readRepo(`${base}/${c}/Index.cshtml`);
      expect(idx, c).toContain("{ label: 'Sửa cuối', name: 'LastModifierCode'");
      const order = ['CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime']
        .map((f) => idx.indexOf(`name: '${f}'`));
      expect(order, c).toEqual([...order].sort((a, b) => a - b));
      expect(order.every((i) => i >= 0), c).toBe(true);
    }
    // Grid Base.Web của các config còn lại không có cột này (nguồn dot-1581).
    const base = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Web/Views';
    for (const c of [
      'SysGlobalConfig', 'Organize', 'Application', 'Duty', 'ItemsData',
      'ItemsType', 'SysDiagnosis', 'SysMedicineUsage', 'SysTCMSyndrome',
      'SysMedicineFormulation', 'SysMedicineUnit', 'SysMedicineStorageIOMode',
      'RehabChargeItem', 'RehabChargeClassification',
    ]) {
      expect(readRepo(`${base}/${c}/Index.cshtml`), c).not.toContain(
        "name: 'LastModifierCode'",
      );
    }
  });

  it('SELECT/VO nạp thật LastModifierCode ở cả 8 list', () => {
    const infra = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure';
    expect(readRepo(`${infra}/Repository/SystemManage/SysNationRepo.cs`))
      .toContain('select * from xt_mz');
    expect(readRepo(`${infra}/Repository/SystemManage/SysNationalityRepo.cs`))
      .toContain('select * from xt_gj');
    expect(readRepo(
      `${infra}/Repository/PharmacyDrugStorage/SysMedicineClassificationRepo.cs`,
    )).toContain('select * from xt_ypfl');
    expect(readRepo(`${infra}/DomainServices/Settlement/SysChargeItemDmnService.cs`))
      .toContain('select a.*, b.dlmc sfdlmc');
    expect(readRepo(`${infra}/DomainServices/SystemManage/SysOrganizeDmnService.cs`))
      .toContain('dept.*');
    expect(readRepo(`${infra}/Repository/Settlement/SysWardRepo.cs`))
      .toContain('bq.LastModifierCode');
    expect(readRepo(`${infra}/DomainServices/SystemManage/SysUserDmnService.cs`))
      .toContain(',a.LastModifierCode');
    // ChargeCategory: IQueryable entity đầy đủ + TreeRow serialize toàn entity.
    expect(readRepo(`${infra}/Repository/Settlement/SysChargeCategoryRepo.cs`))
      .toContain('this.IQueryable()');
    expect(readRepo(`${infra}/Repository/Settlement/SysChargeCategoryBaseRepo.cs`))
      .toContain('this.IQueryable()');
    expect(readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.cs',
    )).toContain('JObject.FromObject(entity, EntitySerializer)');
    for (const ent of [
      'SystemManage/SysNationEntity',
      'SystemManage/SysNationalityEntity',
      'PharmacyDrugStorage/SysMedicineClassificationEntity',
      'Settlement/SysChargeItemEntity',
      'SystemManage/SysDepartmentEntity',
      'Settlement/SysWardEntity',
      'Settlement/SysChargeCategoryEntity',
      'Settlement/SysChargeCategoryBaseEntity',
      'SystemManage/SysUserEntity',
    ]) {
      expect(
        readRepo(`${infra}/Domain/Entity/${ent}.cs`),
        ent,
      ).toContain('public string LastModifierCode');
    }
  });

  it('SysMedicine vẫn chỉ CreateTime; BFF cấm khai lastmodifiercode', () => {
    const page = read('src/app/danh-muc-thuoc/page.tsx');
    expect(fieldsSegment(page)).not.toContain("name: 'LastModifierCode'");
    expect(fieldsSegment(page)).not.toContain("name: 'CreatorCode'");
    expect(fieldsSegment(page)).not.toContain("name: 'LastModifyTime'");
    expect(read('src/lib/base-actions.ts')).toContain("'lastmodifiercode'");
  });

  it('flCode/badlCode/nbdlCode/zhxz/ypcd giữ nguyên, allowlist không mở', () => {
    const actions = read('src/lib/base-actions.ts');
    expect(actions).not.toContain('SysChargeClassification_GetTreeSelectJson');
    const detail = read('src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx');
    expect(detail).toContain("{ label: 'Mã phân loại', value: fmtDetail(row.flCode) }");
    const cash = read('src/app/du-lieu-co-ban/phuong-thuc-tra-tien-mat/page.tsx');
    expect(cash).toContain("{ key: 'zhxz', header: 'Tính chất tài khoản (mã)', mono: true }");
    const drug = read('src/app/danh-muc-thuoc/[ypCode]/page.tsx');
    expect(drug).toContain("{ label: 'Xuất xứ (mã)', value: fmtDetail(row.ypcd) }");
  });
});
