// dot-1759: BaseHosp residual tab khang sinh yp/hc thu vien chung
// (xep chong dot-1749 4add49697; verify dot-1749 PASS tinh/
// CONDITIONAL, exact 52/36 dat, khong fix-forward). Goc HOSP.Web
// CommonLibrary/SysCommonMedicineAdd + SysCommonStuffAdd: radio
// isKss 1 Co/0 Khong checked 0 + hidden kssId, tab antibioticInfo
// chi khi isKss=1 (kssType1 required AntibioticType/GetSelectJson
// parentId rong, kssType2 parentId split[0], doi type suy qxjb,
// qxjb/jlfw/pcfw/DDDnum/DDDdw/kssjldw/xj/kp), preload
// /SysMedicine/GetKssById theo kssId, submit validate kssType1 +
// range, SaveKss /SysMedicine/SubmitKssForm truoc lay Id gan
// postData.kssId, isKss=0 kssId="", postData.OrganizeId='*'.
// FE truoc: yp/hc khong isKss/subfield (sua ban ghi "*" isKss=1
// khong xem/sua duoc tab, luu lai giu isKss/kssId cu qua merge
// old). Nay 13 field nhu 2 trang thuoc dot-1737 (isKss +
// 12 subfield showWhen/submitExclude/hideInTable, truoc audit)
// + medicineAntibiotic: true o ca yp inline va hc, libraryScope
// giu nguyen (thuoc ghi "*", Kss org session nhu goc, client
// khong gui libraryScope cho GetKssById/SubmitKssForm). Exact yp
// dot1321 52->65 co chu dich (guard dot1705/1714/1726/1737/1749
// cap nhat), sfxm dot1477 36 giu nguyen. Backend san, khong sua
// .cs: CommonLibrary GetFormJson select x.isKss,x.kssId tu
// xt_yp_base, UpdateEnityBaseProperties copy isKss/kssId,
// API GetKssById/SubmitKssForm Org(r), BFF row/ack/rows.
// Residual: Staff audit, zxks ScopeOrg. Khong Shell/HO71/
// uploadYB/ReportUrl/role-gate1480/SyncYbyp.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (e: unknown, fallback: string) =>
    e instanceof Error && e.message ? e.message : fallback,
}));

import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = (rel: string) => read(join(appRoot, 'src/app', rel, 'page.tsx'));
const hosp = (rel: string) => read(
    rel.startsWith('Newtouch.')
      ? join(repoRoot, 'Newtouch.HIS.Base', rel)
      : join(appRoot, 'fixtures/x34-web-snapshot', rel),
  );
const count = (src: string, needle: string) => src.split(needle).length - 1;

const NAMES = [
  'isKss', 'kssType1', 'kssType2', 'qxjb', 'jlfwks', 'jlfwjs',
  'pcfwks', 'pcfwjs', 'DDDnum', 'DDDdw', 'kssjldw', 'xj', 'kp',
];

describe('dot-1759 BaseHosp tab khang sinh yp/hc thu vien chung', () => {
  it('exact dot1321=60 khop page (dot-2581 A370: 65-5 cot-only duoi cu vao spread cot gridList1) + dot1477 sfxm=43 dot-2536 giu nguyen (parse bo comment //)', () => {
    const strip = (src: string) =>
      src
        .split('\n')
        .map((line) => line.split('//')[0])
        .join('\n');
    const quoted = (block: string) => [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    const t1321 = strip(read(join(unitDir, 'dot1321-basehosp-shape-a.test.ts')));
    const exact1321 = quoted(t1321.match(/thu-vien-chung[\s\S]*?toEqual\(\[([\s\S]*?)\]\);/)![1]);
    const pageNames = [...page('he-thong/thu-vien-chung').matchAll(/\{ name: '([^']+)'/g)].map(
      (m) => m[1],
    );
    expect(exact1321).toHaveLength(60);
    expect(exact1321).toEqual(pageNames);
    const at = pageNames.indexOf('isKss');
    expect(pageNames.slice(at, at + 13)).toEqual(NAMES);
    expect(pageNames[at + 13]).toBe('CreatorCode');
    const t1477 = strip(read(join(unitDir, 'dot1477-basehosp-commonlibrary-tabs.test.ts')));
    const exact1477 = quoted(t1477.match(/sfxm: \{[\s\S]*?fields: \[([\s\S]*?)\],\s*\},/)![1]);
    expect(exact1477).toHaveLength(43); // dot-2536 sfxm cot/form-only theo ChargeItemForm/gridList4 goc (36+7 trung ten)
    expect(exact1477).toContain('sfbz');
  });

  it('goc SysCommonMedicineAdd + SysCommonStuffAdd: isKss/tab/SaveKss/OrganizeId *', () => {
    for (const rel of [
      'Views/CommonLibrary/SysCommonMedicineAdd.cshtml',
      'Views/CommonLibrary/SysCommonStuffAdd.cshtml',
    ]) {
      const form = hosp(rel);
      expect(form).toContain('href="#antibioticInfo"');
      expect(form).toContain(
        '<input type="radio" name="isKss" class="optionsRadios formClearIgnore" value="1" />Có',
      );
      expect(form).toContain('checked="checked" value="0" />Không');
      expect(form).toContain('<input type="hidden" id="kssId" name="kssId"');
      expect(form).toContain('<div id="antibioticInfo"');
      expect(form).toContain(
        '<select id="kssType1" name="kssType1" class="form-control required">',
      );
      expect(form).toContain('url: "/AntibioticType/GetSelectJson"');
      expect(form).toContain('url: "/SysMedicine/GetKssById"');
      expect(form).toContain('setLevelInfo(data.kssLevel1TypeId, data.kssLevel2TypeId, data.qxjb);');
      expect(form).toContain(
        'if ($(\'input:radio[name=isKss]:checked\').val() == "1" && $("#kssType1").val() == "")',
      );
      expect(form).toContain('kssId = SaveKss();');
      expect(form).toContain('postData.kssId = kssId;');
      expect(form).toContain("postData.OrganizeId= '*';");
      expect(form).toContain('url: "/SysMedicine/SubmitKssForm"');
      for (const name of NAMES.slice(3)) {
        expect(form).toContain(`name="${name}"`);
      }
    }
  });

  it('FE tab yp inline: 13 field dung 1 lan, medicineAntibiotic + libraryScope', () => {
    const src = page('he-thong/thu-vien-chung');
    for (const name of NAMES) expect(count(src, `{ name: '${name}'`)).toBe(1);
    expect(src).not.toContain("{ name: 'kssId'");
    expect(count(src, 'medicineAntibiotic: true')).toBe(1);
    expect(src).toContain('libraryScope: true');
    expect(src).toContain("formAction: 'CommonLibrary_GetFormJson'");
    expect(src).toContain("submitAction: 'SysMedicine_SubmitForm'");
    expect(src).toContain(
      "{ name: 'kssType1', label: 'Phân loại kháng sinh cấp 1', type: 'select', required: true, hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true, optionsAction: 'AntibioticType_GetSelectJson', optionsParams: { parentId: '' } }",
    );
    expect(src).toContain("optionsDependsOn: 'kssType1', optionsDependsOnParam: 'parentId', optionsDependsOnSplit: '|'");
  });

  it('FE tab hc: 13 field truoc audit, medicineAntibiotic + libraryScope, sfdl/sfxm/yzpc khong isKss', () => {
    const hc = commonLibraryTabConfigs.hc;
    expect(hc.medicineAntibiotic).toBe(true);
    expect(hc.libraryScope).toBe(true);
    expect(hc.formAction).toBe('CommonLibrary_GetFormJson');
    expect(hc.submitAction).toBe('SysMedicine_SubmitForm');
    const names = hc.fields.map((f) => f.name);
    const at = names.indexOf('isKss');
    expect(names.slice(at, at + 13)).toEqual(NAMES);
    expect(names[at + 13]).toBe('CreatorCode');
    expect(names).not.toContain('kssId');
    for (const name of NAMES) expect(names.filter((n) => n === name)).toHaveLength(1);
    const byName = new Map(hc.fields.map((f) => [f.name, f]));
    expect(byName.get('isKss')).toMatchObject({
      label: 'Kháng sinh',
      type: 'select',
      hideInTable: true,
      defaultValue: '0',
    });
    expect(byName.get('kssType1')).toMatchObject({
      required: true,
      hideInTable: true,
      submitExclude: true,
      optionsAction: 'AntibioticType_GetSelectJson',
      optionsParams: { parentId: '' },
      showWhen: { field: 'isKss', equals: '1' },
    });
    expect(byName.get('kssType2')).toMatchObject({
      submitExclude: true,
      optionsDependsOn: 'kssType1',
      optionsDependsOnParam: 'parentId',
      optionsDependsOnSplit: '|',
    });
    for (const name of NAMES.slice(1)) {
      expect(byName.get(name)?.submitExclude).toBe(true);
      expect(byName.get(name)?.hideInTable).toBe(true);
      expect(byName.get(name)?.showWhen).toEqual({ field: 'isKss', equals: '1' });
    }
    for (const key of ['sfdl', 'sfxm', 'yzpc'] as const) {
      expect(commonLibraryTabConfigs[key].medicineAntibiotic).toBeUndefined();
      expect(commonLibraryTabConfigs[key].fields.map((f) => f.name)).not.toContain('isKss');
    }
    expect(commonLibraryTabConfigs.sfxm.fields).toHaveLength(43); // dot-2536 sfxm cot/form-only theo goc (36+7)
  });

  it('client/BFF: Kss khong libraryScope, orgScope chi form/submit thu vien', () => {
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain(
      "const kss = await bffGet('SysMedicine_GetKssById', { Id: init.kssId });",
    );
    expect(client).toContain("const kssData = await bffPost('SysMedicine_SubmitKssForm', {");
    expect(client).toContain('entity.kssId = kssId;');
    expect(client).toContain("entity.kssId = '';");
    expect(client).not.toContain("'SysMedicine_GetKssById', { Id: init.kssId, ...libraryScopePayload");
    const bff = read(join(appRoot, 'src/lib/base-bff.ts'));
    expect(bff).toContain("'SysMedicine_SubmitForm',");
    expect(bff).not.toContain("'SysMedicine_SubmitKssForm',");
    expect(bff).not.toContain("'SysMedicine_GetKssById',");
    expect(bff).not.toContain("'AntibioticType_GetSelectJson',");
    const actions = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(actions).toContain("'SysMedicine_GetKssById': 'row'");
    expect(actions).toContain("'SysMedicine_SubmitKssForm': 'ack'");
    expect(actions).toContain("'AntibioticType_GetSelectJson': 'rows'");
  });

  it('backend san: GetFormJson Base isKss/kssId + Base copy + Kss Org(r), khong sua .cs', () => {
    const dmn = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/SystemManage/CommonLibrayDmnService.cs',
    );
    expect(dmn).toContain('FROM xt_yp_base(NOLOCK) x');
    expect(dmn).toContain('x.isKss,x.kssId');
    const med = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/SysMedicineDmnService.cs',
    );
    expect(count(med, 'modelyp.isKss = model.isKss;')).toBe(3);
    expect(count(med, 'modelyp.kssId = model.kssId;')).toBe(3);
    expect(med).toContain('UpdateEnityBaseProperties(SysMedicineBaseEntity modelyp');
    const baseEntity = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/PharmacyDrugStorage/SysMedicineBaseEntity.cs',
    );
    expect(baseEntity).toContain('public string isKss { get; set; }');
    expect(baseEntity).toContain('public string kssId { get; set; }');
    const api = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Pharmacy.cs');
    expect(api).toContain('[HttpPost("SysMedicine_GetKssById")]');
    expect(api).toContain('[HttpPost("SysMedicine_SubmitKssForm")]');
    expect(api).toContain('entity.OrganizeId = Org(r);');
    expect(api).toContain('Svc<ICommonLibraryDmnService>().GetFormJson(keyValue.Value)');
  });
});
