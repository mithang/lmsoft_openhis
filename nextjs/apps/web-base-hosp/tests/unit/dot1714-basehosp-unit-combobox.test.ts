// dot-1714: BaseHosp residual don vi free-text combobox chac chan
// + fix-forward bat buoc dot-1705-verify (FAIL tinh: comment //
// chen giua dong exact nuot field dot1321 con 30/52 va dot1477
// sfxm con 28/36; chuyen comment cuoi dong sau 'px',/'sfbz',
// exact giu nguyen 52/36 (sfxm nay 43 dot-2536), khong doi FE zxks).
// Goc HOSP.Web 3 form thuoc (SysMedicine/SysMedicineAdd,
// CommonLibrary/SysCommonMedicineAdd + SysCommonStuffAdd):
// bzdw/jldw/zycldw/mzcldw required + zxdw khong required deu la
// input text tu do kem ypdwFloatingSelector goi y tu
// /SysMedicineUnit/GetListSelectJson (keyword = gia tri dang go),
// chon goi y ghi data-ypdwmc (TEN don vi, khong phai ma) vao o.
// FE truoc day chi text tho, thieu goi y. Nay suggestionsAction
// moi trong BaseCrudClient: input text + datalist nap live
// SysMedicineUnit_GetListSelectJson ypdwmc/ypdwmc cho 5 field x
// 4 config (danh-muc-thuoc/thuoc/thu-vien-chung tab yp/tab hc),
// van go tu do ngoai danh sach nhu goc (khong ep select catalog
// hep hon goc), cot bang giu gia tri goc. 5 field cung action
// dung chung 1 request (reqCache). Backend da san, khong sua .cs:
// API SysMedicineUnit_GetListSelectJson -> repo GetValidList
// (xt_ypdw zt='1', ypdwmc like keyword, khong loc org) + BFF
// allowlist 'rows' da co; marker libraryScope bi BFF strip, action
// khong nam COMMON_LIBRARY_OPTIONS_ACTIONS (khong can orgScope).
// Residual giu nguyen: isKss/kssId + tab khang sinh,
// ypsxCode/kssCode dieu kien, Staff audit, sn rong, zxks options
// organizeId="*" can backend ScopeOrg.
// Khong dung Shell/HO71/uploadYB/ReportUrl/role gate dot-1480.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { liveOptionsFromRows } from '../../src/components/BaseCrudClient';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';
import { COMMON_LIBRARY_OPTIONS_ACTIONS } from '../../src/lib/base-bff';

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

const UNITS = ['bzdw', 'jldw', 'zycldw', 'mzcldw', 'zxdw'];
const SUGGEST =
  "suggestionsAction: 'SysMedicineUnit_GetListSelectJson', optionsValueField: 'ypdwmc', optionsLabelField: 'ypdwmc'";

describe('dot-1714 BaseHosp combobox don vi + fix-forward dot-1705-verify', () => {
  it('fix-forward: exact dot1321=65 (dot-1759 yp khang sinh) khop page, dot1477 sfxm=43 dot-2536 (parse bo comment //)', () => {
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
    expect(exact1321).toHaveLength(65);
    expect(exact1321).toEqual(pageNames);
    expect(exact1321.indexOf('ypflCode')).toBe(exact1321.indexOf('ypflMc') + 1);
    expect(exact1321.indexOf('mrpc')).toBe(exact1321.indexOf('mrjl') + 1);
    expect(exact1321.indexOf('mryf')).toBe(exact1321.indexOf('mrpc') + 1);

    const t1477 = strip(read(join(unitDir, 'dot1477-basehosp-commonlibrary-tabs.test.ts')));
    const exact1477 = quoted(t1477.match(/sfxm: \{[\s\S]*?fields: \[([\s\S]*?)\],\s*\},/)![1]);
    expect(exact1477).toHaveLength(43); // dot-2536 sfxm cot/form-only theo ChargeItemForm/gridList4 goc (36+7 trung ten)
    expect(exact1477.indexOf('zxks')).toBe(exact1477.indexOf('badlCode') + 1);
    expect(exact1477).toContain('sfbz');
  });

  it('goc 3 form: 5 input text + ypdwFloatingSelector SysMedicineUnit ghi ypdwmc', () => {
    const forms = [
      'Views/SysMedicine/SysMedicineAdd.cshtml',
      'Views/CommonLibrary/SysCommonMedicineAdd.cshtml',
      'Views/CommonLibrary/SysCommonStuffAdd.cshtml',
    ].map(hosp);
    for (const form of forms) {
      expect(count(form, 'ypdwFloatingSelector({')).toBe(5);
      for (const name of UNITS) {
        expect(form).toContain(`$("#${name}").ypdwFloatingSelector({`);
        expect(form).toContain(`name="${name}"`);
      }
      expect(form).toContain("url: '/SysMedicineUnit/GetListSelectJson',");
      expect(form).toContain("$thisinput.val($thistr.attr('data-ypdwmc'))");
      // required goc: 4 don vi chinh required, zxdw khong
      for (const name of ['bzdw', 'jldw', 'zycldw', 'mzcldw']) {
        expect(form).toMatch(new RegExp(`name="${name}" class="form-control required`));
      }
      expect(form).toContain('name="zxdw" class="form-control"');
    }
  });

  it('FE 4 config x 5 field suggestionsAction ypdwmc, van text tu do khong select', () => {
    for (const rel of [
      'du-lieu-co-ban/danh-muc-thuoc',
      'du-lieu-co-ban/thuoc',
      'he-thong/thu-vien-chung',
    ]) {
      const src = page(rel);
      expect(count(src, SUGGEST)).toBe(5);
      for (const name of UNITS) {
        expect(count(src, `name: '${name}'`)).toBe(1);
        // khong ep select: field don vi khong co type select ke ben
        const field = src.match(new RegExp(`\\{ name: '${name}'[^}]*\\}`))![0];
        expect(field).not.toContain("type: 'select'");
        expect(field).toContain(SUGGEST);
      }
    }
    const hc = commonLibraryTabConfigs.hc.fields;
    for (const name of UNITS) {
      const f = hc.filter((x) => x.name === name);
      expect(f).toHaveLength(1);
      expect(f[0].type).toBeUndefined();
      expect(f[0].suggestionsAction).toBe('SysMedicineUnit_GetListSelectJson');
      expect(f[0].optionsValueField).toBe('ypdwmc');
      expect(f[0].optionsLabelField).toBe('ypdwmc');
      expect(f[0].required).toBe(name === 'zxdw' ? undefined : true);
    }
  });

  it('co che BaseCrudClient: datalist + list + nap live + dedupe request, cot khong map nhan', () => {
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain('suggestionsAction?: string;');
    expect(client).toContain(
      '.filter((f) => (f.dictCode || f.optionsAction || f.suggestionsAction) && !f.optionsDependsOn)',
    );
    expect(client).toContain('f.optionsAction ?? f.suggestionsAction ??');
    expect(client).toContain('const reqCache = new Map<string, ReturnType<typeof bffGet>>();');
    // dot-2638 (A183): lookup chuyển datalist -> combobox/listbox
    // APG, datalist chỉ còn suggestionsAction (đơn vị).
    expect(client).toContain(
      'list={f.suggestionsAction ? `${datalistIdPrefix}-${f.name}` : undefined}',
    );
    expect(client).toContain('<datalist id={`${datalistIdPrefix}-${f.name}`}>');
    expect(client).toContain('const datalistIdPrefix = useId()');
    // cot bang chi map nhan cho dictCode/optionsAction, khong suggestions
    expect(client).toContain('liveOptions: !!(f.dictCode || f.optionsAction),');
    // helper chuan hoa rows entity ypdwmc -> value=label=ten don vi,
    // trung ten giu 1, thieu ten bo
    expect(
      liveOptionsFromRows(
        [{ ypdwmc: 'mg' }, { ypdwmc: 'mg' }, { ypdwmc: '' }, { ypdwCode: 'x' }],
        'ypdwmc',
        'ypdwmc',
      ),
    ).toEqual([{ value: 'mg', label: 'mg' }]);
  });

  it('backend/BFF san: API GetValidList khong loc org + allowlist rows, khong orgScope options', () => {
    const api = hosp(
      'Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Catalog.cs',
    );
    expect(api).toContain('[HttpPost("SysMedicineUnit_GetListSelectJson")]');
    expect(api).toContain('Svc<ISysMedicineUnitRepo>().GetValidList(Keyword(r))');
    const repo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysMedicineUnitRepo.cs',
    );
    expect(repo).toContain(
      `select * from xt_ypdw where zt = '1' and ypdwmc like @searchKeyword order by ypdwmc asc`,
    );
    const actions = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(actions).toContain("'SysMedicineUnit_GetListSelectJson': 'rows',");
    expect(COMMON_LIBRARY_OPTIONS_ACTIONS.has('SysMedicineUnit_GetListSelectJson')).toBe(false);
  });
});
