// dot-1477: residual dot-1470 — 4 tab goc sfdl/hc/sfxm/yzpc chua co
// luoi nen chua wiring Type. Doi chieu goc HOSP.Web
// CommonLibrary/Index.cshtml myTab/gridList1-5 + btn_Sync1-5:
//  yp   gridList1 /CommonLibrary/GetGridJson organizeId="*" key ypId
//  sfdl gridList2 /ChargeCategory/GetTreeGridJson organizeId="*" key dlId
//  hc   gridList3 /CommonLibrary/GetGridJson organizeId="*" dlCode='18' key ypId
//  sfxm gridList4 /SysChargeItem/GetGridJson organizeId="*" sfdl key sfxmId
//  yzpc gridList5 /SysMedicalOrderFrequency/GetGridJson orgId='*' key yzpcId
// Sync moi tab: POST /CommonLibrary/Sync {Type, idList: selarrrow,
// organizeId dich}; backend HOSP.API CommonLibrary_Sync da du 5 Type
// (dot-1470 khoa), dich Org(r) session, tran 500.
// Backend luoi: ChargeCategory_GetTreeGridJson + SysChargeItem_GetGridJson
// da ScopeOrg (org="*" doc bang Base/xt_sfxm_base); yzpc truoc dot nay
// chi Org(r) nen khong doc duoc "*" -> doi ScopeOrg (chi GetGridJson,
// Submit/Delete giu Org). BFF chi cap orgScope="*" khi marker
// libraryScope='common' + action luoi trong allowlist, de trang danh
// muc thuong dung chung action van doc to chuc session.
// Them/sua ban ghi thu vien chung (SysCommon*Form orgId="*" goc) chua
// wiring o dot nay; dot-1480 da wiring (test dot1480 khoa chi tiet,
// test nay cap nhat fields/submitAction/BFF/backend theo trang thai moi).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';
import { COMMON_LIBRARY_GRID_ACTIONS, withBaseOrgScope } from '../../src/lib/base-bff';
import { sanitizeBasePayload } from '../../src/lib/base-actions';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = read(join(appRoot, 'src/app/he-thong/thu-vien-chung/page.tsx'));
const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
const settlement = read(
  join(
    repoRoot,
    'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Settlement.cs',
  ),
);
const origin = read(
  join(
    repoRoot,
    'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Views/CommonLibrary/Index.cshtml',
  ),
);

const EXPECTED = {
  sfdl: {
    listAction: 'ChargeCategory_GetTreeGridJson',
    idField: 'dlId',
    fixedParams: { libraryScope: 'common' },
    // dot-1601: +fjCode (enum bat buoc form goc, hideInTable).
    // dot-2476 review60: +mzprintreportcode/mzprintbillcode/
    // reportdlcode (3 select SysCommonChargeCategoryForm goc).
    // dot-2536 review79: thu tu form SysCommonChargeCategoryForm +
    // cot gridList2 goc, mzzybz/px cot-only + form-only (18+2).
    fields: ['dlmc', 'dlCode', 'py', 'mzzybz', 'dllb', 'ParentId', 'fjmc', 'fjCode', 'mzprintreportcode', 'mzprintbillcode', 'reportdlcode', 'mzzybz', 'px', 'sn', 'zt', 'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime', 'px'], // dot-1660 audit cot-only
  },
  hc: {
    listAction: 'CommonLibrary_GetGridJson',
    idField: 'ypId',
    fixedParams: { dlCode: '18' },
    // dot-2581 review94 A370: 22 cot-only gridList3 goc dung chung
    // tab yp o dau + form cu an cot (bo 5 cot-only duoi cu trung cot).
    fields: ['ypCode', 'ypmc', 'ybdm', 'gjybmc', 'gjybdm', 'ypgg', 'ypzsm', 'zfxz', 'lsj', 'bzdw', 'mzcls', 'mzcldw', 'zycls', 'zycldw', 'djdw', 'zfbl', 'sfdlMc', 'ycmc', 'ypbzdm', 'mzzybz', 'cxjje', 'zt', 'ypmc', 'ypCode', 'py', 'ypgg', 'ycmc', 'sfdlMc', 'ypflMc', 'lsj', 'zt', 'dlCode', 'bzdw', 'jldw', 'jl', 'ybbz', 'zfxz', 'zycldw', 'mzcldw', 'jzlx', 'jybz', 'jx', 'yptssx', 'tsypbz', 'spm', 'pzwh', 'mrjl', 'mrpc', 'mryf', 'gjybdm', 'gjybmc', 'ybdm', 'ybgg', 'zfbl', 'bz', 'pfj', 'zxdw', 'zycls', 'mzcls', 'bzs', 'dcxl', 'mbxl', 'isKss', 'kssType1', 'kssType2', 'qxjb', 'jlfwks', 'jlfwjs', 'pcfwks', 'pcfwjs', 'DDDnum', 'DDDdw', 'kssjldw', 'xj', 'kp', 'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime', 'px'],
  },
  sfxm: {
    listAction: 'SysChargeItem_GetGridJson',
    idField: 'sfxmId',
    fixedParams: { libraryScope: 'common' },
    // dot-2536 review79: thu tu form ChargeItemForm + cot gridList4
    // goc, gg/ybdm/gjybdm/gjybmc/sccj/cxjje/px cot-only + form-only
    // (36+7=43; dot-1601 jjcl, dot-1610 ssbz/tsbz/sfbz, dot-1627
    // badlCode/sqlx, dot-1643 zfxz/pzwh/wjdm/duration/bz/zfbl/dwjls,
    // dot-1660 audit cot-only, dot-1705 zxks sau badlCode).
    fields: [
      'sfxmmc', 'gg', 'sfxmCode', 'py', 'ssdj', 'ybdm', 'gjybdm',
      'gjybmc', 'sccj', 'zfxz', 'zfbl', 'jjcl', 'dj', 'dw', 'dwjls',
      'sfdlCode', 'badlCode', 'zxks', 'pzwh', 'gg', 'sccj', 'ybbz',
      'gjybdm', 'ybdm', 'mzzybz', 'sfdlmc', 'cxjje', 'cxjje',
      'gjybmc', 'ssbz', 'tsbz', 'sfbz', 'sqlx', 'wjdm', 'duration',
      'px', 'zt', 'bz',
      'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime', 'px',
    ],
  },
  yzpc: {
    listAction: 'SysMedicalOrderFrequency_GetGridJson',
    idField: 'yzpcId',
    fixedParams: { libraryScope: 'common' },
    // dot-2536 review79: form SysMedicalOrderFrequencyForm + cot
    // gridList5 goc, yzpcCode/yzpcmc cot-only + form-only (13+2).
    fields: ['yzpcCode', 'yzpcmc', 'yzpcmc', 'yzpcmcsm', 'yzpcCode', 'zxcs', 'zxzq', 'zxzqdw', 'zbz', 'zxsj', 'zt', 'CreatorCode', 'CreateTime', 'LastModifierCode', 'LastModifyTime'], // dot-1660 audit cot-only
  },
} as const;

describe('dot-1477 CommonLibrary 5 tab sfdl/hc/sfxm/yzpc', () => {
  it('goc: 5 tab + url luoi + dlCode 18 + Type Sync tung tab', () => {
    for (const label of [
      'Thuốc cơ bản', 'Nhóm thu phí lớn cơ bản', 'Vật tư cơ bản',
      'Hạng mục thu phí cơ bản', 'Tần suất y lệnh',
    ]) {
      expect(origin).toContain(label);
      expect(tabs + page).toContain(label);
    }
    expect(origin).toContain('url: "/ChargeCategory/GetTreeGridJson"');
    expect(origin).toContain('url: "/SysChargeItem/GetGridJson"');
    expect(origin).toContain('url: "/SysMedicalOrderFrequency/GetGridJson"');
    expect(origin).toContain("dlCode:'18'");
    for (const t of ['yp', 'sfdl', 'hc', 'sfxm', 'yzpc']) {
      expect(origin).toContain(`Type:"${t}"`);
    }
  });

  it.each(Object.entries(EXPECTED))(
    'tab %s: listAction/idField/fixedParams/fields dung goc, Sync Type+idList, submit thu vien chung dot-1480',
    (key, exp) => {
      const cfg = commonLibraryTabConfigs[key as keyof typeof EXPECTED];
      expect(cfg.listAction).toBe(exp.listAction);
      expect(cfg.idField).toBe(exp.idField);
      expect(cfg.fixedParams).toEqual(exp.fixedParams);
      expect(cfg.fields.map((f) => f.name)).toEqual([...exp.fields]);
      // dot-1480: Them/Sua thu vien chung da wiring that.
      expect(cfg.libraryScope).toBe(true);
      expect(cfg.formAction).toBeTruthy();
      expect(cfg.submitAction).toBeTruthy();
      expect(cfg.deleteAction).toBeUndefined();
      expect(cfg.toolbarActions).toHaveLength(1);
      const sync = cfg.toolbarActions![0];
      expect(sync.action).toBe('CommonLibrary_Sync');
      expect(sync.params).toEqual({ Type: `=${key}` });
      expect(sync.selectedIdsParam).toBe('idList');
      expect(sync.confirm).toBeTruthy();
    },
  );

  it('sfxm: o loc sfdl that (backend sfdlCode=@sfdl), select FK goc dot-1883', () => {
    expect(commonLibraryTabConfigs.sfxm.searchFields?.map((f) => f.name)).toEqual(['sfdl']);
    expect(settlement).toContain('P(r, "sfdl")');
  });

  it('trang: 5 tab qua CommonLibraryTabs, yp inline, ghi ro them/sua ghi vao thu vien chung (dot-1480)', () => {
    expect(page).toContain('<CommonLibraryTabs medicineConfig={');
    expect(page).toContain("params: { Type: '=yp' }, selectedIdsParam: 'idList'");
    expect(page).toContain('Thêm mới/Sửa tại đây ghi thẳng vào thư viện chung');
    expect(page).not.toContain("action: 'CommonLibrary_SyncYbyp'");
    // Chi tab dang chon mount + key theo tab (yp/hc cung listAction).
    expect(tabs).toContain('<BaseCrudClient key={active} config={config} />');
    expect(tabs).toContain('role="tablist"');
  });

  it('BFF: marker libraryScope chi cap orgScope cho 3 action luoi, strip marker, trang thuong/Sync khong doi', () => {
    expect([...COMMON_LIBRARY_GRID_ACTIONS].sort()).toEqual([
      'ChargeCategory_GetTreeGridJson',
      'SysChargeItem_GetGridJson',
      'SysMedicalOrderFrequency_GetGridJson',
    ]);
    for (const action of COMMON_LIBRARY_GRID_ACTIONS) {
      expect(withBaseOrgScope(action, { libraryScope: 'common', keyword: 'a' })).toEqual({
        keyword: 'a',
        orgScope: '*',
      });
      // Trang danh muc thuong khong marker: giu nguyen (doc org session).
      expect(withBaseOrgScope(action, { keyword: 'a' })).toEqual({ keyword: 'a' });
      // Marker sai gia tri: khong cap, van strip.
      expect(withBaseOrgScope(action, { libraryScope: 'x', keyword: 'a' })).toEqual({
        keyword: 'a',
      });
    }
    // Sync khong bao gio nhan orgScope ke ca co marker: dich org session.
    expect(
      withBaseOrgScope('CommonLibrary_Sync', { libraryScope: 'common', Type: 'sfdl', idList: [1] }),
    ).toEqual({ Type: 'sfdl', idList: [1] });
    // dot-1480: submit form thu vien chung co marker duoc cap orgScope;
    // action ghi ngoai allowlist form/grid van khong duoc cap.
    expect(
      withBaseOrgScope('SysMedicalOrderFrequency_SubmitForm', { libraryScope: 'common' }),
    ).toEqual({ orgScope: '*' });
    expect(
      withBaseOrgScope('SysMedicalOrderFrequency_DeleteForm', { libraryScope: 'common' }),
    ).toEqual({});
    // yp/hc: CommonLibrary_GetGridJson luon orgScope nhu dot-1470, dlCode giu nguyen.
    expect(withBaseOrgScope('CommonLibrary_GetGridJson', { dlCode: '18' })).toEqual({
      dlCode: '18',
      orgScope: '*',
    });
    // Client khong khai thang orgScope/organizeId duoc (sanitize bo).
    expect(sanitizeBasePayload({ orgScope: '*', organizeId: '*', libraryScope: 'common' })).toEqual({
      libraryScope: 'common',
    });
  });

  it('backend: sfdl/sfxm da ScopeOrg; yzpc GetGridJson+GetForm/Submit ScopeOrg dot-1480, Delete giu Org', () => {
    const tree = settlement.slice(
      settlement.indexOf('ChargeCategory_GetTreeGridJson'),
      settlement.indexOf('ChargeCategory_GetFormJson'),
    );
    expect(tree).toContain('var org = ScopeOrg(r);');
    expect(tree).toContain('ISysChargeCategoryBaseRepo');
    const sfxm = settlement.slice(
      settlement.indexOf('SysChargeItem_GetGridJson'),
      settlement.indexOf('SysChargeItem_GetFormJson'),
    );
    expect(sfxm).toContain('var org = ScopeOrg(r);');
    const yzpcGrid = settlement.slice(
      settlement.indexOf('SysMedicalOrderFrequency_GetGridJson'),
      settlement.indexOf('SysMedicalOrderFrequency_GetFormJson'),
    );
    expect(yzpcGrid).toContain('.GetOrderFrequencyList(ScopeOrg(r), Keyword(r))');
    expect(yzpcGrid).not.toContain('GetOrderFrequencyList(Org(r)');
    const yzpcWrite = settlement.slice(
      settlement.indexOf('SysMedicalOrderFrequency_SubmitForm'),
      settlement.indexOf('SysAgriInsuranceChargeCategory'),
    );
    expect(yzpcWrite).toContain('var org = ScopeOrg(r);');
    expect(yzpcWrite).toContain('ForceIdentity(entity, r, org, yzpcId.HasValue)');
    expect(yzpcWrite).toContain('DeleteForm(Org(r), yzpcId.Value)');
  });
});
