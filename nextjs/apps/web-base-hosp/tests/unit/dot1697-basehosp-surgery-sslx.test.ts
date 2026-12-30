// dot-1697: BaseHosp residual sslx Surgery chac chan tu goc
// HOSP.Web SysDiagnosis/Surgery + SurgeryFrom: FE chua co muc
// phau thuat du backend API + allowlist BFF da co san 3 action
// (SurgeryGetGridJson paged / SurgeryUpGetGridJson /
// SurSubmitForm ack). Them BaseCrudClient "Quan tri phau thuat"
// tren trang chan-doan, fields dung thu tu luoi goc
// ssm/ssmc/ssmc_yb/ssm_yb/ssjb/sslx/pym/zt, required dung form
// goc (ssm/ssmc/ssjb/sslx/pym), ssjb select 1/2/3 (form goc
// khong co 4), sslx select EnumSSLX 0 Loai chan doan/1 Loai
// dieu tri/2 Loai thu thuat/3 Phau thuat + nhan o bang qua
// knownSelectCellLabel, zt Hieu luc checkbox (form goc checked),
// khong xoa (goc chi Tao moi/Sua), khong cot audit (luoi goc
// khong audit).
// Sua 2 diem chac chan kem theo:
// - base-actions: SurgeryUpGetGridJson tra entity don (FindEntity)
//   hoac null nhu GetFormJson -> kind 'row', khong phai 'paged'
//   (BasePagedSchema doi {rows:[...]} hoac mang, entity don se
//   fail parse khi preload form sua).
// - backend SurSubmitForm: SurgeryEntity.zt bool duy nhat trong
//   Base, FE checkbox gui "1"/"0", Ent (Newtonsoft ToObject)
//   khong bind chuoi "1" sang bool (tien le dot-1617 yjbz) ->
//   NormalizeBoolFlag(r, "zt") truoc Ent; ApplyFlag sau giu
//   semantics vang mat (sua giu cu, tao mac dinh 1).
// Backend con lai khong sua: list select * xt_ssm, form
// FindEntity, repo SubmitForm check trung ssm + Update 0 row
// fail ro (dot-553), entity du prop.
// Residual giu nguyen: isKss/kssId + tab khang sinh, don vi
// free-text combobox, ypsxCode/kssCode dieu kien uy-quyen,
// Staff audit wj_xtrycx, sn rong ChargeCategory.
// Khong dung Shell/HO71/uploadYB/ReportUrl/role gate dot-1480.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { knownSelectCellLabel } from '../../src/components/BaseCrudClient';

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

// dot-2509: ssmc/ssm_yb/ssmc_yb tách hideInForm (cột lưới gốc) +
// hideInTable (form gốc) để nhãn/thứ tự cả hai đúng Surgery/
// SurgeryFrom (form Mã BHYT trước Tên BHYT, nhãn không "bản").
const FIELDS =
  "fields: [{ name: 'ssm', label: 'Mã bản quốc gia lâm sàng', required: true, placeholder: 'Vui lòng nhập mã' }, { name: 'ssmc', label: 'Tên bản quốc gia lâm sàng', hideInForm: true }, { name: 'ssmc', label: 'Tên phẫu thuật bản quốc gia lâm sàng', required: true, hideInTable: true, placeholder: 'Vui lòng nhập tên' }, { name: 'ssmc_yb', label: 'Tên phẫu thuật bản BHYT', hideInForm: true }, { name: 'ssm_yb', label: 'Mã phẫu thuật bản BHYT', hideInForm: true }, { name: 'ssm_yb', label: 'Mã phẫu thuật BHYT', hideInTable: true, placeholder: '' }, { name: 'ssmc_yb', label: 'Tên phẫu thuật BHYT', hideInTable: true, placeholder: '' }, { name: 'ssjb', label: 'Cấp phẫu thuật', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '1', label: '1' }, { value: '2', label: '2' }, { value: '3', label: '3' }] }, { name: 'sslx', label: 'Loại phẫu thuật', type: 'select', required: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Loại chẩn đoán' }, { value: '1', label: 'Loại điều trị' }, { value: '2', label: 'Loại thủ thuật' }, { value: '3', label: 'Phẫu thuật' }] }, { name: 'pym', label: 'Mã đầu chữ', required: true, placeholder: '' }, { name: 'zt', label: 'Hiệu lực' }]";
const SSLX = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '0', label: 'Loại chẩn đoán' },
  { value: '1', label: 'Loại điều trị' },
  { value: '2', label: 'Loại thủ thuật' },
  { value: '3', label: 'Phẫu thuật' },
];

describe('dot-1697 Surgery/sslx BaseHosp', () => {
  it('gốc: lưới Surgery 8 cột + formatter sslx/zt, form required + EnumSSLX, chỉ tạo/sửa', () => {
    const grid = hosp('Views/SysDiagnosis/Surgery.cshtml');
    for (const col of [
      '{ label: "Mã bản quốc gia lâm sàng", name: "ssm"',
      "{ label: 'Tên bản quốc gia lâm sàng', name: 'ssmc'",
      "{ label: 'Tên phẫu thuật bản BHYT', name: 'ssmc_yb'",
      "{ label: 'Mã phẫu thuật bản BHYT', name: 'ssm_yb'",
      '{ label: "Cấp phẫu thuật", name: "ssjb"',
      "label: 'Loại phẫu thuật', name: 'sslx'",
      'cellVallue == 0 ? "Loại chẩn đoán" : (cellVallue == 1 ? "Loại điều trị" : (cellVallue == 2 ? "Loại thủ thuật" : (cellVallue == 3 ? "Phẫu thuật"',
      "{ label: 'Mã Pinyin', name: 'pym'",
      '{ label: "Hiệu lực", name: "zt"',
      'url: "/SysDiagnosis/SurgeryGetGridJson"',
    ])
      expect(grid).toContain(col);
    expect(grid).not.toContain("name: 'CreatorCode'");
    expect(grid).not.toContain('btn_delete');
    const form = hosp('Views/SysDiagnosis/SurgeryFrom.cshtml');
    for (const input of [
      '<input id="ssm" name="ssm" type="text" class="form-control required"',
      '<input id="ssmc" name="ssmc" type="text" class="form-control required"',
      '<input id="ssm_yb" name="ssm_yb" type="text" class="form-control"',
      '<input id="ssmc_yb" name="ssmc_yb" type="text" class="form-control"',
      '<select id="ssjb" name="ssjb" class="form-control required">',
      '<option value="3">3</option>',
      '@Html.DropDownList("sslx", Newtouch.Infrastructure.EnumSSLX.ss.ToDescSelectList(), "==Vui lòng chọn==", new { @class = "form-control required" })',
      '<input id="pym" name="pym" type="text" class="form-control required"',
      '<input id="zt" name="zt" type="checkbox" checked="checked">',
      'url: "/SysDiagnosis/SurgeryUpGetGridJson"',
      'url: "/SysDiagnosis/SurSubmitForm?keyValue=" + keyValue',
    ])
      expect(form).toContain(input);
    expect(form).not.toContain('<option value="4">4</option>');
    const enumDb = hosp('Newtouch.HIS.Base.Infrastructure/Infrastructure/EnumDB.cs');
    for (const e of [
      '[Description("Loại chẩn đoán")]',
      'zdx = 0,',
      '[Description("Loại điều trị")]',
      'zlx = 1,',
      '[Description("Loại thủ thuật")]',
      'czx = 2,',
      '[Description("Phẫu thuật")]',
      'ss = 3,',
    ])
      expect(enumDb).toContain(e);
  });

  it('FE: mục Quản trị phẫu thuật ×1 đúng fields/actions, không xóa/audit trong config', () => {
    const src = page('du-lieu-co-ban/chan-doan');
    expect(count(src, 'Quản trị phẫu thuật')).toBe(1);
    expect(count(src, FIELDS)).toBe(1);
    expect(count(src, "listAction: 'SysDiagnosis_SurgeryGetGridJson', idField: 'id'")).toBe(1);
    expect(
      count(
        src,
        "formAction: 'SysDiagnosis_SurgeryUpGetGridJson', submitAction: 'SysDiagnosis_SurSubmitForm'",
      ),
    ).toBe(1);
    const surgery = src.slice(src.indexOf('Quản trị phẫu thuật'));
    expect(surgery).not.toContain('deleteAction');
    expect(surgery).not.toContain('CreatorCode');
    expect(surgery).not.toContain('sslxmc');
    // mục chẩn đoán cũ giữ nguyên
    expect(src).toContain("listAction: 'SysDiagnosis_GetGridJson', idField: 'zdId'");
  });

  it('backend/BFF: kind row cho form, NormalizeBoolFlag zt trước Ent, repo/entity đủ', () => {
    const actions = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(actions).toContain("'SysDiagnosis_SurgeryGetGridJson': 'paged',");
    expect(actions).toContain("'SysDiagnosis_SurgeryUpGetGridJson': 'row',");
    expect(actions).not.toContain("'SysDiagnosis_SurgeryUpGetGridJson': 'paged',");
    expect(actions).toContain("'SysDiagnosis_SurSubmitForm': 'ack',");
    const catalog = hosp(
      'Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Catalog.cs',
    );
    const sur = catalog.slice(catalog.indexOf('SysDiagnosis_SurSubmitForm'));
    expect(catalog).toContain('Svc<ISysSurgeryRepo>().SurgeryGetGridJson(pagination, Keyword(r))');
    expect(catalog).toContain(
      'return keyValue.HasValue ? Svc<ISysSurgeryRepo>().FindEntity(keyValue.Value) : null;',
    );
    const norm = sur.indexOf('NormalizeBoolFlag(r, "zt");');
    const ent = sur.indexOf('var entity = Ent<SurgeryEntity>(r, old);');
    expect(norm).toBeGreaterThan(-1);
    expect(ent).toBeGreaterThan(norm);
    expect(sur).toContain('ApplyFlag(entity, r, "zt", keyValue.HasValue);');
    const repo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Repository/Settlement/SysSurgeryRepo.cs',
    );
    expect(repo).toContain('select * from xt_ssm(nolock)');
    expect(repo).toContain('throw new FailedException("Mã không được trùng lặp");');
    const entity = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SurgeryEntity.cs',
    );
    for (const prop of [
      'public int id { get; set; }',
      'public string ssm { get; set; }',
      'public string ssmc { get; set; }',
      'public int ssjb { get; set; }',
      'public string sslx { get; set; }',
      'public string pym { get; set; }',
      'public bool zt { get; set; }',
      'public string ssm_yb { get; set; }',
      'public string ssmc_yb { get; set; }',
    ])
      expect(entity).toContain(prop);
  });

  it('helper: sslx 0-3 nhãn gốc, mã lạ/rỗng fallback, field ngoài allowlist giữ mã', () => {
    expect(knownSelectCellLabel('sslx', '0', SSLX)).toBe('Loại chẩn đoán');
    expect(knownSelectCellLabel('sslx', 1, SSLX)).toBe('Loại điều trị');
    expect(knownSelectCellLabel('sslx', '2', SSLX)).toBe('Loại thủ thuật');
    expect(knownSelectCellLabel('sslx', '3', SSLX)).toBe('Phẫu thuật');
    expect(knownSelectCellLabel('sslx', '9', SSLX)).toBeUndefined();
    expect(knownSelectCellLabel('sslx', '', SSLX)).toBeUndefined();
    expect(knownSelectCellLabel('sslx', null, SSLX)).toBeUndefined();
    expect(knownSelectCellLabel('ssjb', '1', SSLX)).toBeUndefined();
  });
});
