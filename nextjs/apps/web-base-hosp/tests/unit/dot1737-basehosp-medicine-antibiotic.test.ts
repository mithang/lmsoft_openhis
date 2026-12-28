// dot-1737: BaseHosp residual isKss/kssId + tab khang sinh 2 trang
// thuoc (xep chong dot-1726 c1d6f486b; verify dot-1726 PASS tinh/
// CONDITIONAL, exact 52/36 dat, khong fix-forward).
// Goc HOSP.Web SysMedicine/SysMedicineAdd: radio isKss 1 Co/0 Khong
// (checked 0) + hidden kssId, tab #antibioticInfo chi mo khi
// isKss=1: kssType1 required bindSelect /AntibioticType/GetSelectJson
// {parentId:""} option id="Id|qxjb", kssType2 bindSelect
// {parentId:kssType1.split("|")[0]}, doi type1/type2 suy
// qxjb=split("|")[1] (type1 rong -> 0), qxjb select 0/1/2,
// jlfwks/jlfwjs, pcfwks/pcfwjs, DDDnum/DDDdw, kssjldw, xj, kp radio
// 1/0 checked 0. Preload sua: GetFormJson co isKss/kssId, kssId
// khac rong thi /SysMedicine/GetKssById {Id} nap kssLevel1/2TypeId,
// qxjb, jlfwBegin/End, pcfwBegin/End, DDDnum/DDDdw, xj, kp,
// kssjldw. Submit: validate kssType1 khi isKss=1 + khoang lieu/
// tan suat min<=max, SaveKss truoc (/SysMedicine/SubmitKssForm,
// Id=kssId cu) lay Id gan postData.kssId, isKss=0 thi kssId="".
// FE truoc: khong isKss/subfield (sua thuoc khang sinh mat thong
// tin tab, isKss/kssId giu nguyen qua Ent merge old). Nay
// medicineAntibiotic + 13 field (isKss + 12 subfield showWhen
// isKss=1 submitExclude hideInTable) o thuoc + danh-muc-thuoc,
// co che BaseCrudClient: optionsDependsOnParam/Split (parentId=
// split("|")[0]), derive qxjb khi doi type, preload GetKssById,
// SubmitKssForm truoc + entity.kssId, range validate.
// Backend san, khong sua .cs: SysMedicineVO/entity isKss/kssId,
// GetFormJson select x.isKss,x.kssId, SubmitMedicine 3 duong ghi
// isKss/kssId, API SysMedicine_GetKssById/SubmitKssForm (Ok("",{id})),
// AntibioticType_GetSelectJson id=Id|qxjb, BFF allowlist ca 3
// (row/ack/rows). Kss org session nhu goc, khong libraryScope.
// Residual: tab khang sinh form thu vien chung yp/hc (SysCommon
// MedicineAdd/SysCommonStuffAdd cung co) chua lam de giu exact
// dot1321 52 nguyen theo steer controller; Staff audit, sn rong,
// zxks ScopeOrg. Khong Shell/HO71/uploadYB/ReportUrl/role-gate1480.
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

import {
  antibioticAckId,
  antibioticFormFromKss,
  antibioticKssEntity,
  antibioticQxjbFromType,
  antibioticRangeError,
  fieldVisibleInForm,
  type BaseField,
} from '../../src/components/BaseCrudClient';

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

const FIELDS = [
  "{ name: 'isKss', label: 'Kháng sinh', type: 'select', hideInTable: true, defaultValue: '0', options: [{ value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }",
  "{ name: 'kssType1', label: 'Phân loại kháng sinh cấp 1', type: 'select', required: true, hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true, optionsAction: 'AntibioticType_GetSelectJson', optionsParams: { parentId: '' } }",
  "{ name: 'kssType2', label: 'Phân loại kháng sinh cấp 2', type: 'select', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true, optionsAction: 'AntibioticType_GetSelectJson', optionsDependsOn: 'kssType1', optionsDependsOnParam: 'parentId', optionsDependsOnSplit: '|' }",
  "{ name: 'qxjb', label: 'Cấp quyền kháng sinh', type: 'select', hideInTable: true, defaultValue: '0', showWhen: { field: 'isKss', equals: '1' }, submitExclude: true, options: [{ value: '0', label: 'Thuốc dùng không hạn chế' }, { value: '1', label: 'Thuốc dùng hạn chế' }, { value: '2', label: 'Thuốc sử dụng đặc biệt' }] }",
  "{ name: 'jlfwks', label: 'Liều một lần từ', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }",
  "{ name: 'jlfwjs', label: 'Liều một lần đến', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }",
  "{ name: 'pcfwks', label: 'Phạm vi tần suất từ (lần/giờ)', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }",
  "{ name: 'pcfwjs', label: 'Phạm vi tần suất đến (lần/giờ)', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }",
  "{ name: 'DDDnum', label: 'Giá trị DDD', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }",
  "{ name: 'DDDdw', label: 'Đơn vị DDD', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }",
  "{ name: 'kssjldw', label: 'Đơn vị liều kháng sinh (g)', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }",
  "{ name: 'xj', label: 'Hiệu giá (mg)', type: 'number', step: 'any', hideInTable: true, showWhen: { field: 'isKss', equals: '1' }, submitExclude: true }",
  "{ name: 'kp', label: 'Bình rỗng', type: 'select', hideInTable: true, defaultValue: '0', showWhen: { field: 'isKss', equals: '1' }, submitExclude: true, options: [{ value: '1', label: 'Có' }, { value: '0', label: 'Không' }] }",
];

describe('dot-1737 BaseHosp tab khang sinh isKss/kssId 2 trang thuoc', () => {
  it('exact dot1321=60 (dot-2581 A370 cot-only spread, 65-5) khop page + dot1477 sfxm=43 dot-2536 khong vo (parse bo comment //)', () => {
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
    const t1477 = strip(read(join(unitDir, 'dot1477-basehosp-commonlibrary-tabs.test.ts')));
    const exact1477 = quoted(t1477.match(/sfxm: \{[\s\S]*?fields: \[([\s\S]*?)\],\s*\},/)![1]);
    expect(exact1477).toHaveLength(43); // dot-2536 sfxm cot/form-only theo ChargeItemForm/gridList4 goc (36+7 trung ten)
    expect(exact1477).toContain('sfbz');
  });

  it('goc SysMedicineAdd: isKss/kssId + tab + bindSelect + SaveKss truoc', () => {
    const form = hosp('Views/SysMedicine/SysMedicineAdd.cshtml');
    expect(form).toContain('<input type="radio" name="isKss" class="optionsRadios formClearIgnore" value="1" />Có');
    expect(form).toContain('checked="checked" value="0" />Không');
    expect(form).toContain('<input type="hidden" id="kssId" name="kssId"');
    expect(form).toContain('<div id="antibioticInfo"');
    expect(form).toContain('<select id="kssType1" name="kssType1" class="form-control required">');
    expect(form).toContain('<select id="kssType2" name="kssType2" class="form-control">');
    expect(form).toContain('url: "/AntibioticType/GetSelectJson"');
    expect(form).toContain('param: { parentId: "" }');
    expect(form).toContain('parentId = typeval.split("|")[0];');
    expect(form).toContain('qxjb = typeval.split("|")[1];');
    for (const name of ['qxjb', 'jlfwks', 'jlfwjs', 'pcfwks', 'pcfwjs', 'DDDnum', 'DDDdw', 'kssjldw', 'xj', 'kp']) {
      expect(form).toContain(`name="${name}"`);
    }
    expect(form).toContain('url: "/SysMedicine/GetKssById"');
    expect(form).toContain('setLevelInfo(data.kssLevel1TypeId, data.kssLevel2TypeId, data.qxjb);');
    expect(form).toContain('if ($(\'input:radio[name=isKss]:checked\').val() == "1" && $("#kssType1").val() == "")');
    expect(form).toContain('kssId = SaveKss();');
    expect(form).toContain('postData.kssId = kssId;');
    expect(form).toContain('url: "/SysMedicine/SubmitKssForm"');
    expect(form).toContain('kssData.kssLevel1TypeId = typeval1.split("|")[0];');
    const grid = hosp('Views/SysMedicine/Index.cshtml');
    for (const col of ['isKss', 'kssType1', 'qxjb', 'DDDnum']) {
      expect(grid).not.toContain(`name: '${col}'`);
    }
  });

  it('FE 2 trang thuoc: 13 field dung 1 lan, medicineAntibiotic, thu tu truoc audit', () => {
    for (const rel of ['du-lieu-co-ban/thuoc', 'du-lieu-co-ban/danh-muc-thuoc']) {
      const src = page(rel);
      for (const f of FIELDS) expect(count(src, f)).toBe(1);
      expect(count(src, 'medicineAntibiotic: true')).toBe(1);
      expect(src).not.toContain("{ name: 'kssId'");
      const names = [...src.matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);
      const at = names.indexOf('isKss');
      expect(names.slice(at, at + 13)).toEqual([
        'isKss', 'kssType1', 'kssType2', 'qxjb', 'jlfwks', 'jlfwjs',
        'pcfwks', 'pcfwjs', 'DDDnum', 'DDDdw', 'kssjldw', 'xj', 'kp',
      ]);
      expect(names[at + 13]).toBe('CreatorCode');
    }
    // dot-1759: yp/hc da them tab khang sinh, exact 52->65 co chu dich
    expect(page('he-thong/thu-vien-chung')).toContain("name: 'isKss'");
    const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
    expect(tabs).toContain("name: 'isKss'");
  });

  it('helper: qxjb derive, preload map, Kss entity, ack id, range, showWhen', () => {
    expect(antibioticQxjbFromType('kssType1', 'abc|2')).toBe('2');
    expect(antibioticQxjbFromType('kssType1', '')).toBe('0');
    expect(antibioticQxjbFromType('kssType2', 'def|1')).toBe('1');
    expect(antibioticQxjbFromType('kssType2', '')).toBeNull();
    expect(antibioticQxjbFromType('ypmc', 'x|1')).toBeNull();
    expect(
      antibioticFormFromKss({
        kssLevel1TypeId: 'a', kssLevel2TypeId: 'b', qxjb: '1',
        jlfwBegin: 0.5, jlfwEnd: 1, pcfwBegin: 6, pcfwEnd: 8,
        DDDnum: 2, DDDdw: 'g', kssjldw: 'g', xj: 500, kp: '1',
      }),
    ).toEqual({
      kssType1: 'a|1', kssType2: 'b|1', qxjb: '1', jlfwks: '0,5',
      jlfwjs: '1', pcfwks: '6', pcfwjs: '8', DDDnum: '2', DDDdw: 'g',
      kssjldw: 'g', xj: '500', kp: '1',
    });
    expect(antibioticFormFromKss(null)).toEqual({});
    expect(
      antibioticKssEntity({
        kssId: 'k1', kssType1: 'a|1', kssType2: '', qxjb: '1',
        jlfwks: '0,5', jlfwjs: '', pcfwks: '6', pcfwjs: '8',
        DDDnum: '', DDDdw: ' g ', kssjldw: '', xj: '500', kp: '0',
      }),
    ).toEqual({
      Id: 'k1', kssLevel1TypeId: 'a', qxjb: '1', jlfwBegin: 0.5,
      pcfwBegin: 6, pcfwEnd: 8, DDDdw: 'g', xj: 500, kp: '0',
    });
    expect(antibioticAckId({ result: { id: 'k9', message: '' } })).toBe('k9');
    expect(antibioticAckId({ result: 'k8' })).toBe('k8');
    expect(antibioticAckId({ result: { message: '' } })).toBe('');
    expect(antibioticRangeError({ isKss: '1', jlfwks: '2', jlfwjs: '1' })).toContain('liều tối thiểu');
    expect(antibioticRangeError({ isKss: '1', pcfwks: '9', pcfwjs: '8' })).toContain('tần suất tối thiểu');
    expect(antibioticRangeError({ isKss: '0', jlfwks: '2', jlfwjs: '1' })).toBeNull();
    expect(antibioticRangeError({ isKss: '1', jlfwks: '1', jlfwjs: '' })).toBeNull();
    const sub: BaseField = {
      name: 'kssType1', label: 'x', showWhen: { field: 'isKss', equals: '1' },
    };
    expect(fieldVisibleInForm(sub, { isKss: '1' })).toBe(true);
    expect(fieldVisibleInForm(sub, { isKss: '0' })).toBe(false);
  });

  it('client wiring: preload GetKssById, SaveKss truoc, depends parentId split', () => {
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain("bffGet('SysMedicine_GetKssById', { Id: init.kssId })");
    expect(client).toContain("bffPost('SysMedicine_SubmitKssForm', {");
    expect(client).toContain('entity: antibioticKssEntity(form)');
    expect(client).toContain('entity.kssId = kssId;');
    expect(client).toContain("entity.kssId = '';");
    expect(client).toContain('if (submitted.include && !f.submitExclude)'); // dot-1749 fieldSubmitValue
    expect(client).toContain('[dependsParam || dependsOn]: parentValue');
    expect(client).toContain('rawParentValue.split(dependsSplit)[0]');
    expect(client).toContain('antibioticQxjbFromType(f.name, e.target.value)');
    expect(client).toContain('antibioticRangeError(form)');
  });

  it('backend/BFF san: VO/entity/API/BFF allowlist, khong sua .cs', () => {
    const pharmacy = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Pharmacy.cs');
    expect(pharmacy).toContain('[HttpPost("SysMedicine_GetKssById")]');
    expect(pharmacy).toContain('[HttpPost("SysMedicine_SubmitKssForm")]');
    expect(pharmacy).toContain('return Ok("", new { id = getId });');
    expect(pharmacy).toContain('[HttpPost("AntibioticType_GetSelectJson")]');
    expect(pharmacy).toContain('new { id = item.Id + "|" + item.qxjb, text = item.typeName }');
    const vo = hosp('Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysMedicineVO.cs');
    expect(vo).toContain('public string isKss { get; set; }');
    expect(vo).toContain('public string kssId { get; set; }');
    const dmn = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/SysMedicineDmnService.cs',
    );
    expect(dmn).toContain('x.isKss,x.kssId');
    expect(count(dmn, 'modelyp.isKss = model.isKss;')).toBe(3);
    expect(count(dmn, 'modelyp.kssId = model.kssId;')).toBe(3);
    const actions = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(actions).toContain("'SysMedicine_GetKssById': 'row'");
    expect(actions).toContain("'SysMedicine_SubmitKssForm': 'ack'");
    expect(actions).toContain("'AntibioticType_GetSelectJson': 'rows'");
  });
});
