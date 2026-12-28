// dot-1726: BaseHosp residual ypsxCode/sfdlCode/kssCode dieu kien
// uy-quyen-thuoc chac chan (xep chong dot-1714 8693c74f5; verify
// dot-1714 PASS tinh/CONDITIONAL, exact 52/36 dat, khong
// fix-forward code/test).
// Goc HOSP.Web SysMedicineAuthority/Form: rel_lxcode 1/2/3 doi
// div_ypsx/div_sfdl/div_kss (getSelectByLx), 3 select required:
// ypsxCode EnumYpsx (DropDownList selected Mzyp=9, 4/5/6),
// sfdlCode bindSelect ChargeCategory/GetTreeSelectJson theo
// OrganizeId, kssCode EnumKss (selected Fxzsyyw=0, 1/2);
// rel_value input display:none, submitForm suy rel_value tu div
// dang hien + rel_lxywcode/rel_lxywdesc (tsypbz/Thuoc dac biet,
// sfdlCode/Nhom thu phi lon, kssCode/Khang sinh); preload
// optionValue=data.rel_value chi ap vao div dung loai. FE truoc
// chi rel_value text tu do required (go ma tho, khong suy
// rel_lxyw*). Nay co che generic BaseCrudClient showWhen +
// submitAsEntity + submitDerived + preloadFrom: chi div dung
// loai render/validate/gui, entity nhan rel_value + rel_lxyw*
// dung goc, preload chi nap rel_value vao field dung loai (field
// khac giu defaultValue nhu select goc giu selected mac dinh khi
// doi loai). rel_value thanh cot-only hideInForm (luoi goc chi
// rel_lxname/rel_name, cot rel_value giu nhu truoc). Backend san,
// khong sua .cs: entity co rel_value/rel_lxywcode/rel_lxywdesc,
// API GetFormJson tra entity, SubmitForm Ent merge old +
// ForceIdentity org session (sfdlCode options theo org session
// nhu cac trang sfxm, thay OrganizeId chon tay o form goc), BFF
// allowlist ChargeCategory rows da co.
// Residual giu nguyen: isKss/kssId + tab khang sinh, Staff audit,
// sn rong, zxks options organizeId="*" can backend ScopeOrg.
// Khong dung Shell/HO71/uploadYB/ReportUrl/role gate dot-1480.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  conditionalPreloadValue,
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

const YPSX =
  "{ name: 'ypsxCode', label: 'Thuốc đặc biệt', type: 'select', required: true, hideInTable: true, defaultValue: '9', showWhen: { field: 'rel_lxcode', equals: '1' }, preloadFrom: 'rel_value', submitAsEntity: 'rel_value', submitDerived: { rel_lxywcode: 'tsypbz', rel_lxywdesc: 'Thuốc đặc biệt' }, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '9', label: 'Thuốc gây mê' }, { value: '4', label: 'Thuốc độc' }, { value: '5', label: 'Thuốc hướng thần loại 1' }, { value: '6', label: 'Thuốc hướng thần loại 2' }] }";
const SFDL =
  "{ name: 'sfdlCode', label: 'Nhóm thu phí lớn', type: 'select', required: true, hideInTable: true, showWhen: { field: 'rel_lxcode', equals: '2' }, preloadFrom: 'rel_value', submitAsEntity: 'rel_value', submitDerived: { rel_lxywcode: 'sfdlCode', rel_lxywdesc: 'Nhóm thu phí lớn' }, optionsAction: 'ChargeCategory_GetTreeSelectJson' }";
const KSS =
  "{ name: 'kssCode', label: 'Kháng sinh', type: 'select', required: true, hideInTable: true, defaultValue: '0', showWhen: { field: 'rel_lxcode', equals: '3' }, preloadFrom: 'rel_value', submitAsEntity: 'rel_value', submitDerived: { rel_lxywcode: 'kssCode', rel_lxywdesc: 'Kháng sinh' }, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Thuốc dùng không hạn chế' }, { value: '1', label: 'Thuốc dùng hạn chế' }, { value: '2', label: 'Thuốc sử dụng đặc biệt' }] }";

describe('dot-1726 BaseHosp uy-quyen-thuoc field dieu kien theo rel_lxcode', () => {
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

  it('goc Form: 3 div dieu kien + enum + suy rel_value/rel_lxyw* khi submit', () => {
    const form = hosp('Views/SysMedicineAuthority/Form.cshtml');
    for (const div of ['div_ypsx', 'div_sfdl', 'div_kss']) {
      expect(form).toContain(`<tr id="${div}">`);
    }
    expect(form).toContain(
      '@Html.DropDownList("ypsxCode", Newtouch.Infrastructure.EnumYpsx.Mzyp.ToDescSelectList(((int)Newtouch.Infrastructure.EnumYpsx.Mzyp)), "==Vui lòng chọn==", new { @class = "form-control required" })',
    );
    expect(form).toContain(
      '@Html.DropDownList("kssCode", Newtouch.Infrastructure.EnumKss.Fxzsyyw.ToDescSelectList(((int)Newtouch.Infrastructure.EnumKss.Fxzsyyw)), "==Vui lòng chọn==", new { @class = "form-control required" })',
    );
    expect(form).toContain('<select id="sfdlCode" name="sfdlCode" class="form-control required">');
    expect(form).toContain('url: "/ChargeCategory/GetTreeSelectJson?organizeId=" + organizeId,');
    expect(form).toContain(
      '<input id="rel_value" name="rel_value" type="text" class="form-control" placeholder="" style="display:none;"/>',
    );
    expect(form).toContain('postData.rel_value = $("#ypsxCode").val();');
    expect(form).toContain('postData.rel_lxywcode = "tsypbz";');
    expect(form).toContain('postData.rel_value = $("#sfdlCode").val();');
    expect(form).toContain('postData.rel_lxywcode = "sfdlCode";');
    expect(form).toContain('postData.rel_value = $("#kssCode").val();');
    expect(form).toContain('postData.rel_lxywcode = "kssCode";');
    expect(form).toContain('optionValue = data.rel_value;');
    const enums = hosp('Newtouch.HIS.Base.Infrastructure/Infrastructure/EnumDB.cs');
    for (const frag of [
      'Mzyp = 9',
      'Dxyp = 4',
      'Jyyp = 5',
      'Jeyp = 6',
      'Fxzsyyw = 0',
      'Xzsyyw = 1',
      'Tssyyw = 2',
    ]) {
      expect(enums).toContain(frag);
    }
  });

  it('FE uy-quyen-thuoc: 3 field dieu kien exact, rel_value cot-only, thu tu dung form goc', () => {
    const src = page('thanh-toan/uy-quyen-thuoc');
    expect(src).toContain(YPSX);
    expect(src).toContain(SFDL);
    expect(src).toContain(KSS);
    expect(src).toContain("{ name: 'rel_value', label: 'Giá trị liên hệ', hideInForm: true, hideInTable: true }");
    expect(src).not.toContain("{ name: 'rel_value', label: 'Giá trị liên hệ', required: true }");
    const names = [...src.matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);
    expect(names).toEqual([
      'qxCode',
      'qxmc',
      'rel_lxcode',
      'rel_lxname',
      'ypsxCode',
      'sfdlCode',
      'kssCode',
      'rel_value',
      'rel_name',
      'zt',
      'CreatorCode',
      'CreateTime',
      'LastModifierCode',
      'LastModifyTime',
    ]);
  });

  it('helper: chi field dung loai hien + preload rel_value dung loai, khac loai giu default', () => {
    const ypsx: BaseField = {
      name: 'ypsxCode',
      label: 'Thuốc đặc biệt',
      defaultValue: '9',
      showWhen: { field: 'rel_lxcode', equals: '1' },
      preloadFrom: 'rel_value',
    };
    const sfdl: BaseField = {
      name: 'sfdlCode',
      label: 'Nhóm thu phí lớn',
      showWhen: { field: 'rel_lxcode', equals: '2' },
      preloadFrom: 'rel_value',
    };
    const kss: BaseField = {
      name: 'kssCode',
      label: 'Kháng sinh',
      defaultValue: '0',
      showWhen: { field: 'rel_lxcode', equals: '3' },
      preloadFrom: 'rel_value',
    };
    const plain: BaseField = { name: 'qxCode', label: 'Mã ủy quyền' };
    expect(fieldVisibleInForm(plain, {})).toBe(true);
    expect(fieldVisibleInForm(ypsx, { rel_lxcode: '1' })).toBe(true);
    expect(fieldVisibleInForm(ypsx, { rel_lxcode: '2' })).toBe(false);
    expect(fieldVisibleInForm(sfdl, { rel_lxcode: '2' })).toBe(true);
    expect(fieldVisibleInForm(kss, {})).toBe(false);
    // preload: ban ghi loai 2 rel_value=01 -> chi sfdlCode nhan,
    // ypsx/kss giu default goc 9/0 khi doi loai
    const src = { rel_lxcode: '2', rel_value: '01' };
    expect(conditionalPreloadValue(sfdl, src)).toBe('01');
    expect(conditionalPreloadValue(ypsx, src)).toBe('9');
    expect(conditionalPreloadValue(kss, src)).toBe('0');
    expect(conditionalPreloadValue(ypsx, { rel_lxcode: '1', rel_value: 5 })).toBe('5');
    expect(conditionalPreloadValue(kss, { rel_lxcode: '3', rel_value: null })).toBe('0');
    expect(conditionalPreloadValue(sfdl, { rel_lxcode: '2' })).toBe('');
  });

  it('co che client: an khong validate/gui, gui rel_value + rel_lxyw* suy ra', () => {
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain('showWhen?: { field: string; equals: string };');
    expect(client).toContain('submitAsEntity?: string;');
    expect(client).toContain('submitDerived?: Record<string, string>;');
    expect(client).toContain('preloadFrom?: string;');
    expect(client).toContain('if (!fieldVisibleInForm(f, form)) continue;');
    expect(client).toContain(".filter((f) => formMode === 'details' || fieldVisibleInForm(f, form))");
    expect(client).toContain('entity[f.submitAsEntity ?? f.name] = value;');
    expect(client).toContain('if (f.submitDerived) Object.assign(entity, f.submitDerived);');
    expect(client).toContain('init[f.name] = conditionalPreloadValue(f, src);');
  });

  it('backend/BFF san: entity rel_lxyw* + SubmitForm Ent/ForceIdentity + allowlist rows', () => {
    const entity = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysMedicineAuthorityEntity.cs',
    );
    expect(entity).toContain('public string rel_value { get; set; }');
    expect(entity).toContain('public string rel_lxywcode { get; set; }');
    expect(entity).toContain('public string rel_lxywdesc { get; set; }');
    const api = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs');
    expect(api).toContain('[HttpPost("SysMedicineAuthority_SubmitForm")]');
    expect(api).toContain('var entity = Ent<SysMedicineAuthorityEntity>(r, old);');
    const actions = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(actions).toContain("'ChargeCategory_GetTreeSelectJson': 'rows',");
    expect(actions).toContain("'SysMedicineAuthority_SubmitForm': 'ack',");
  });
});
