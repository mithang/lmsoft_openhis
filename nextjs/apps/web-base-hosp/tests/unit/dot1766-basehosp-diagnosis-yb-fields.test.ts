// dot-1766: BaseHosp residual 3 field chan doan icd10fjm/zdmc_yb/
// zdCode_yb (xep chong dot-1759 9403b4d21; verify dot-1759 PASS
// tinh/CONDITIONAL, exact yp65/sfxm43 dot-2536 dat, khong fix-forward).
// Goc HOSP.Web SysDiagnosis/Form: icd10fjm "ICD10 Ma bo sung" sau
// icd10, zdmc_yb "Chan doan ban BHYT" + zdCode_yb "Ma ban BHYT"
// sau py, ca 3 input text khong required; Index luoi cung 3 cot
// cung nhan/thu tu tuong doi (icd10fjm sau icd10, zdmc_yb/zdCode_yb
// truoc py). gjybdm form/luoi comment-out goc, khong them.
// FE truoc: config Quan tri chan doan khong 3 field (khong xem/sua
// duoc, luu lai giu gia tri cu qua Ent merge old). Nay them 3 field
// text khong required, khong hideInForm/hideInTable: icd10fjm sau
// icd10, zdmc_yb/zdCode_yb sau py truoc wb (giu thu tu field cu).
// Backend san, khong sua .cs: SysDiagnosisEntity 3 prop string,
// repo list select * xt_zd (ca 2 duong org/common), API GetFormJson
// FindEntity + SubmitForm Ent<SysDiagnosisEntity>(r, old), BFF
// paged/row/ack. Exact yp dot1321 65 + sfxm dot1477 36 giu nguyen.
// Residual: Staff audit, zxks ScopeOrg. Khong Shell/HO71/uploadYB/
// ReportUrl/role-gate1480/SyncYbyp.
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

describe('dot-1766 BaseHosp 3 field chan doan icd10fjm/zdmc_yb/zdCode_yb', () => {
  it('exact dot1321=65 khop page + dot1477 sfxm=43 dot-2536 giu nguyen (parse bo comment //)', () => {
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
    const t1477 = strip(read(join(unitDir, 'dot1477-basehosp-commonlibrary-tabs.test.ts')));
    const exact1477 = quoted(t1477.match(/sfxm: \{[\s\S]*?fields: \[([\s\S]*?)\],\s*\},/)![1]);
    expect(exact1477).toHaveLength(43); // dot-2536 sfxm cot/form-only theo ChargeItemForm/gridList4 goc (36+7 trung ten)
    expect(exact1477).toContain('sfbz');
  });

  it('goc SysDiagnosis Form/Index: 3 input text khong required + 3 cot luoi, gjybdm comment-out', () => {
    const form = hosp('Views/SysDiagnosis/Form.cshtml');
    for (const [name, label] of [
      ['icd10fjm', 'ICD10 Mã bổ sung'],
      ['zdmc_yb', 'Chẩn đoán bản BHYT'],
      ['zdCode_yb', 'Mã bản BHYT'],
    ]) {
      expect(form).toContain(`<input id="${name}" name="${name}" type="text" class="form-control"`);
      expect(form).toContain(`${label}:`);
      expect(form).not.toContain(`id="${name}" name="${name}" type="text" class="form-control required"`);
    }
    // thu tu form goc: icd10 -> icd10fjm -> py -> zdmc_yb -> zdCode_yb
    const order = ['id="icd10"', 'id="icd10fjm"', 'id="py"', 'id="zdmc_yb"', 'id="zdCode_yb"'];
    const idx = order.map((s) => form.indexOf(s));
    expect(idx.every((v, i) => i === 0 || v > idx[i - 1])).toBe(true);
    const index = hosp('Views/SysDiagnosis/Index.cshtml');
    expect(index).toContain("{ label: 'ICD10 Mã bổ sung', name: 'icd10fjm'");
    expect(index).toContain("{ label: 'Chẩn đoán bản BHYT', name: 'zdmc_yb'");
    expect(index).toContain("{ label: 'Mã bản BHYT', name: 'zdCode_yb'");
    expect(index).toContain("//{ label: 'Mã quốc gia', name: 'gjybdm'");
  });

  it('FE chan-doan: 3 field dung nhan/thu tu, khong required/hide, khong gjybdm', () => {
    const src = page('du-lieu-co-ban/chan-doan');
    expect(src).toContain("{ name: 'icd10fjm', label: 'ICD10 Mã bổ sung', placeholder: '' }");
    expect(src).toContain("{ name: 'zdmc_yb', label: 'Chẩn đoán bản BHYT', placeholder: '' }");
    expect(src).toContain("{ name: 'zdCode_yb', label: 'Mã bản BHYT', placeholder: '' }");
    expect(count(src, "name: 'icd10fjm'")).toBe(1);
    expect(count(src, "name: 'zdmc_yb'")).toBe(1);
    expect(count(src, "name: 'zdCode_yb'")).toBe(1);
    expect(src).not.toContain("name: 'gjybdm'");
    const names = [...src.matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);
    const diag = names.slice(0, names.indexOf('ssm'));
    expect(diag).toEqual([
      // dot-2466 review 56: thứ tự lưới/form gốc zdmc/zdCode/zdlx
      // trước icd10, zt trước mxb.
      'zdmc', 'zdCode', 'zdlx', 'icd10', 'icd10fjm', 'py', 'zdmc_yb',
      'zdCode_yb', 'wb', 'px', 'zt', 'mxb', 'CreatorCode', 'CreateTime',
      'LastModifierCode', 'LastModifyTime',
    ]);
  });

  it('backend/BFF san: entity 3 prop, list select *, form FindEntity, submit Ent merge, BFF paged/row/ack', () => {
    const entity = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysDiagnosisEntity.cs',
    );
    expect(entity).toContain('public string icd10fjm { get; set; }');
    expect(entity).toContain('public string zdCode_yb { get; set; }');
    expect(entity).toContain('public string zdmc_yb { get; set; }');
    const repo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Repository/Settlement/SysDiagnosisRepo.cs',
    );
    expect(count(repo, 'select * from xt_zd(nolock)')).toBe(2);
    const api = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Catalog.cs');
    expect(api).toContain('Svc<ISysDiagnosisRepo>().FindEntity(KeyInt(r))');
    expect(api).toContain('var entity = Ent<SysDiagnosisEntity>(r, old);');
    const bff = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(bff).toContain("'SysDiagnosis_GetGridJson': 'paged'");
    expect(bff).toContain("'SysDiagnosis_GetFormJson': 'row'");
    expect(bff).toContain("'SysDiagnosis_SubmitForm': 'ack'");
  });
});
