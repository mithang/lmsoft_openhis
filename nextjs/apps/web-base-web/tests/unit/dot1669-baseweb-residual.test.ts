import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const hosp = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/';
const base = 'nextjs/apps/web-base-web/fixtures/base-web-mvc-snapshot/Views/';
const infra = 'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/';

/**
 * dot-1669 — union form/grid Base.Web + HOSP.Web (23 entity BaseCrud):
 * dot-1581/1591 chỉ lấy grid Base.Web khi có nên 9 entity mà grid
 * Base thiếu CreatorCode/LastModifierCode nhưng grid HOSP có đủ
 * (Người tạo/Sửa cuối, thứ tự CreatorCode → CreateTime →
 * LastModifierCode → LastModifyTime) bị thiếu 2 cột audit ở 14 trang.
 * Entity đều khai 2 prop string; list select * / CTE SELECT
 * Sys_Organize.* / IQueryable (ItemsType, TreeRow serialize toàn
 * entity) nên dữ liệu thật. FE thêm hideInForm (chỉ bảng, không
 * form/payload; BFF cũng cấm creatorcode/lastmodifiercode).
 * Fix-forward dot-1655: mxb hideInTable chan-doan vào danh sách
 * dot1343 + zt-adjacency dot1581/1591 nhận mxb trước audit.
 * flCode/badlCode/nbdlCode + field comment gốc
 * gjybdm/LanguageType/xnhybdm không mở.
 */
const PAGES: [string, string, string, string][] = [
  // [trang FE, view gốc, entity, repo needle]
  ['co-so', 'Organize', 'Domain/Entity/SystemManage/SysOrganizeEntity.cs', 'Repository/SystemManage/SysOrganizeRepo.cs|SELECT Sys_Organize.*'],
  ['co-so/chi-tiet', 'Organize', 'Domain/Entity/SystemManage/SysOrganizeEntity.cs', 'Repository/SystemManage/SysOrganizeRepo.cs|SELECT Sys_Organize.*'],
  ['du-lieu-co-ban/cach-dung-thuoc', 'SysMedicineUsage', 'Domain/Entity/PharmacyDrugStorage/SysMedicineUsageEntity.cs', 'Repository/PharmacyDrugStorage/SysMedicineUsageRepo.cs|select * from xt_ypyf'],
  ['du-lieu-co-ban/chan-doan', 'SysDiagnosis', 'Domain/Entity/Settlement/SysDiagnosisEntity.cs', 'Repository/Settlement/SysDiagnosisRepo.cs|select * from xt_zd'],
  ['du-lieu-co-ban/chuc-vu', 'Duty', 'Domain/Entity/SystemManage/SysDutyEntity.cs', 'Repository/SystemManage/SysDutyRepo.cs|select * from Sys_Duty'],
  ['du-lieu-co-ban/vi-tri', 'Duty', 'Domain/Entity/SystemManage/SysDutyEntity.cs', 'Repository/SystemManage/SysDutyRepo.cs|select * from Sys_Duty'],
  ['du-lieu-co-ban/chung-hau-dong-y', 'SysTCMSyndrome', 'Domain/Entity/Settlement/SysTCMSyndromeEntity.cs', 'Repository/Settlement/SysTCMSyndromeRepo.cs|select * from xt_zyzh'],
  ['du-lieu-co-ban/dang-bao-che', 'SysMedicineFormulation', 'Domain/Entity/PharmacyDrugStorage/SysMedicineFormulationEntity.cs', 'Repository/PharmacyDrugStorage/SysMedicineFormulationRepo.cs|select * from xt_ypjx'],
  ['du-lieu-co-ban/don-vi-thuoc', 'SysMedicineUnit', 'Domain/Entity/PharmacyDrugStorage/SysMedicineUnitEntity.cs', 'Repository/PharmacyDrugStorage/SysMedicineUnitRepo.cs|select * from xt_ypdw'],
  ['du-lieu-co-ban/ma-loi', 'ItemsData', 'Domain/Entity/SystemManage/SysItemsDetailEntity.cs', 'Repository/SystemManage/SysItemsDetailRepo.cs|select * from Sys_ItemsDetail'],
  ['tu-dien', 'ItemsData', 'Domain/Entity/SystemManage/SysItemsDetailEntity.cs', 'Repository/SystemManage/SysItemsDetailRepo.cs|select * from Sys_ItemsDetail'],
  ['du-lieu-co-ban/phuong-thuc-tra-tien-mat', 'ItemsData', 'Domain/Entity/SystemManage/SysItemsDetailEntity.cs', 'Repository/SystemManage/SysItemsDetailRepo.cs|select * from Sys_ItemsDetail'],
  ['du-lieu-co-ban/tinh-chat-benh-nhan', 'ItemsData', 'Domain/Entity/SystemManage/SysItemsDetailEntity.cs', 'Repository/SystemManage/SysItemsDetailRepo.cs|select * from Sys_ItemsDetail'],
  ['du-lieu-co-ban/sys-items', 'ItemsType', 'Domain/Entity/SystemManage/SysItemsEntity.cs', 'Repository/SystemManage/SysItemsRepo.cs|this.IQueryable()'],
];

describe('dot-1669 union audit HOSP grid + entity/repo', () => {
  it('9 entity: grid HOSP đủ Người tạo/Sửa cuối đúng thứ tự, grid Base thiếu (union gap)', () => {
    for (const view of [...new Set(PAGES.map((p) => p[1]))]) {
      const idx = readRepo(`${hosp}${view}/Index.cshtml`);
      expect(idx, view).toContain("{ label: 'Người tạo', name: 'CreatorCode'");
      expect(idx, view).toContain("{ label: 'Sửa cuối', name: 'LastModifierCode'");
      const order = ['CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime'].map(
        (f) => idx.indexOf(`name: '${f}'`),
      );
      expect(order, view).toEqual([...order].sort((a, b) => a - b));
      expect(order.every((i) => i >= 0), view).toBe(true);
      const baseIdx = readRepo(`${base}${view}/Index.cshtml`);
      expect(baseIdx, `${view} Base thiếu CreatorCode`).not.toContain("name: 'CreatorCode'");
      expect(baseIdx, `${view} Base thiếu LastModifierCode`).not.toContain(
        "name: 'LastModifierCode'",
      );
    }
  });

  it('entity khai 2 prop string, repo list nạp thật (select */CTE/IQueryable)', () => {
    for (const [, view, ent, repoNeedle] of PAGES) {
      const e = readRepo(`${infra}${ent}`);
      expect(e, view).toContain('public string CreatorCode');
      expect(e, view).toContain('public string LastModifierCode');
      const [repoFile, needle] = repoNeedle.split('|');
      expect(readRepo(`${infra}${repoFile}`), view).toContain(needle);
    }
    expect(readRepo(`${infra}Domain/ValueObjects/SysOrganizeVO.cs`)).toContain(
      'class SysOrganizeVO : SysOrganizeEntity',
    );
    expect(readRepo(`${infra}Domain/ValueObjects/SysItemsDetailVO.cs`)).toContain(
      'class SysItemsDetailVO : SysItemsDetailEntity',
    );
    expect(
      readRepo('Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.cs'),
    ).toContain('JObject.FromObject(entity, EntitySerializer)');
  });
});

describe('dot-1669 FE 14 trang + excluded', () => {
  it('mỗi trang đúng 1 CreatorCode + 1 LastModifierCode hideInForm, đuôi audit đúng thứ tự gốc', () => {
    for (const [page] of PAGES) {
      const src = read(`src/app/${page}/page.tsx`);
      expect(src, page).toContain("{ name: 'CreatorCode', label: 'Người tạo', hideInForm: true }");
      expect(src, page).toContain(
        "{ name: 'LastModifierCode', label: 'Sửa cuối', hideInForm: true }",
      );
      expect(src.split("name: 'CreatorCode'").length - 1, page).toBe(1);
      expect(src.split("name: 'LastModifierCode'").length - 1, page).toBe(1);
      const seg = src.slice(src.indexOf('fields: [{'), src.indexOf('], formAction'));
      const names = [...seg.matchAll(/\{ name: '(\w+)'/g)].map((m) => m[1]);
      expect(names.slice(-4), page).toEqual([
        'CreatorCode',
        'CreateTime',
        'LastModifierCode',
        'LastModifyTime',
      ]);
      // chan-doan: mxb form-only (dot-1655) đứng giữa zt và audit.
      expect(names[names.length - 5], page).toBe(page.includes('chan-doan') ? 'mxb' : 'zt');
      for (const f of ['flCode', 'badlCode', 'nbdlCode', 'gjybdm', 'LanguageType', 'xnhybdm']) {
        expect(seg, `${page} ${f}`).not.toContain(`name: '${f}'`);
      }
    }
  });

  it('BFF cấm khai audit + allowlist flCode/badlCode/nbdlCode không mở', () => {
    const actions = read('src/lib/base-actions.ts');
    expect(actions).toContain("'creatorcode'");
    expect(actions).toContain("'lastmodifiercode'");
    expect(actions).not.toContain('SysChargeClassification_GetTreeSelectJson');
  });
});
