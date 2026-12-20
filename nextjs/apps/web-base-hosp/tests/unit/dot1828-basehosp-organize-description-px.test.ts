// dot-1828: BaseHosp residual Description/px Organize (xep chong
// dot-1821 f389aa40f; dot-1821-verify chua co luc mo vong, khong
// fix-forward bat buoc trong report dot-1821, khong revert cot
// OrganizeId Menu/AllowEdit/edit gate).
// Goc HOSP.Web Views/Organize/Index.cshtml luoi co cot hien
//   { label: 'Ghi chu', name: 'Description' } sau Address va
//   { label: 'Thu tu', name: 'px' } truoc CreatorCode;
// Form.cshtml Description la textarea nhan 'Gioi thieu' sau Address
// (khong required), px la input text nhan 'Thu tu' truoc zt
// (khong required). FE truoc: trang to-chuc thieu han ca 2 field
// (khong xem/sua duoc gioi thieu + thu tu co so, luu sua giu gia
// tri cu nho Ent merge old), trang chon-co-so cung CRUD Organize
// co px nhung thieu Description. Nay to-chuc them Description
// textarea + px number sau Address truoc zt (thu tu luoi goc
// Address<Description<px<CreatorCode), chon-co-so them Description
// textarea sau Address truoc px san co; nhan 'Gioi thieu' theo
// form goc (luoi goc ghi 'Ghi chu', FE mot nhan cho ca form+luoi).
// Backend san, khong sua .cs: Organize_GetTreeGridJson
// GetListByParentOrg SELECT * Sys_Organize -> SysOrganizeVO ke
// thua SysOrganizeEntity (Description string, px int?) + TreeRow
// serialize nguyen; GetFormJson FindEntity; SubmitForm
// Ent<SysOrganizeEntity>(r, old) merge. Exact yp dot1321 65 +
// sfxm dot1477 36 giu nguyen. Residual: gate org Module sua/xoa,
// Staff audit, zxks ScopeOrg. Khong Shell/HO71/uploadYB/
// ReportUrl/role-gate1480/SyncYbyp/AuthToken.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hosp = (rel: string) => read(join(repoRoot, 'Newtouch.HIS.Base', rel));
const count = (src: string, needle: string) => src.split(needle).length - 1;
const names = (src: string) => [...src.matchAll(/\{\s*name: '([^']+)'/g)].map((m) => m[1]);

describe('dot-1828 BaseHosp Description/px Organize', () => {
  it('exact dot1321=65 khop page + dot1477 sfxm=36 giu nguyen (parse bo comment //)', () => {
    const strip = (src: string) =>
      src
        .split('\n')
        .map((line) => line.split('//')[0])
        .join('\n');
    const quoted = (block: string) => [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    const t1321 = strip(read(join(unitDir, 'dot1321-basehosp-shape-a.test.ts')));
    const exact1321 = quoted(t1321.match(/thu-vien-chung[\s\S]*?toEqual\(\[([\s\S]*?)\]\);/)![1]);
    expect(exact1321).toHaveLength(65);
    expect(exact1321).toEqual(names(page('he-thong/thu-vien-chung')));
    const t1477 = strip(read(join(unitDir, 'dot1477-basehosp-commonlibrary-tabs.test.ts')));
    const exact1477 = quoted(t1477.match(/sfxm: \{[\s\S]*?fields: \[([\s\S]*?)\],\s*\},/)![1]);
    expect(exact1477).toHaveLength(36);
    expect(exact1477).toContain('sfbz');
  });

  it('goc Organize cot Description/px hien sau Address truoc audit, form textarea + px text khong required', () => {
    const idx = hosp('Newtouch.HIS.Base.HOSP.Web/Views/Organize/Index.cshtml');
    expect(idx).toContain("{ label: 'Ghi chú', name: 'Description', width: 200, align: 'left' }");
    expect(idx).toContain("{ label: 'Thứ tự', name: 'px', width: 40, align: 'left' }");
    expect(idx.indexOf("name: 'Address'")).toBeLessThan(idx.indexOf("name: 'Description'"));
    expect(idx.indexOf("name: 'Description'")).toBeLessThan(idx.indexOf("name: 'px'"));
    expect(idx.indexOf("name: 'px'")).toBeLessThan(idx.indexOf("name: 'CreatorCode'"));
    const form = hosp('Newtouch.HIS.Base.HOSP.Web/Views/Organize/Form.cshtml');
    expect(form).toContain('Giới thiệu:');
    expect(form).toContain(
      '<textarea id="Description" name="Description" class="form-control" style="height: 50px;"></textarea>',
    );
    expect(form).toContain(
      '<input id="px" name="px" type="text" class="form-control" placeholder="" />',
    );
    expect(form.indexOf('id="px"')).toBeLessThan(form.indexOf('id="zt"'));
    expect(form.indexOf('id="Address"')).toBeLessThan(form.indexOf('id="Description"'));
  });

  it('FE to-chuc Description textarea + px number sau Address truoc zt/audit, dung 1 lan moi field', () => {
    const org = page('to-chuc');
    expect(org).toContain("{ name: 'Description', label: 'Giới thiệu', type: 'textarea' }");
    expect(org).toContain("{ name: 'px', label: 'Thứ tự', type: 'number', step: '1' }");
    expect(count(org, "name: 'Description'")).toBe(1);
    expect(count(org, "name: 'px'")).toBe(1);
    expect(org.indexOf("name: 'Address'")).toBeLessThan(org.indexOf("name: 'Description'"));
    expect(org.indexOf("name: 'Description'")).toBeLessThan(org.indexOf("name: 'px'"));
    expect(org.indexOf("name: 'px'")).toBeLessThan(org.indexOf("name: 'CreatorCode'"));
    // AllowEdit/edit gate dot-1803/1814 + cot OrganizeId Menu dot-1821 khong revert
    expect(org).toContain("{ name: 'AllowEdit', label: 'Cho phép sửa', hideInForm: true }");
    expect(org).toContain('editGateAllowEdit: true');
    expect(page('to-chuc/menu')).toContain(
      "{ name: 'OrganizeId', label: 'Chỉ cơ sở hiện tại không', hideInForm: true }",
    );
  });

  it('FE chon-co-so (cung CRUD Organize) Description textarea sau Address truoc px san co', () => {
    const choose = page('chon-co-so');
    expect(choose).toContain("listAction: 'Organize_GetTreeGridJson'");
    expect(choose).toContain("{ name: 'Description', label: 'Giới thiệu', type: 'textarea' }");
    expect(count(choose, "name: 'Description'")).toBe(1);
    expect(count(choose, "name: 'px'")).toBe(1);
    expect(choose.indexOf("name: 'Address'")).toBeLessThan(choose.indexOf("name: 'Description'"));
    expect(choose.indexOf("name: 'Description'")).toBeLessThan(choose.indexOf("name: 'px'"));
  });

  it('backend Organize SELECT * + VO ke thua entity + FindEntity/Ent merge, BFF paged/row/ack san', () => {
    const repo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Repository/SystemManage/SysOrganizeRepo.cs',
    );
    expect(repo).toContain('FROM Sys_Organize');
    expect(repo).toContain('FindList<SysOrganizeVO>');
    const vo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysOrganizeVO.cs',
    );
    expect(vo).toContain('public class SysOrganizeVO : SysOrganizeEntity');
    const entity = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/SystemManage/SysOrganizeEntity.cs',
    );
    expect(entity).toContain('public string Description { get; set; }');
    expect(entity).toContain('public int? px { get; set; }');
    const api = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys.cs');
    expect(api).toContain('GetListByParentOrg(topOrgId)');
    expect(api).toContain('TreeRow(item, item.Id');
    expect(api).toContain('Svc<ISysOrganizeRepository>().FindEntity(Key(r))');
    expect(api).toContain('Ent<SysOrganizeEntity>(r, old)');
    const bff = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(bff).toContain("'Organize_GetTreeGridJson': 'paged'");
    expect(bff).toContain("'Organize_GetFormJson': 'row'");
    expect(bff).toContain("'Organize_SubmitForm': 'ack'");
  });
});
