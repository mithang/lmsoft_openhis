import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const repo = join(root, '../../..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');
const readRepo = (p: string) => readFileSync(join(repo, p), 'utf8');
const hosp = 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/';
const api = 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/';

/**
 * dot-1678 — filter Index gốc còn thiếu ở FE (union 23 entity: ngoài
 * keyword/organizeId/itemId đã có, chỉ 3 entity có filter phụ):
 * ChargeCategory zt (yxzt, mặc định '1' Hiệu lực), SysChargeItem
 * sfdl (bindSelect ChargeCategory/GetTreeSelectJson, value dlCode) +
 * zt mặc định '1', SysMedicine zt mặc định '' (Tất cả) + ypflCode
 * (floating selector phân loại thuốc). Backend API đã nhận
 * P(r,"zt")/P(r,"sfdl")/P(r,"ypflCode") và service lọc thật
 * (a.sfdlCode=@sfdl, a.zt=@zt) nên không sửa backend/allowlist —
 * 2 action selector đã allowlist sẵn. FE khai searchFields
 * select/codeSelector; BaseCrudClient render select, nạp selector
 * chung codeOptions (trùng tên ypflCode lọc/form chỉ nạp một lần),
 * defaultValue gửi ngay lần tải đầu (zt='1' như gốc, không còn hiện
 * cả bản ghi vô hiệu mặc định), chọn rỗng không gửi param như gốc.
 * flCode/badlCode/nbdlCode + isKss/kssId không mở.
 */
const ZT_DEFAULT =
  "{ name: 'zt', label: 'Trạng thái hiệu lực', type: 'select', defaultValue: '1', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: 'Vô hiệu' }, { value: '1', label: 'Hiệu lực' }] }";
const ZT_ALL =
  "{ name: 'zt', label: 'Trạng thái hiệu lực', type: 'select', options: [{ value: '', label: 'Tất cả' }, { value: '0', label: 'Vô hiệu' }, { value: '1', label: 'Hiệu lực' }] }";

describe('dot-1678 provenance filter Index gốc + backend', () => {
  it('ChargeCategory/SysChargeItem zt mặc định 1, SysMedicine zt mặc định rỗng + ypflCode', () => {
    for (const view of ['ChargeCategory', 'SysChargeItem']) {
      const idx = readRepo(`${hosp}${view}/Index.cshtml`);
      expect(idx, view).toContain('<option value="1" selected="selected">Hiệu lực</option>');
      expect(idx, view).toContain('zt: $("#yxzt").val()');
    }
    const sci = readRepo(`${hosp}SysChargeItem/Index.cshtml`);
    expect(sci).toContain('$("#sfdl").bindSelect({');
    expect(sci).toContain('url: "/ChargeCategory/GetTreeSelectJson?organizeId="');
    expect(sci).toContain('sfdl: $("#sfdl").val()');
    const sm = readRepo(`${hosp}SysMedicine/Index.cshtml`);
    expect(sm).toContain('<option value="" selected="selected">Tất cả</option>');
    expect(sm).toContain('ypflCode: $("#ypflMc").val() == "" ? "" : $("#ypflCode").val()');
  });

  it('API nhận zt/sfdl/ypflCode, service lọc sfdlCode/zt thật, selector đã allowlist', () => {
    const settlement = readRepo(`${api}BaseController.Settlement.cs`);
    const pharmacy = readRepo(`${api}BaseController.Pharmacy.cs`);
    expect(settlement).toContain('Svc<ISysChargeCategoryRepo>().GetList(org, P(r, "zt"))');
    expect(settlement).toContain('P(r, "sfdl"), P(r, "zt"), Keyword(r)');
    expect(pharmacy).toContain('P(r, "zt"), P(r, "ypflCode"), Keyword(r)');
    const svc = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/DomainServices/Settlement/SysChargeItemDmnService.cs',
    );
    expect(svc).toContain('sql += " and a.sfdlCode=@sfdl";');
    expect(svc).toContain('sql += " and a.zt=@zt";');
    const actions = read('src/lib/base-actions.ts');
    expect(actions).toContain("'ChargeCategory_GetTreeSelectJson': 'rows'");
    expect(actions).toContain("'SysMedicineClassification_GetListSelectJson': 'rows'");
    // Param lọc không bị BFF cấm (chỉ identity/organize/audit bị bỏ);
    // 'ypflcode' chỉ nằm null-clear allowlist entity dot-1635, không ở forbidden.
    const forbidden = actions.slice(
      actions.indexOf('BASE_FORBIDDEN_FIELDS'),
      actions.indexOf(']);', actions.indexOf('BASE_FORBIDDEN_FIELDS')),
    );
    for (const f of ['zt', 'sfdl', 'ypflcode']) {
      expect(forbidden).not.toContain(`'${f}'`);
    }
    expect(actions).toContain("'ypflcode', 'zbbz'"); // null-clear form SysMedicine
  });
});

describe('dot-1678 FE searchFields 3 trang + BaseCrudClient', () => {
  it('3 trang khai đúng searchFields/default như gốc, không mở blocked', () => {
    const cc = read('src/app/du-lieu-co-ban/nhom-thu-phi/page.tsx');
    expect(cc).toContain(`searchFields: [${ZT_DEFAULT}], fields:`);
    const sci = read('src/app/danh-muc-thu-phi/page.tsx');
    expect(sci).toContain(
      "searchFields: [{ name: 'sfdl', label: 'Nhóm thu phí lớn', type: 'select', options: [{ value: '', label: '==Vui lòng chọn==' }], codeSelector: { action: 'ChargeCategory_GetTreeSelectJson', valueFields: ['id', 'value'], labelFields: ['text'], tree: true }, autoSearch: true }, " +
        `${ZT_DEFAULT}], fields:`,
    );
    const sm = read('src/app/danh-muc-thuoc/page.tsx');
    expect(sm).toContain(
      `searchFields: [${ZT_ALL}, { name: 'ypflCode', label: 'Phân loại thuốc', type: 'select', options: [{ value: '', label: 'Tất cả' }], codeSelector: { action: 'SysMedicineClassification_GetListSelectJson', valueFields: ['ypflCode'], labelFields: ['ypflmc'] } }], fields:`,
    );
    for (const page of [cc, sci, sm]) {
      expect(page).not.toContain("name: 'flCode'");
      expect(page).not.toContain("name: 'badlCode'");
      expect(page).not.toContain("name: 'nbdlCode'");
      expect(page).not.toContain("name: 'isKss'");
      expect(page).not.toContain("name: 'kssId'");
    }
  });

  it('BaseCrudClient: searchDefaults tải đầu + render select + selector search dedupe', () => {
    const crud = read('src/components/BaseCrudClient.tsx');
    expect(crud).toContain('export function searchDefaults(searchFields?: BaseField[])');
    expect(crud).toContain(
      'useState<Record<string, string>>(() => searchDefaults(config.searchFields))',
    );
    expect(crud).toContain("void load(1, '', searchDefaults(config.searchFields));");
    // Chọn rỗng không gửi param: load chỉ gửi search value khác rỗng.
    expect(crud).toContain('for (const [k, v] of Object.entries(s)) if (v.trim()) params[k] = v.trim();');
    expect(crud).toContain(
      'const codeFields = [...config.fields, ...(config.searchFields ?? [])]',
    );
    expect(crud).toContain(
      '.filter((f, i, arr) => arr.findIndex((x) => x.name === f.name) === i);',
    );
    const render = crud.slice(crud.lastIndexOf('(config.searchFields ?? []).map'));
    expect(render).toContain("{f.type === 'select' || f.codeSelector ? (");
    expect(render).toContain('(codeOptions[f.name] ?? [])');
    expect(render).toContain("value={search[f.name] ?? f.defaultValue ?? ''}");
  });
});
