// dot-1844: BaseHosp residual loc Don thuoc dien tu genname/
// medListCodg (xep chong dot-1836 bacd402a1; dot-1836-verify chua
// co luc mo vong, khong fix-forward bat buoc trong report
// dot-1836, khong revert px Khoa duoc/Description Nguoi dung).
// Goc HOSP.Web Views/SysMedicineElectronicPrescription/Index.cshtml
// panel loc: input text genname 'Ten thuoc' + medListCodg 'Ma BHYT
// quoc gia', postData gui dung 2 param nay (kem listType/zt select
// + btn_sync localhost YB — khong mo o dot nay: renderer
// searchFields chi text, sync BHYT excluded). FE truoc: khong
// searchFields, chi o Tu khoa mac dinh gui params.keyword ma API
// SysMedicineElectronicPrescription_GetGridJson khong doc keyword
// (chi P genname/medListCodg/listType/zt) nen loc chet. Nay
// hideKeyword + searchFields genname/medListCodg dung thu tu/nhan
// loc goc. Backend san, khong sua .cs: API P(r,"genname")/
// P(r,"medListCodg") -> GetPaginationList like @genname (genname
// or regName) + like @medListCodg, VO co ca 2 prop, BFF paged san
// va sanitize khong cat 2 param. Exact yp dot1321 65 + sfxm
// dot1477 36 giu nguyen. Residual: cot luoi con thieu (regName..
// endtime), loc select listType/zt, gate org Module, Staff audit,
// zxks ScopeOrg. Khong Shell/HO71/uploadYB/ReportUrl/role-
// gate1480/SyncYbyp/AuthToken/btn_sync.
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
const count = (src: string, needle: string) => src.split(needle).length - 1;
const names = (src: string) => [...src.matchAll(/\{\s*name: '([^']+)'/g)].map((m) => m[1]);

describe('dot-1844 BaseHosp loc Don thuoc dien tu genname/medListCodg', () => {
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

  it('goc Index loc text genname/medListCodg + postData gui dung 2 param', () => {
    const idx = hosp(
      'Views/SysMedicineElectronicPrescription/Index.cshtml',
    );
    expect(idx).toContain('Tên thuốc:');
    expect(idx).toContain('<input id="genname" type="text" class="form-control" />');
    expect(idx).toContain('Mã BHYT quốc gia:');
    expect(idx).toContain('<input id="medListCodg" type="text" class="form-control" />');
    expect(idx.indexOf('id="genname"')).toBeLessThan(idx.indexOf('id="medListCodg"'));
    expect(idx).toContain(
      'postData: { genname: $("#genname").val(), medListCodg: $("#medListCodg").val(), listType: $("#listType").val(), zt: $("#zt").val() }',
    );
    // btn_sync localhost YB goc co nhung khong mo o FE dot nay
    expect(idx).toContain('btn_sync');
  });

  it('FE hideKeyword + searchFields genname/medListCodg dung thu tu, khong submit/sync', () => {
    const fe = page('du-lieu-co-ban/don-thuoc-dien-tu');
    expect(fe).toContain('hideKeyword: true');
    expect(count(fe, 'hideKeyword')).toBe(1);
    expect(fe).toContain(
      "searchFields: [{ name: 'genname', label: 'Tên thuốc', placeholder: '' }, { name: 'medListCodg', label: 'Mã BHYT quốc gia', placeholder: '' }, { name: 'listType', label: 'Loại thuốc', type: 'select'",
    );
    expect(count(fe, 'searchFields')).toBe(1);
    // genname/medListCodg: 1 cot luoi + 1 o loc moi field
    expect(count(fe, "name: 'genname'")).toBe(2);
    expect(count(fe, "name: 'medListCodg'")).toBe(2);
    expect(fe.indexOf('searchFields')).toBeGreaterThan(fe.indexOf("name: 'prodname'"));
    expect(fe).not.toContain('submitAction');
    expect(fe).not.toContain('btn_sync');
    expect(fe).not.toContain('ElectronicPrescription_D008');
    // px Khoa duoc + Description Nguoi dung dot-1836 khong revert
    expect(page('du-lieu-co-ban/khoa-duoc')).toContain(
      "{ name: 'px', label: 'Thứ tự', type: 'number', step: '1', hideInTable: true }",
    );
    expect(page('to-chuc/nguoi-dung')).toContain(
      "{ name: 'Description', label: 'Ghi chú nhân viên', hideInForm: true }",
    );
  });

  it('BaseCrudClient searchFields -> params, hideKeyword chan params.keyword', () => {
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain('if (!config.hideKeyword && kw.trim()) params.keyword = kw.trim();');
    expect(client).toContain(
      'for (const [k, v] of Object.entries(s)) if (v.trim()) params[k] = v.trim();',
    );
    expect(client).toContain('(config.searchFields ?? []).map((f) => (');
  });

  it('backend san: API doc genname/medListCodg, service like, VO + BFF paged', () => {
    const api = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Pharmacy.cs');
    expect(api).toContain('[HttpPost("SysMedicineElectronicPrescription_GetGridJson")]');
    expect(api).toContain(
      'pagination, P(r, "genname"), P(r, "medListCodg"), P(r, "listType"), P(r, "zt"));',
    );
    expect(api).not.toContain('Keyword(r), P(r, "listType")');
    const svc = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/SysMedicineElectronicPrescriptionDmnService.cs',
    );
    expect(svc).toContain('and (genname like @genname or regName like @genname)');
    expect(svc).toContain('and medListCodg like @medListCodg');
    const vo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysMedicineElectronicPrescriptionVO.cs',
    );
    expect(vo).toContain('public string genname { get; set; }');
    expect(vo).toContain('public string medListCodg { get; set; }');
    const bff = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(bff).toContain("'SysMedicineElectronicPrescription_GetGridJson': 'paged'");
    // sanitize chi cat identity/envelope, khong cat genname/medListCodg
    expect(bff).not.toContain("'genname'");
    expect(bff).not.toContain("'medlistcodg'");
  });
});
