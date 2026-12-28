// dot-1705: BaseHosp fix-forward dot-1684-verify (exact dot1321
// thu-vien-chung tab yp chen ypflCode sau ypflMc, mrpc/mryf sau
// mrjl, giu exact khong noi) + residual zxks tab sfxm thu vien
// chung chac chan tu goc HOSP.Web CommonLibrary/ChargeItemForm:
// select zxks "Khoa thuc hien mac dinh" khong required, bindSelect
// /Department/GetTreeSelectJson?organizeId=*, preload
// $("#zxks").val(data.zxks); thu tu form goc sfdlCode/badlCode/
// zxks. FE tab sfxm truoc day thieu zxks (3 trang sfxm thuong da
// co tu dot-1627). nbdlCode form goc display:none -> khong them.
// Backend da san, khong sua .cs (scope FE-only): entity + base
// entity co prop zxks, SysChargeItem_GetFormJson scope "*" tra
// base entity, SubmitForm Ent merge old + ConvertEntity base.
// Residual options: backend Department_GetTreeSelectJson dung
// Org(r) (to chuc session) chua ScopeOrg nen options khoa theo
// session thay vi organizeId="*" goc; gia tri zxks hien tai ngoai
// catalog van hien ma goc qua dictSelectOptions. Khong them
// Department vao COMMON_LIBRARY_OPTIONS_ACTIONS vi backend bo
// qua orgScope cho action nay (them chi gay hieu nham).
// Residual giu nguyen: isKss/kssId + tab khang sinh, don vi
// free-text, ypsxCode/kssCode dieu kien, Staff audit, sn rong.
// Khong dung Shell/HO71/uploadYB/ReportUrl/role gate dot-1480.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';
import { COMMON_LIBRARY_OPTIONS_ACTIONS } from '../../src/lib/base-bff';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const fieldsOf = (src: string) =>
  [...src.matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);

describe('dot-1705 BaseHosp zxks tab sfxm + fix-forward dot1321', () => {
  it('goc ChargeItemForm: zxks select khong required + bindSelect Department organizeId=* + preload, nbdlCode display:none', () => {
    const form = read(
      join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/CommonLibrary/ChargeItemForm.cshtml'),
    );
    expect(form.split('<select id="zxks" name="zxks" class="form-control">').length - 1).toBe(1);
    expect(form).toContain('Khoa thực hiện mặc định:');
    expect(form).toContain('$("#zxks").bindSelect({');
    expect(form).toContain('url: "/Department/GetTreeSelectJson?organizeId=*",');
    expect(form).toContain('$("#zxks").val(data.zxks).trigger(\'change\');');
    // thu tu form goc: sfdlCode -> badlCode -> zxks
    expect(form.indexOf('id="sfdlCode"')).toBeLessThan(form.indexOf('id="badlCode"'));
    expect(form.indexOf('id="badlCode"')).toBeLessThan(form.indexOf('id="zxks"'));
    // nbdlCode an goc -> khong them FE
    expect(form).toContain('style="display:none">Nhóm thu phí lớn bảo hiểm nông nghiệp:');
  });

  it('FE tab sfxm: zxks select x1 sau badlCode truoc pzwh (dot-2536 thu tu ChargeItemForm goc), hideInTable, khong required/nbdlCode', () => {
    const fields = commonLibraryTabConfigs.sfxm.fields;
    const names = fields.map((f) => f.name);
    expect(names.filter((n) => n === 'zxks')).toHaveLength(1);
    expect(names.indexOf('zxks')).toBe(names.indexOf('badlCode') + 1);
    expect(names.indexOf('pzwh')).toBe(names.indexOf('zxks') + 1); // dot-2536: sqlx sau co ssbz/tsbz/sfbz nhu form goc
    const zxks = fields.find((f) => f.name === 'zxks');
    expect(zxks).toMatchObject({
      label: 'Khoa thực hiện mặc định',
      type: 'select',
      optionsAction: 'Department_GetTreeSelectJson',
      hideInTable: true,
    });
    expect(zxks?.required).toBeUndefined();
    expect(names).not.toContain('nbdlCode');
    const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
    expect(tabs.split("name: 'zxks'").length - 1).toBe(1);
    expect(tabs).not.toContain("name: 'nbdlCode'");
  });

  it('backend/BFF san: entity+base prop zxks, GetForm/Submit scope *, allowlist Department rows, khong orgScope options', () => {
    for (const f of ['SysChargeItemEntity.cs', 'SysChargeItemBaseEntity.cs']) {
      const e = read(
        join(repoRoot, `Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/${f}`),
      );
      expect(e).toContain('public string zxks { get; set; }');
    }
    const api = read(
      join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs'),
    );
    expect(api).toContain('Svc<ISysChargeItemBaseRepo>().GetForm(keyValue.Value)');
    expect(api).toContain('var entity = Ent<SysChargeItemEntity>(r, old);');
    expect(api).toContain('ConvertEntity<SysChargeItemBaseEntity>(entity)');
    const actions = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(actions).toContain("'Department_GetTreeSelectJson': 'rows'");
    // backend Department dung Org(r) khong ScopeOrg -> khong cap orgScope
    const sys = read(
      join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys.cs'),
    );
    expect(sys).toContain('GetValidListByOrg(Org(r))');
    expect(COMMON_LIBRARY_OPTIONS_ACTIONS.has('Department_GetTreeSelectJson')).toBe(false);
  });

  it('fix-forward dot1321 exact: ypflCode sau ypflMc, mrpc/mryf sau mrjl, khop page 65 field (dot-1759 yp khang sinh)', () => {
    const page = read(join(appRoot, 'src/app/he-thong/thu-vien-chung/page.tsx'));
    const names = fieldsOf(page);
    expect(names).toHaveLength(65);
    expect(names.indexOf('ypflCode')).toBe(names.indexOf('ypflMc') + 1);
    expect(names.indexOf('mrpc')).toBe(names.indexOf('mrjl') + 1);
    expect(names.indexOf('mryf')).toBe(names.indexOf('mrpc') + 1);
    const t1321 = read(join(unitDir, 'dot1321-basehosp-shape-a.test.ts'));
    expect(t1321).toContain("'ypflMc', 'ypflCode', 'lsj'");
    expect(t1321).toContain("'mrjl', 'mrpc', 'mryf', 'gjybdm'");
  });
});
