// dot-1790: BaseHosp residual AuthorizedLev/AuthorizedPeriod
// dang ky truy cap Registor (xep chong dot-1774 fe47e9b0d; verify
// dot-1766 PASS tinh/CONDITIONAL, exact yp65/sfxm43 dot-2536 dat, khong
// fix-forward code; dot-1774-verify chua xuat hien truoc commit).
// Goc Registor/Form: AuthorizedLev "Cap quyen" + AuthorizedPeriod
// "Thoi han uy quyen" la DropDownList required tu
// EnumAuthorizedLev/EnumAuthorizedPeriod ToDescSelectList + option
// rong "==Vui long chon==", sau RegCode truoc py (btn_generate/
// AuthToken o giua la tao/lo khoa truy cap — van chan an toan,
// khong mo). Index luoi co 2 cot cung nhan, formatter chu khac
// cung nghia (Dang nhap uy quyen/khau lenh, Hieu luc vinh vien/
// 1 thang/1 nam). FE truoc thieu han 2 field: khong xem/sua duoc
// cap quyen/thoi han, tao moi luu null thay vi bat buoc chon nhu
// goc, sua giu gia tri cu qua Ent merge old. Nay 2 select required
// sau RegCode truoc py, options theo Description enum nhu dropdown
// form goc (nguon chac chan, tien le dot-1601), hien ca form+luoi;
// knownSelectCellLabel them 2 ten de luoi chieu nhan thay ma tho,
// ma la fallback ma goc thay vi rong nhu else formatter goc.
// Backend san, khong sua .cs: AccessAuthEntity int? ca 2, repo
// FindList select * xt_accessregistor (Safe chi cat accesskey),
// API GetRegistorForm FindEntity + SubmitForm Ent merge old +
// RegistProcess ghi old.AuthorizedLev/Period khi sua, Insert khi
// tao; Registor_GetAccessKey van Blocked; BFF paged/row/ack san.
// Exact yp dot1321 65 + sfxm dot1477 36 giu nguyen. Residual:
// Staff audit, zxks ScopeOrg. Khong Shell/HO71/uploadYB/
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

const LEV = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '0', label: 'Đăng nhập mô phỏng' },
  { value: '1', label: 'Truy cập bằng salt' },
  { value: '2', label: 'Truy cập bằng token' },
];
const PERIOD = [
  { value: '', label: '==Vui lòng chọn==' },
  { value: '0', label: 'Dài hạn' },
  { value: '1', label: 'Tháng' },
  { value: '2', label: 'Nửa năm' },
  { value: '3', label: 'Năm' },
];

describe('dot-1790 BaseHosp Registor AuthorizedLev/AuthorizedPeriod', () => {
  it('exact dot1321=60 khop page + dot1477 sfxm=43 dot-2536 giu nguyen (parse bo comment //)', () => {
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
    expect(exact1321).toHaveLength(60); // dot-3048: danh sách inline thật 60 (5 cột lưới đã chuyển vào commonLibraryMedicineGridColumns, dot-2581); số 65 cũ làm test đỏ oan
    expect(exact1321).toEqual(pageNames);
    const t1477 = strip(read(join(unitDir, 'dot1477-basehosp-commonlibrary-tabs.test.ts')));
    const exact1477 = quoted(t1477.match(/sfxm: \{[\s\S]*?fields: \[([\s\S]*?)\],\s*\},/)![1]);
    expect(exact1477).toHaveLength(43); // dot-2536 sfxm cot/form-only theo ChargeItemForm/gridList4 goc (36+7 trung ten)
    expect(exact1477).toContain('sfbz');
  });

  it('goc Registor Form/Index + enum: 2 dropdown required sau RegCode truoc py, luoi 2 cot', () => {
    const form = hosp('Areas/AccessManage/Views/Registor/Form.cshtml');
    expect(form).toContain('Cấp quyền:');
    expect(form).toContain(
      '@Html.DropDownList("AuthorizedLev", Newtouch.Infrastructure.EnumAuthorizedLev.saltaccess.ToDescSelectList(), "==Vui lòng chọn==", new { @class = "form-control required" })',
    );
    expect(form).toContain('Thời hạn ủy quyền:');
    expect(form).toContain(
      '@Html.DropDownList("AuthorizedPeriod", Newtouch.Infrastructure.EnumAuthorizedPeriod.longtime.ToDescSelectList(), "==Vui lòng chọn==", new { @class = "form-control required" })',
    );
    const order = ['id="RegCode"', '"AuthorizedLev"', '"AuthorizedPeriod"', 'id="py"'];
    const idx = order.map((s) => form.indexOf(s));
    expect(idx.every((v, i) => i === 0 || v > idx[i - 1])).toBe(true);
    const en = hosp('Newtouch.HIS.Base.Infrastructure/Infrastructure/EnumAuthorized.cs');
    for (const lit of [
      '[Description("Đăng nhập mô phỏng")]',
      'imitatelogin = 0',
      '[Description("Truy cập bằng salt")]',
      'saltaccess = 1',
      '[Description("Truy cập bằng token")]',
      'tokenaccess = 2',
      '[Description("Dài hạn")]',
      'longtime = 0',
      '[Description("Tháng")]',
      'month = 1',
      '[Description("Nửa năm")]',
      'partyear = 2',
      '[Description("Năm")]',
      'year = 3',
    ])
      expect(en).toContain(lit);
    const index = hosp('Areas/AccessManage/Views/Registor/Index.cshtml');
    expect(index).toContain("label: 'Cấp quyền', name: 'AuthorizedLev'");
    expect(index).toContain("label: 'Thời hạn ủy quyền', name: 'AuthorizedPeriod'");
  });

  it('FE dang-ky-truy-cap: 2 select required options enum, cot Index + form Form tach (dot-2587), khoa van chan', () => {
    const src = page('he-thong/dang-ky-truy-cap');
    expect(src).toContain(
      "{ name: 'AuthorizedLev', label: 'Cấp quyền', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Đăng nhập mô phỏng' }, { value: '1', label: 'Truy cập bằng salt' }, { value: '2', label: 'Truy cập bằng token' }] }",
    );
    expect(src).toContain(
      "{ name: 'AuthorizedPeriod', label: 'Thời hạn ủy quyền', type: 'select', required: true, hideInTable: true, options: [{ value: '', label: '==Vui lòng chọn==' }, { value: '0', label: 'Dài hạn' }, { value: '1', label: 'Tháng' }, { value: '2', label: 'Nửa năm' }, { value: '3', label: 'Năm' }] }",
    );
    // dot-2587: ban cot-only (formatter luoi goc) + ban form-only
    // (Description enum) nen moi field enum xuat hien 2 lan.
    expect(count(src, "name: 'AuthorizedLev'")).toBe(2);
    expect(count(src, "name: 'AuthorizedPeriod'")).toBe(2);
    const names = [...src.matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);
    expect(names).toEqual([
      'RegName', 'RegCode', 'AuthorizedLev', 'AuthorizedPeriod', 'Memo', 'zt',
      'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime', 'px',
      'RegName', 'RegCode', 'AuthorizedLev', 'AuthorizedPeriod', 'py', 'Memo',
      'px', 'zt',
    ]);
    // tao/lo khoa truy cap van chan nhu cu, khong mo AuthToken/GetAccessKey
    expect(src).not.toContain('AuthToken');
    expect(src).not.toContain('GetAccessKey');
    expect(src).not.toContain('btn_generate');
    expect(src).toContain('không mở ở cổng mới — giữ chặn vì lý do an toàn.');
  });

  it('knownSelectCellLabel chieu nhan 2 field, ma la/rong/field khac fallback', () => {
    expect(knownSelectCellLabel('AuthorizedLev', 0, LEV)).toBe('Đăng nhập mô phỏng');
    expect(knownSelectCellLabel('AuthorizedLev', '1', LEV)).toBe('Truy cập bằng salt');
    expect(knownSelectCellLabel('AuthorizedLev', 2, LEV)).toBe('Truy cập bằng token');
    expect(knownSelectCellLabel('AuthorizedPeriod', 0, PERIOD)).toBe('Dài hạn');
    expect(knownSelectCellLabel('AuthorizedPeriod', '1', PERIOD)).toBe('Tháng');
    expect(knownSelectCellLabel('AuthorizedPeriod', 2, PERIOD)).toBe('Nửa năm');
    expect(knownSelectCellLabel('AuthorizedPeriod', '3', PERIOD)).toBe('Năm');
    expect(knownSelectCellLabel('AuthorizedLev', 9, LEV)).toBeUndefined();
    expect(knownSelectCellLabel('AuthorizedPeriod', '', PERIOD)).toBeUndefined();
    expect(knownSelectCellLabel('AuthorizedPeriod', null, PERIOD)).toBeUndefined();
    expect(knownSelectCellLabel('RegCode', '1', LEV)).toBeUndefined();
  });

  it('backend/BFF san: entity/list/form/submit + GetAccessKey van Blocked', () => {
    const entity = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/AccessManage/AccessAuthEntity.cs',
    );
    expect(entity).toContain('public int? AuthorizedLev { get; set; }');
    expect(entity).toContain('public int? AuthorizedPeriod { get; set; }');
    const repo = hosp(
      'Newtouch.HIS.Base.Infrastructure/Repository/AccessManage/AccessAuthRepo.cs',
    );
    expect(repo).toContain('select * from xt_accessregistor with(nolock)');
    expect(repo).toContain('old.AuthorizedLev = entity.AuthorizedLev;');
    expect(repo).toContain('old.AuthorizedPeriod = entity.AuthorizedPeriod;');
    const api = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs');
    expect(api).toContain('Svc<IAccessAuthRepo>().FindList(pagination, Keyword(r), Org(r))');
    expect(api).toContain('Safe(Svc<IAccessAuthRepo>().FindEntity(Key(r)))');
    expect(api).toContain('var entity = Ent<AccessAuthEntity>(r, old);');
    expect(api).toContain('repo.RegistProcess(entity, keyValue);');
    expect(api).toContain('Không mở GetAccessKey qua API: action này tạo và lộ khóa truy cập.');
    const bff = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(bff).toContain("'Registor_GetRegistorList': 'paged'");
    expect(bff).toContain("'Registor_GetRegistorForm': 'row'");
    expect(bff).toContain("'Registor_SubmitForm': 'ack'");
    expect(bff).not.toContain("'Registor_GetAccessKey':");
  });
});
