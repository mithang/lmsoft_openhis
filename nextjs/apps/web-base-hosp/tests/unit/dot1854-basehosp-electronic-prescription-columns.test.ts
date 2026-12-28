// dot-1854: BaseHosp residual 15 cot luoi Don thuoc dien tu
// (xep chong dot-1844 961d22243; dot-1844-verify chua co luc mo
// vong, khong fix-forward bat buoc trong report dot-1844, khong
// revert loc genname/medListCodg dot-1844). Goc HOSP.Web
// Views/SysMedicineElectronicPrescription/Index.cshtml colModel
// 20 cot: 19 hien + oppoolFlag hidden:true; FE truoc chi 4 cot
// (medListCodg/natDrugNo/genname/prodname) thieu han 15 cot hien
// regName/listType/listTypeName/specName/prdrName/aprvno/
// dosformName/minPacunt/minPacCnt/minPrepunt/poolareaNo/
// poolareaName/dualchnlFlag/begntime/endtime. Nay them dung 15
// field hideInForm sau prodname dung thu tu/nhan goc, chi cot
// khong form/payload; oppoolFlag hidden goc khong them, zt khong
// phai cot luoi goc khong them. Backend san, khong sua .cs:
// service select * Dzcf_CFYP_output, VO co ca 15 prop string,
// API GetGridJson + BFF paged san. Formatter listTypeName rong ->
// 'Thuoc thang Dong y' goc chua mo (FE o rong fallback gach theo
// quy uoc), loc select listType/zt + btn_sync YB de residual.
// Exact yp dot1321 65 + sfxm dot1477 36 giu nguyen. Khong
// Shell/HO71/uploadYB/ReportUrl/role-gate1480/SyncYbyp/
// AuthToken/btn_sync.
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

const COLS: Array<[string, string]> = [
  ['regName', 'Tên đăng ký'],
  ['listType', 'Loại danh mục'],
  ['listTypeName', 'Tên loại danh mục'],
  ['specName', 'Tên quy cách'],
  ['prdrName', 'Nhà sản xuất'],
  ['aprvno', 'Số đăng ký'],
  ['dosformName', 'Tên dạng bào chế'],
  ['minPacunt', 'Đơn vị đóng gói nhỏ nhất'],
  ['minPacCnt', 'Số lượng đóng gói nhỏ nhất'],
  ['minPrepunt', 'Đơn vị bào chế nhỏ nhất'],
  ['poolareaNo', 'Mã vùng quỹ chung'],
  ['poolareaName', 'Tên vùng quỹ chung'],
  ['dualchnlFlag', 'Cờ hai kênh'],
  ['begntime', 'Thời gian bắt đầu'],
  ['endtime', 'Thời gian kết thúc'],
];

describe('dot-1854 BaseHosp 15 cot luoi Don thuoc dien tu', () => {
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

  it('goc Index colModel 15 cot hien dung thu tu/nhan, oppoolFlag hidden', () => {
    const idx = hosp(
      'Views/SysMedicineElectronicPrescription/Index.cshtml',
    );
    let pos = idx.indexOf("name: 'prodname'");
    expect(pos).toBeGreaterThan(-1);
    for (const [name, label] of COLS) {
      const at = idx.indexOf(`label: '${label}', name: '${name}'`);
      expect(at, name).toBeGreaterThan(pos);
      pos = at;
    }
    // oppoolFlag goc hidden:true giua dualchnlFlag va begntime
    expect(idx).toContain("name: 'oppoolFlag', hidden: true");
    expect(idx.indexOf("name: 'oppoolFlag'")).toBeGreaterThan(
      idx.indexOf("name: 'dualchnlFlag'"),
    );
    expect(idx.indexOf("name: 'oppoolFlag'")).toBeLessThan(idx.indexOf("name: 'begntime'"));
    // formatter listTypeName rong goc (chua mo o FE, ghi residual)
    expect(idx).toContain('return cellVallue == "" ? "Thuốc thang Đông y" : cellVallue;');
  });

  it('FE 19 cot: 4 cu + 15 hideInForm dung thu tu/nhan, loc dot-1844 nguyen', () => {
    const fe = page('du-lieu-co-ban/don-thuoc-dien-tu');
    for (const [name, label] of COLS) {
      expect(fe).toContain(`{ name: '${name}', label: '${label}', hideInForm: true }`);
      expect(count(fe, `name: '${name}'`), name).toBe(name === 'listType' ? 2 : 1);
    }
    expect(count(fe, 'hideInForm')).toBe(15);
    // thu tu field luoi = 4 cot cu + 15 cot moi (searchFields o sau)
    expect(names(fe)).toEqual([
      'medListCodg',
      'natDrugNo',
      'genname',
      'prodname',
      ...COLS.map(([n]) => n),
      'genname',
      'medListCodg',
      'listType',
      'zt',
    ]);
    // oppoolFlag hidden goc + zt khong cot luoi: khong them
    expect(fe).not.toContain('oppoolFlag');
    // dot-1861: zt chi o loc select, khong phai cot luoi (names tren)
    expect(count(fe, "name: 'zt'")).toBe(1);
    // loc genname/medListCodg dot-1844 khong revert, khong submit/sync
    expect(fe).toContain('hideKeyword: true');
    expect(fe).toContain(
      "searchFields: [{ name: 'genname', label: 'Tên thuốc', placeholder: '' }, { name: 'medListCodg', label: 'Mã BHYT quốc gia', placeholder: '' }, { name: 'listType', label: 'Loại thuốc', type: 'select'",
    );
    expect(fe).not.toContain('submitAction');
    expect(fe).not.toContain('btn_sync');
    expect(fe).not.toContain('ElectronicPrescription_D008');
  });

  it('BaseCrudClient hideInForm chi cot: tableFields giu, formFields loai', () => {
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain(
      'fields.filter((f) => !f.hideInTable && !f.createOnly && f.type !== \'password\')',
    );
    expect(client).toContain(
      'export const formFields = (fields: BaseField[]) => fields.filter((f) => !f.hideInForm);',
    );
  });

  it('backend san: VO 15 prop, service select *, API + BFF paged', () => {
    const vo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/ValueObjects/SysMedicineElectronicPrescriptionVO.cs',
    );
    for (const [name] of COLS) {
      expect(vo).toContain(`public string ${name} { get; set; }`);
    }
    const svc = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/PharmacyDrugStorage/SysMedicineElectronicPrescriptionDmnService.cs',
    );
    expect(svc).toContain('select * from [NewtouchHIS_Sett]..Dzcf_CFYP_output');
    expect(svc).toContain('QueryWithPage<SysMedicineElectronicPrescriptionVO>');
    const api = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Pharmacy.cs');
    expect(api).toContain('[HttpPost("SysMedicineElectronicPrescription_GetGridJson")]');
    const bff = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(bff).toContain("'SysMedicineElectronicPrescription_GetGridJson': 'paged'");
  });
});
