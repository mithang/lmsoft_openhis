// dot-1861: BaseHosp residual Don thuoc dien tu (xep chong
// dot-1854 e32f2eb76; dot-1854-verify chua co luc mo vong, khong
// fix-forward bat buoc, khong revert 15 cot dot-1854 + loc
// genname/medListCodg dot-1844). Goc HOSP.Web
// SysMedicineElectronicPrescription/Index: panel loc select
// listType ('' Tat ca/101 Thuoc Tay y va thuoc thanh pham Dong
// y/102 Thuoc thang Dong y) + zt ('' Tat ca/0 Vo hieu/1 Hieu
// luc), change -> reloadGrid, postData gui ca 4 param; FE truoc
// searchFields chi render input text nen 2 loc select thieu han
// du API P listType/zt + service like san. Nay BaseCrudClient
// render select cho searchField type select (change tu load
// trang 1 nhu goc, gia tri rong bi load bo param nhu Tat ca) +
// page khai 2 select dung thu tu/nhan/options goc sau 2 o text.
// Kem formatter cot listTypeName rong '' -> Thuoc thang Dong y
// (null/thieu khong khop == "" goc, fallback gach) + nhan 4 cot
// cu theo luoi goc (Ma danh muc y te/So hieu thuoc quoc gia/Ten
// chung/Ten thuong mai). Backend san khong sua .cs. Exact yp
// dot1321 65 + sfxm dot1477 36 giu nguyen. Khong Shell/HO71/
// uploadYB/ReportUrl/role-gate1480/SyncYbyp/AuthToken/btn_sync.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { knownFlagCellLabel } from '../../src/components/BaseCrudClient';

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

describe('dot-1861 BaseHosp loc select + formatter Don thuoc dien tu', () => {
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

  it('goc Index: 2 select loc + options + change reload + formatter + nhan 4 cot', () => {
    const idx = hosp(
      'Views/SysMedicineElectronicPrescription/Index.cshtml',
    );
    expect(idx).toContain('<select class="form-control" id="listType">');
    expect(idx).toContain('<option value="">Tất cả</option>');
    expect(idx).toContain(
      '<option value="101">Thuốc Tây y và thuốc thành phẩm Đông y</option>',
    );
    expect(idx).toContain('<option value="102">Thuốc thang Đông y</option>');
    expect(idx).toContain('<select class="form-control" id="zt">');
    expect(idx).toContain('<option value="0">Vô hiệu</option>');
    expect(idx).toContain('<option value="1">Hiệu lực</option>');
    expect(idx.indexOf('id="listType"')).toBeLessThan(idx.indexOf('id="zt"'));
    expect(idx).toContain("$('#listType').change(function () {");
    expect(idx).toContain("$('#zt').change(function () {");
    expect(idx).toContain(
      'return cellVallue == "" ? "Thuốc thang Đông y" : cellVallue;',
    );
    for (const [label, name] of [
      ['Mã danh mục y tế', 'medListCodg'],
      ['Số hiệu thuốc quốc gia', 'natDrugNo'],
      ['Tên chung', 'genname'],
      ['Tên thương mại', 'prodname'],
    ] as const) {
      expect(idx).toContain(`label: '${label}', name: '${name}'`);
    }
  });

  it('FE: 2 select loc dung thu tu/options sau 2 text, nhan 4 cot goc, khong sync/submit', () => {
    const fe = page('du-lieu-co-ban/don-thuoc-dien-tu');
    expect(fe).toContain(
      "searchFields: [{ name: 'genname', label: 'Tên thuốc', placeholder: '' }, { name: 'medListCodg', label: 'Mã BHYT quốc gia', placeholder: '' }, { name: 'listType', label: 'Loại thuốc', type: 'select', options: [{ value: '', label: 'Tất cả' }, { value: '101', label: 'Thuốc Tây y và thuốc thành phẩm Đông y' }, { value: '102', label: 'Thuốc thang Đông y' }] }, { name: 'zt', label: 'Cờ hiệu lực', type: 'select', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: 'Vô hiệu' }, { value: '1', label: 'Hiệu lực' }] }]",
    );
    for (const [name, label] of [
      ['medListCodg', 'Mã danh mục y tế'],
      ['natDrugNo', 'Số hiệu thuốc quốc gia'],
      ['genname', 'Tên chung'],
      ['prodname', 'Tên thương mại'],
    ] as const) {
      expect(fe).toContain(`{ name: '${name}', label: '${label}' }`);
    }
    for (const old of ['Mã thuốc BHYT', 'Mã thuốc quốc gia', 'Tên gốc', 'Tên sản phẩm']) {
      expect(fe).not.toContain(old);
    }
    // 19 cot dot-1854 + 4 o loc; zt chi o loc, oppoolFlag van khong
    expect(names(fe)).toHaveLength(23);
    expect(count(fe, 'hideInForm')).toBe(15);
    expect(count(fe, "name: 'zt'")).toBe(1);
    expect(fe).not.toContain('oppoolFlag');
    expect(fe).not.toContain('submitAction');
    expect(fe).not.toContain('btn_sync');
    expect(fe).not.toContain('ElectronicPrescription_D008');
  });

  it('formatter listTypeName: rong -> Thuoc thang Dong y, con lai fallback', () => {
    expect(knownFlagCellLabel('listTypeName', '')).toBe('Thuốc thang Đông y');
    expect(knownFlagCellLabel('listTypeName', null)).toBeUndefined();
    expect(knownFlagCellLabel('listTypeName', undefined)).toBeUndefined();
    expect(knownFlagCellLabel('listTypeName', 'Thuốc Tây y')).toBeUndefined();
    expect(knownFlagCellLabel('listTypeName', 0)).toBeUndefined();
  });

  it('BaseCrudClient render select loc + change tu load, rong bo param; backend san', () => {
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain("{f.type === 'select' ? (");
    expect(client).toContain('const next = { ...search, [f.name]: e.target.value };');
    expect(client).toContain('void load(1, appliedKeyword, nextApplied);'); // dot-1994: dot-1962 applied, khong keo draft keyword
    expect(client).toContain(
      'for (const [k, v] of Object.entries(s)) if (v.trim()) params[k] = v.trim();',
    );
    const api = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Pharmacy.cs');
    expect(api).toContain(
      'pagination, P(r, "genname"), P(r, "medListCodg"), P(r, "listType"), P(r, "zt"));',
    );
    const svc = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/SysMedicineElectronicPrescriptionDmnService.cs',
    );
    expect(svc).toContain('and listType like @listType');
    expect(svc).toContain('and zt like @zt');
    const bff = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(bff).toContain("'SysMedicineElectronicPrescription_GetGridJson': 'paged'");
  });
});
