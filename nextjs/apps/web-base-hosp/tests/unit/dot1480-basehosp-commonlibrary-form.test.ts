// dot-1480: Them/Sua ban ghi thu vien chung SysCommon* orgId="*" dung goc.
// Goc HOSP.Web CommonLibrary/Index.cshtml btn_add/edit1-5:
//  yp   SysCommonMedicineAdd?orgId=* (+keyValue khi sua) -> preload
//       /CommonLibrary/GetFormJson (xt_yp_base), submit
//       /SysMedicine/submitForm?keyValue postData.OrganizeId='*'
//  sfdl SysCommonChargeCategoryForm?orgId=* -> preload
//       /ChargeCategory/GetFormJson orgId='*', submit
//       /ChargeCategory/SubmitForm?orgId=*&&keyValue
//  hc   SysCommonStuffAdd nhu yp (dlCode='18' chi la loc luoi)
//  sfxm ChargeItemForm?orgId=* -> preload /SysChargeItem/GetFormJson,
//       submit /SysChargeItem/SubmitForm organizeId='*'
//       (btn_edit4 goc mo /SysChargeItem/Form khong orgId; API
//       ScopeOrg doc/ghi Base dung thu vien chung hon, ghi ro residual)
//  yzpc SysMedicalOrderFrequencyForm?orgId=* (+yzpcId) -> preload
//       GetFormJson orgId, submit SubmitForm?yzpcId entity.OrganizeId
// Backend truoc dot nay: SysMedicine/ChargeCategory/SysChargeItem
// SubmitForm+GetFormJson da ScopeOrg allowStar ghi bang Base; rieng
// SysMedicine merge old tu xt_yp (sai bang khi org="*") va yzpc
// GetForm/Submit chi Org(r) -> dot nay sua 2 diem do, Delete giu Org
// (goc CommonLibrary khong co nut xoa). BFF chi cap orgScope="*" khi
// marker libraryScope='common' + action form/submit allowlist; trang
// danh muc thuong khong marker van org session; Sync khong orgScope.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';
import { libraryScopePayload, tableFields } from '../../src/components/BaseCrudClient';
import {
  COMMON_LIBRARY_FORM_ACTIONS,
  COMMON_LIBRARY_GRID_ACTIONS,
  withBaseOrgScope,
} from '../../src/lib/base-bff';
import { BASE_READ_ACTIONS, BASE_WRITE_ACTIONS } from '../../src/lib/base-actions';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = read(join(appRoot, 'src/app/he-thong/thu-vien-chung/page.tsx'));
const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
const settlement = read(
  join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs'),
);
const pharmacy = read(
  join(repoRoot, 'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Pharmacy.cs'),
);
const originIndex = read(
  join(repoRoot, 'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/CommonLibrary/Index.cshtml'),
);
const originForm = (name: string) =>
  read(join(repoRoot, `nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/CommonLibrary/${name}`));

const EXPECTED = {
  sfdl: { formAction: 'ChargeCategory_GetFormJson', submitAction: 'ChargeCategory_SubmitForm' },
  hc: { formAction: 'CommonLibrary_GetFormJson', submitAction: 'SysMedicine_SubmitForm' },
  sfxm: { formAction: 'SysChargeItem_GetFormJson', submitAction: 'SysChargeItem_SubmitForm' },
  yzpc: {
    formAction: 'SysMedicalOrderFrequency_GetFormJson',
    submitAction: 'SysMedicalOrderFrequency_SubmitForm',
  },
} as const;

describe('dot-1480 CommonLibrary Them/Sua orgId="*"', () => {
  it('goc: 5 form orgId=* + submit dung controller tung tab', () => {
    for (const url of [
      '/CommonLibrary/SysCommonMedicineAdd?orgId=*',
      '/CommonLibrary/SysCommonChargeCategoryForm?orgId=*',
      '/CommonLibrary/SysCommonStuffAdd?orgId=*',
      '/CommonLibrary/ChargeItemForm?orgId=*',
      '/CommonLibrary/SysMedicalOrderFrequencyForm?orgId=*',
    ]) {
      expect(originIndex).toContain(url);
    }
    expect(originForm('SysCommonMedicineAdd.cshtml')).toContain("postData.OrganizeId= '*';");
    expect(originForm('SysCommonMedicineAdd.cshtml')).toContain('url: "/CommonLibrary/GetFormJson"');
    expect(originForm('SysCommonStuffAdd.cshtml')).toContain("postData.OrganizeId= '*';");
    expect(originForm('SysCommonChargeCategoryForm.cshtml')).toContain(
      'url: "/ChargeCategory/SubmitForm?orgId=*&&keyValue="',
    );
    expect(originForm('ChargeItemForm.cshtml')).toContain("postData.organizeId = '*';");
    expect(originForm('SysMedicalOrderFrequencyForm.cshtml')).toContain(
      'url: "/SysMedicalOrderFrequency/SubmitForm?yzpcId="',
    );
  });

  it.each(Object.entries(EXPECTED))(
    'tab %s: libraryScope + form/submit dung goc, khong delete/uy quyen gia',
    (key, exp) => {
      const cfg = commonLibraryTabConfigs[key as keyof typeof EXPECTED];
      expect(cfg.libraryScope).toBe(true);
      expect(cfg.formAction).toBe(exp.formAction);
      expect(cfg.submitAction).toBe(exp.submitAction);
      expect(cfg.deleteAction).toBeUndefined();
      expect(cfg.pharmacyEmpowerment).toBeUndefined();
      expect(libraryScopePayload(cfg)).toEqual({ libraryScope: 'common' });
      // Cot luoi giu nguyen dot-1477: field form-only hideInTable.
      for (const f of cfg.fields) {
        if (f.hideInTable) expect(tableFields(cfg.fields)).not.toContain(f);
      }
    },
  );

  it('tab yp inline: libraryScope + CommonLibrary_GetFormJson/SysMedicine_SubmitForm', () => {
    expect(page).toContain('libraryScope: true');
    expect(page).toContain("formAction: 'CommonLibrary_GetFormJson'");
    expect(page).toContain("submitAction: 'SysMedicine_SubmitForm'");
    expect(page).toContain('Thêm mới/Sửa tại đây ghi thẳng vào thư viện chung');
    expect(page).not.toContain('chưa mở ở cổng mới');
    expect(tabs).not.toContain('chưa wiring');
  });

  it('field bat buoc form goc co mat (yp/hc, sfdl, sfxm, yzpc)', () => {
    const required = (fields: { name: string; required?: boolean }[]) =>
      fields.filter((f) => f.required).map((f) => f.name);
    expect(required(commonLibraryTabConfigs.hc.fields)).toEqual(
      expect.arrayContaining([
        'ypmc', 'ypCode', 'py', 'ypgg', 'lsj', 'dlCode', 'bzdw',
        'jldw', 'jl', 'ybbz', 'zfxz', 'zycldw', 'mzcldw',
      ]),
    );
    expect(required(commonLibraryTabConfigs.sfdl.fields)).toEqual(
      expect.arrayContaining(['dlmc', 'dlCode', 'py', 'mzzybz']),
    );
    expect(required(commonLibraryTabConfigs.sfxm.fields)).toEqual(
      expect.arrayContaining([
        'sfxmmc', 'sfxmCode', 'py', 'dj', 'sfdlCode', 'dw', 'mzzybz', 'ybbz',
      ]),
    );
    // ssdj goc chi bat buoc khi sfdlCode='13' (ChargeItemForm) -> optional.
    expect(
      commonLibraryTabConfigs.sfxm.fields.find((f) => f.name === 'ssdj')?.required,
    ).toBeUndefined();
    expect(required(commonLibraryTabConfigs.yzpc.fields)).toEqual(
      expect.arrayContaining([
        'yzpcCode', 'yzpcmc', 'yzpcmcsm', 'zxcs', 'zxzq', 'zxzqdw', 'zbz', 'zxsj',
      ]),
    );
  });

  it('BaseCrudClient: marker kem preload + submit, khong kem Sync/delete', () => {
    expect(client).toContain('libraryScopePayload(config)');
    expect(client).toContain('{ ...params, ...libraryScopePayload(config) }');
    // Payload submit co marker; runAction (Sync) va deleteRow khong.
    const submit = client.slice(client.indexOf('async function submitForm'), client.indexOf('async function runAction'));
    expect(submit).toContain('...libraryScopePayload(config)');
    const run = client.slice(client.indexOf('async function runAction'), client.indexOf('async function deleteRow'));
    expect(run).not.toContain('libraryScope');
    const del = client.slice(client.indexOf('async function deleteRow'), client.indexOf('async function openEmpowerment'));
    expect(del).not.toContain('libraryScope');
    expect(libraryScopePayload({ title: '', description: '', listAction: 'x', fields: [] })).toEqual({});
  });

  it('BFF: marker chi cap orgScope cho grid+form allowlist, strip marker', () => {
    expect([...COMMON_LIBRARY_FORM_ACTIONS].sort()).toEqual([
      'ChargeCategory_GetFormJson',
      'ChargeCategory_SubmitForm',
      'CommonLibrary_GetFormJson',
      'SysChargeItem_GetFormJson',
      'SysChargeItem_SubmitForm',
      'SysMedicalOrderFrequency_GetFormJson',
      'SysMedicalOrderFrequency_SubmitForm',
      'SysMedicine_SubmitForm',
    ]);
    for (const action of [...COMMON_LIBRARY_GRID_ACTIONS, ...COMMON_LIBRARY_FORM_ACTIONS]) {
      expect(withBaseOrgScope(action, { libraryScope: 'common', keyValue: 1 })).toEqual({
        keyValue: 1,
        orgScope: '*',
      });
      // Trang danh muc thuong khong marker: org session nhu cu.
      expect(withBaseOrgScope(action, { keyValue: 1 })).toEqual({ keyValue: 1 });
      expect(withBaseOrgScope(action, { libraryScope: 'x', keyValue: 1 })).toEqual({ keyValue: 1 });
    }
    // Sync/Delete/action khac co marker cung khong nhan orgScope.
    for (const action of [
      'CommonLibrary_Sync',
      'SysMedicalOrderFrequency_DeleteForm',
      'ChargeCategory_UpdateZt',
      'SysChargeItem_UpdateZt',
    ]) {
      expect(withBaseOrgScope(action, { libraryScope: 'common' })).toEqual({});
    }
    // Moi action form/submit deu nam trong allowlist BFF doc/ghi.
    for (const action of COMMON_LIBRARY_FORM_ACTIONS) {
      expect(BASE_READ_ACTIONS[action] ?? BASE_WRITE_ACTIONS[action]).toBeTruthy();
    }
  });

  it('backend: thuoc merge old Base khi "*", yzpc GetForm/Submit ScopeOrg, Delete Org', () => {
    const med = pharmacy.slice(
      pharmacy.indexOf('SysMedicine_SubmitForm'),
      pharmacy.indexOf('SysMedicine_YibaoUploadApi'),
    );
    expect(med).toContain('var org = ScopeOrg(r);');
    expect(med).toContain('Svc<ICommonLibraryDmnService>().GetFormJson(keyValue.Value)');
    expect(med).toContain('RequireMedicalOrg(org, allowStar: true)');
    const yzpcForm = settlement.slice(
      settlement.indexOf('SysMedicalOrderFrequency_GetFormJson'),
      settlement.indexOf('SysMedicalOrderFrequency_SubmitForm'),
    );
    expect(yzpcForm).toContain('ScopeOrg(r)');
    expect(yzpcForm).not.toContain(', Org(r))');
    const yzpcWrite = settlement.slice(
      settlement.indexOf('SysMedicalOrderFrequency_SubmitForm'),
      settlement.indexOf('SysAgriInsuranceChargeCategory'),
    );
    expect(yzpcWrite).toContain('repo.GetOrderFrequencyEntity(yzpcId.Value, org)');
    expect(yzpcWrite).toContain('ForceIdentity(entity, r, org, yzpcId.HasValue)');
    expect(yzpcWrite).toContain('DeleteForm(Org(r), yzpcId.Value)');
    // sfdl/sfxm submit da ghi Base khi "*" tu truoc, khoa lai.
    expect(settlement).toContain('Svc<ISysChargeCategoryBaseRepo>()');
    expect(settlement).toContain('Svc<ISysChargeItemBaseRepo>()');
  });
});
