// dot-1880: BaseHosp residual Thuoc/SysMedicine (xep chong dot-1872
// efeba9f62; dot-1872-verify chua xuat hien truoc commit, khong
// fix-forward). Goc HOSP.Web SysMedicine/Index: panel loc select zt
// ('' Tat ca selected/0 Vo hieu/1 Hieu luc) + o Phan loai thuoc
// ypflMc/ypflCode (floating chon ma) + keyword Ten/Ma/Ma dau chu,
// postData gui keyword/organizeId/zt/ypflCode; luoi+form py Ma dau
// chu. FE truoc khong searchFields nen thieu han ca 2 loc du API
// SysMedicine_GetGridJson doc P zt + P ypflCode va service loc
// x.zt=@zt / d.ypflCode=@ypflCode khi khong rong. Nay page khai
// searchField zt KHONG defaultValue (mac dinh Tat ca nhu goc, khac
// ChargeCategory/SysChargeItem mac dinh Hieu luc) + ypflCode select
// FK SysMedicineClassification_GetListSelectJson (value ypflCode/
// label ypflmc nhu field form, option tinh '' Tat ca dung dau,
// live options qua duong dot-1872), kem nhan py Ma dau chu theo
// luoi+form goc (pin dot1340 cap nhat). Backend san khong sua .cs.
// Exact yp dot1321 65 + sfxm dot1477 36 giu nguyen (khong dung
// thu-vien-chung/CommonLibraryTabs). Khong Shell/HO71/uploadYB/
// ReportUrl/role-gate1480/SyncYbyp/AuthToken/gate org ScopeOrg.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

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
const names = (src: string) => [...src.matchAll(/\{\s*name: '([^']+)'/g)].map((m) => m[1]);

describe('dot-1880 BaseHosp loc zt/ypflCode + nhan py Thuoc', () => {
  it('exact dot1321=65 khop page + dot1477 sfxm=43 dot-2536 giu nguyen (parse bo comment //)', () => {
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
    expect(exact1477).toHaveLength(43); // dot-2536 sfxm cot/form-only theo ChargeItemForm/gridList4 goc (36+7 trung ten)
    expect(exact1477).toContain('sfbz');
  });

  it('goc Index/Add: zt mac dinh Tat ca + ypflCode loc + postData + py Ma dau chu', () => {
    const idx = hosp('Views/SysMedicine/Index.cshtml');
    expect(idx).toContain('Trạng thái hiệu lực:');
    expect(idx).toContain('<select id="zt" name="zt" class="form-control">');
    expect(idx).toContain('<option value="" selected="selected">Tất cả</option>');
    expect(idx).toContain('<option value="0">Vô hiệu</option>');
    expect(idx).toContain('<option value="1">Hiệu lực</option>');
    expect(idx).toContain('Phân loại thuốc:');
    expect(idx).toContain('id="ypflCode" name="ypflCode"');
    expect(idx).toContain('zt: $("#zt").val(), ypflCode:');
    expect(idx).toContain("{ label: 'Mã đầu chữ', name: 'py'");
    const form = hosp('Views/SysMedicine/SysMedicineAdd.cshtml');
    expect(form).toContain('Mã đầu chữ:');
  });

  it('FE page: searchFields zt khong default + ypflCode FK + nhan py goc', () => {
    const src = page('du-lieu-co-ban/thuoc');
    expect(src).toContain(
      "searchFields: [{ name: 'zt', label: 'Trạng thái hiệu lực', type: 'select', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: 'Vô hiệu' }, { value: '1', label: 'Hiệu lực' }] }, { name: 'ypflCode', label: 'Phân loại thuốc', type: 'select', optionsAction: 'SysMedicineClassification_GetListSelectJson', optionsValueField: 'ypflCode', optionsLabelField: 'ypflmc', options: [{ value: '', label: 'Tất cả' }] }]",
    );
    // Mac dinh Tat ca nhu goc: searchField zt khong defaultValue.
    expect(src).not.toContain("name: 'zt', label: 'Trạng thái hiệu lực', type: 'select', defaultValue");
    expect(src).toContain("{ name: 'py', label: 'Mã đầu chữ' , required: true}");
    expect(src).not.toContain('Mã vần');
    // zt loc + zt cot/form = 2; ypflCode loc + ypflCode form = 2.
    expect(names(src).filter((n) => n === 'zt')).toHaveLength(2);
    expect(names(src).filter((n) => n === 'ypflCode')).toHaveLength(2);
    // Field form ypflCode + pharmacy/antibiotic nguyen.
    expect(src).toContain(
      "{ name: 'ypflCode', label: 'Phân loại thuốc', type: 'select', hideInTable: true, optionsAction: 'SysMedicineClassification_GetListSelectJson', optionsValueField: 'ypflCode', optionsLabelField: 'ypflmc' }",
    );
    expect(src).toContain('pharmacyEmpowerment: true, medicineAntibiotic: true');
  });

  it('client: live options searchFields + select change tu load, rong bo param', () => {
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain('[...config.fields, ...(config.searchFields ?? [])]');
    expect(client).toContain('...(dictOptions[f.name] ?? []).filter(');
    expect(client).toContain('void load(1, appliedKeyword, nextApplied);'); // dot-1994: dot-1962 applied, khong keo draft keyword
  });

  it('backend san: API doc P zt/ypflCode, service loc khi khong rong', () => {
    const api = hosp(
      'Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Pharmacy.cs',
    );
    expect(api).toContain('P(r, "zt"), P(r, "ypflCode"), Keyword(r)');
    const svc = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/SysMedicineDmnService.cs',
    );
    expect(svc).toContain('sql += " and x.zt=@zt";');
    expect(svc).toContain('sql += " and d.ypflCode=@ypflCode";');
    const catalog = hosp(
      'Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Catalog.cs',
    );
    expect(catalog).toContain('[HttpPost("SysMedicineClassification_GetListSelectJson")]');
  });
});
