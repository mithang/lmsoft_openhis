// dot-1872: BaseHosp residual Hang muc phi (xep chong dot-1866
// 4e7a4730e; dot-1866-verify PASS xuat hien truoc commit,
// khong fix-forward bat buoc). Goc HOSP.Web SysChargeItem/Index: panel
// loc keyword Ten/Ma/Ma dau chu + select yxzt name zt ('' Tat
// ca/0 Vo hieu/1 Hieu luc selected) + toolbar select sfdl
// ('' ==Vui long chon==, bindSelect ChargeCategory/
// GetTreeSelectJson, change -> btn_search), postData gui
// keyword/organizeId/sfdl/zt; luoi sfxmmc Ten/sfxmCode Ma, form
// py Ma dau chu. FE truoc khong searchFields nen thieu han ca 2
// loc du API SysChargeItem_GetGridJson doc P sfdl + P zt va
// service loc a.sfdlCode=@sfdl / a.zt=@zt khi khong rong. Nay
// page khai searchField zt defaultValue '1' + sfdl select FK
// optionsAction ChargeCategory_GetTreeSelectJson (value dlCode
// nhu sfdlCode form), BaseCrudClient nap live options cho
// searchFields cung duong fields va render sau option tinh goc,
// kem nhan sfxmmc Ten/sfxmCode Ma/py Ma dau chu theo luoi+form
// goc. Backend san khong sua .cs. Exact yp dot1321 65 + sfxm
// dot1477 36 giu nguyen. Khong Shell/HO71/uploadYB/ReportUrl/
// role-gate1480/SyncYbyp/AuthToken/gate org ScopeOrg.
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

describe('dot-1872 BaseHosp loc zt/sfdl + nhan Hang muc phi', () => {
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

  it('goc Index/Form: zt mac dinh 1 + sfdl bindSelect/change + postData + nhan Ten/Ma/Ma dau chu', () => {
    const idx = hosp('Views/SysChargeItem/Index.cshtml');
    expect(idx).toContain('<select id="yxzt" name="zt" class="form-control">');
    expect(idx).toContain('<option value="" >Tất cả</option>');
    expect(idx).toContain('<option value="0">Vô hiệu</option>');
    expect(idx).toContain('<option value="1" selected="selected">Hiệu lực</option>');
    expect(idx).toContain('<select id="sfdl" name="sfdl" class="form-control required" style="width:120px">');
    expect(idx).toContain('<option value="">==Vui lòng chọn==</option>');
    expect(idx).toContain('url: "/ChargeCategory/GetTreeSelectJson?organizeId=" + $("#OrganizeId").val()');
    expect(idx).toContain('$("#sfdl").change(function () {');
    expect(idx).toContain('sfdl: $("#sfdl").val(), zt: $("#yxzt").val()');
    expect(idx).toContain("{ label: 'Tên', name: 'sfxmmc'");
    expect(idx).toContain('{ label: "Mã", name: "sfxmCode"');
    const form = hosp('Views/SysChargeItem/Form.cshtml');
    expect(form).toContain('Mã đầu chữ:');
  });

  it('FE page: searchFields zt default 1 + sfdl FK + nhan goc, rowActions nguyen', () => {
    const src = page('thanh-toan/hang-muc-phi');
    expect(src).toContain(
      "searchFields: [{ name: 'zt', label: 'Trạng thái hiệu lực', type: 'select', defaultValue: '1', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: 'Vô hiệu' }, { value: '1', label: 'Hiệu lực' }] }, { name: 'sfdl', label: 'Nhóm thu phí lớn', type: 'select', optionsAction: 'ChargeCategory_GetTreeSelectJson', options: [{ value: '', label: '==Vui lòng chọn==' }] }]",
    );
    expect(src).toContain("{ name: 'sfxmmc', label: 'Tên' , required: true}");
    expect(src).toContain("{ name: 'sfxmCode', label: 'Mã' , required: true}");
    expect(src).toContain("{ name: 'py', label: 'Mã đầu chữ' , required: true}");
    expect(src).not.toContain('Tên hạng mục');
    expect(src).not.toContain('Mã hạng mục');
    // zt loc + zt cot/form = 2; sfdl loc 1 (sfdlCode/sfdlmc rieng).
    expect(names(src).filter((n) => n === 'zt')).toHaveLength(2);
    expect(names(src).filter((n) => n === 'sfdl')).toHaveLength(1);
    expect(src).toContain("action: 'SysChargeItem_UpdateZt', params: { keyValue: 'sfxmId', zt: '=1' }");
    expect(src).toContain("{ name: 'sfdlCode', label: 'Nhóm thu phí lớn', type: 'select', optionsAction: 'ChargeCategory_GetTreeSelectJson', required: true }");
  });

  it('client: live options cho searchFields + render sau option tinh, bo trung value', () => {
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain('[...config.fields, ...(config.searchFields ?? [])]');
    expect(client).toContain('...(dictOptions[f.name] ?? []).filter(');
    expect(client).toContain('(o) => !(f.options ?? []).some((s) => s.value === o.value)');
    // dot-1866 defaultValue-init + select change tu load giu nguyen.
    expect(client).toContain('.filter((f) => f.defaultValue)');
    expect(client).toContain('void load(1, appliedKeyword, nextApplied);'); // dot-1994: dot-1962 applied, khong keo draft keyword
  });

  it('backend san: API doc P sfdl/zt, service loc sfdlCode/zt khi khong rong', () => {
    const api = hosp(
      'Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs',
    );
    expect(api).toContain('P(r, "sfdl"), P(r, "zt"), Keyword(r)');
    const svc = hosp(
      'Newtouch.HIS.Base.Infrastructure/DomainServices/Settlement/SysChargeItemDmnService.cs',
    );
    expect(svc).toContain('sql += " and a.sfdlCode=@sfdl";');
    expect(svc).toContain('sql += " and a.zt=@zt";');
  });
});
