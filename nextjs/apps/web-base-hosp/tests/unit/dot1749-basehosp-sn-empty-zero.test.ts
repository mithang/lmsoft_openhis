// dot-1749: BaseHosp residual sn rong ChargeCategory (xep chong
// dot-1737 2209d9b51; verify dot-1726 PASS tinh/CONDITIONAL,
// exact 52/36 dat). Goc HOSP.Web ChargeCategory/Form +
// CommonLibrary/ChargeCategoryBase/Form +
// CommonLibrary/SysCommonChargeCategoryForm: input sn text
// placeholder "Giu toi da 4 chu so thap phan", submitForm
// postData.sn rong/null thi postData.sn = 0 truoc SubmitForm.
// FE truoc: sn phan-loai-phi number nhung rong thi bo khoi entity
// (sua xoa sn van giu sn cu qua Ent merge old, tao moi sn null
// thay 0); tab sfdl thu vien chung sn con text tho cung bo rong.
// Nay BaseField.submitEmptyAsZero + helper fieldSubmitValue:
// rong+khai = gui 0, rong+khong khai = khong gui nhu cu, co gia
// tri number ep Number nhu cu; sn 2 config number/step any +
// submitEmptyAsZero + placeholder goc. Backend san, khong sua
// .cs: entity/BaseEntity sn decimal?, API ChargeCategory_
// SubmitForm Ent<SysChargeCategoryEntity>(r, old) + ScopeOrg "*"
// ghi Base, BFF allowlist ack. Residual: tab khang sinh yp/hc,
// Staff audit, zxks ScopeOrg. Khong Shell/HO71/uploadYB/
// ReportUrl/role-gate1480.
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

import {
  fieldSubmitValue,
  type BaseField,
} from '../../src/components/BaseCrudClient';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';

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

const SN =
  "{ name: 'sn', label: 'Thuế suất', type: 'number', step: 'any', submitEmptyAsZero: true, placeholder: 'Giữ tối đa 4 chữ số thập phân' }";

describe('dot-1749 BaseHosp sn rong gui 0 ChargeCategory', () => {
  it('exact dot1321=65 (dot-1759 yp khang sinh) khop page + dot1477 sfxm=43 dot-2536 khong vo (parse bo comment //)', () => {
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

  it('goc 3 form ChargeCategory: sn placeholder + rong/null thi 0', () => {
    for (const rel of [
      'Views/ChargeCategory/Form.cshtml',
      'Views/CommonLibrary/ChargeCategoryBase/Form.cshtml',
      'Views/CommonLibrary/SysCommonChargeCategoryForm.cshtml',
    ]) {
      const form = hosp(rel);
      expect(form).toContain('<input id="sn" name="sn" type="text"');
      expect(form).toContain('placeholder="Giữ tối đa 4 chữ số thập phân"');
      expect(form).toContain('if (postData.sn == "" || postData.sn == null) {');
      expect(form).toContain('postData.sn = 0;');
    }
  });

  it('FE sn 2 config: phan-loai-phi + tab sfdl dung 1 lan, thu tu giu nguyen', () => {
    const src = page('thanh-toan/phan-loai-phi');
    expect(count(src, SN)).toBe(1);
    expect(count(src, "name: 'sn'")).toBe(1);
    const names = [...src.matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);
    expect(names.slice(names.indexOf('sn') - 1, names.indexOf('sn') + 2)).toEqual([
      'reportdlcode', // dot-2559: 3 ma bao cao truoc sn nhu Form goc
      'sn',
      'zt',
    ]);
    const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
    expect(count(tabs, SN)).toBe(1);
    const sfdl = commonLibraryTabConfigs.sfdl.fields;
    const sn = sfdl.find((f) => f.name === 'sn');
    expect(sn).toMatchObject({
      label: 'Thuế suất',
      type: 'number',
      step: 'any',
      submitEmptyAsZero: true,
      placeholder: 'Giữ tối đa 4 chữ số thập phân',
    });
    expect(sn?.required).toBeUndefined();
    expect(sn?.hideInForm).toBeUndefined();
    expect(sn?.hideInTable).toBeUndefined();
    // dot-2476 review60: +3 select báo cáo gốc trước sn.
    // dot-2536 review79: thu tu form/cot goc, mzzybz/px cot+form-only.
    expect(sfdl.map((f) => f.name)).toEqual([
      'dlmc', 'dlCode', 'py', 'mzzybz', 'dllb', 'ParentId', 'fjmc',
      'fjCode', 'mzprintreportcode', 'mzprintbillcode',
      'reportdlcode', 'mzzybz', 'px', 'sn', 'zt', 'CreatorCode',
      'CreateTime', 'LastModifierCode', 'LastModifyTime', 'px',
    ]);
    // chi 2 config ChargeCategory khai submitEmptyAsZero
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(count(client, 'submitEmptyAsZero?: boolean;')).toBe(1);
  });

  it('helper fieldSubmitValue: rong khai=0, rong thuong=bo, co gia tri nhu cu', () => {
    const sn: BaseField = {
      name: 'sn',
      label: 'Thuế suất',
      type: 'number',
      step: 'any',
      submitEmptyAsZero: true,
    };
    expect(fieldSubmitValue(sn, '')).toEqual({ include: true, value: 0 });
    expect(fieldSubmitValue(sn, '0')).toEqual({ include: true, value: 0 });
    expect(fieldSubmitValue(sn, '0.05')).toEqual({ include: true, value: 0.05 });
    const plainNum: BaseField = { name: 'px', label: 'Thứ tự', type: 'number' };
    expect(fieldSubmitValue(plainNum, '')).toEqual({ include: false });
    expect(fieldSubmitValue(plainNum, '3')).toEqual({ include: true, value: 3 });
    const plainText: BaseField = { name: 'dlmc', label: 'Tên' };
    expect(fieldSubmitValue(plainText, '')).toEqual({ include: false });
    expect(fieldSubmitValue(plainText, 'abc')).toEqual({ include: true, value: 'abc' });
  });

  it('client wiring: submit dung helper, submitExclude + hasValue giu nguyen', () => {
    const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
    expect(client).toContain('const submitted = fieldSubmitValue(f, v);');
    expect(client).toContain('if (submitted.include && !f.submitExclude) {');
    expect(client).toContain('const value = submitted.value;');
    expect(client).toContain(
      "if (v !== '' && f.name !== 'zt' && f.type !== 'password' && !f.submitTopLevel) hasValue = true;",
    );
    expect(client).not.toContain("if (v !== '' && !f.submitExclude) {");
  });

  it('backend/BFF san: sn decimal? + Ent merge old + ack, khong sua .cs', () => {
    const entity = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysChargeCategoryEntity.cs',
    );
    expect(entity).toContain('public decimal? sn { get; set; }');
    const baseEntity = hosp(
      'Newtouch.HIS.Base.Infrastructure/Domain/Entity/Settlement/SysChargeCategoryBaseEntity.cs',
    );
    expect(baseEntity).toContain('public decimal? sn { get; set; }');
    const api = hosp('Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs');
    expect(api).toContain('[HttpPost("ChargeCategory_SubmitForm")]');
    expect(api).toContain('var entity = Ent<SysChargeCategoryEntity>(r, old);');
    const actions = read(join(appRoot, 'src/lib/base-actions.ts'));
    expect(actions).toContain("'ChargeCategory_SubmitForm': 'ack'");
  });
});
