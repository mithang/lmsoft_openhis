// dot-1866: BaseHosp residual Phan loai phi (xep chong dot-1861
// 38de056f3; dot-1861-verify chua co luc mo vong, khong
// fix-forward bat buoc). Goc HOSP.Web ChargeCategory/Index:
// panel loc keyword placeholder Ten + select yxzt name zt
// ('' Tat ca/0 Vo hieu/1 Hieu luc selected), postData gui
// keyword/organizeId/zt; luoi dlmc Ten/dlCode Ma, form py Ma
// dau chu. FE truoc khong searchFields nen thieu han loc zt du
// API ChargeCategory_GetTreeGridJson doc P zt (nhanh org thuong
// GetList(org, zt); nhanh org="*" ScopeOrg khong doc zt - giu
// nguyen, khong dung gate org). Nay page khai searchField select
// zt defaultValue '1' dung nhan/options goc, BaseCrudClient khoi
// tao search tu defaultValue va load dau gui kem (trang khong
// khai defaultValue giu nguyen {}), kem nhan dlmc Ten/dlCode
// Ma/py Ma dau chu theo luoi+form goc. Backend san khong sua
// .cs. Exact yp dot1321 65 + sfxm dot1477 36 giu nguyen. Khong
// Shell/HO71/uploadYB/ReportUrl/role-gate1480/SyncYbyp/AuthToken.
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

describe('dot-1866 BaseHosp loc zt + nhan Phan loai phi', () => {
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

  it('goc Index/Form: select zt mac dinh 1 + postData + nhan Ten/Ma/Ma dau chu', () => {
    const idx = hosp('Views/ChargeCategory/Index.cshtml');
    expect(idx).toContain('<select id="yxzt" name="zt" class="form-control">');
    expect(idx).toContain('<option value="" >Tất cả</option>');
    expect(idx).toContain('<option value="0">Vô hiệu</option>');
    expect(idx).toContain('<option value="1" selected="selected">Hiệu lực</option>');
    expect(idx).toContain('zt: $("#yxzt").val()');
    expect(idx).toContain("{ label: 'Tên', name: 'dlmc'");
    expect(idx).toContain('{ label: "Mã", name: "dlCode"');
    const form = hosp('Views/ChargeCategory/Form.cshtml');
    expect(form).toContain('Mã đầu chữ:');
  });

  it('FE page: searchField zt select default 1 + nhan goc, fields nguyen', () => {
    const src = page('thanh-toan/phan-loai-phi');
    expect(src).toContain(
      "searchFields: [{ name: 'zt', label: 'Trạng thái hiệu lực', type: 'select', defaultValue: '1', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: 'Vô hiệu' }, { value: '1', label: 'Hiệu lực' }] }]",
    );
    expect(src).toContain("{ name: 'dlmc', label: 'Tên' , required: true}");
    expect(src).toContain("{ name: 'dlCode', label: 'Mã' , required: true}");
    expect(src).toContain("{ name: 'py', label: 'Mã đầu chữ' , required: true, hideInTable: true}");
    expect(src).not.toContain('Tên phân loại');
    expect(src).not.toContain('Mã phân loại');
    // zt loc + zt cot/form = 2 lan khai name; rowActions giu nguyen.
    expect(names(src).filter((n) => n === 'zt')).toHaveLength(2);
    expect(src).toContain("action: 'ChargeCategory_UpdateZt', params: { keyValue: 'dlId', zt: '=1' }");
  });

  it('client: search khoi tao tu defaultValue + load dau gui kem', () => {
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain('(config.searchFields ?? [])');
    expect(client).toContain('.filter((f) => f.defaultValue)');
    expect(client).toContain('.map((f) => [f.name, f.defaultValue as string])');
    expect(client).toContain("void load(1, '', search);");
    expect(client).not.toContain("void load(1, '', {});");
    // Select loc dot-1861 giu nguyen: change tu load trang 1.
    expect(client).toContain('void load(1, appliedKeyword, nextApplied);'); // dot-1994: dot-1962 applied, khong keo draft keyword
  });

  it('backend san: API doc P zt GetList(org, zt), BFF paged, khong sua .cs', () => {
    const api = hosp(
      'Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs',
    );
    const at = api.indexOf('ChargeCategory_GetTreeGridJson');
    const block = api.slice(at, api.indexOf('ChargeCategory_GetFormJson', at));
    expect(block).toContain('Svc<ISysChargeCategoryRepo>().GetList(org, P(r, "zt"))');
    expect(block).toContain('Keyword(r)');
  });
});
