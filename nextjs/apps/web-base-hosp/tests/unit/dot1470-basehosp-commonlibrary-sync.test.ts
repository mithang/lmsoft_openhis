// dot-1470: CommonLibrary_Sync phai gui Type+idList multi-select dung
// goc/backend, khong nut chet (truoc day toolbar gui payload rong ->
// backend luon Fail "Vui long chon muc can dong bo").
// Bang chung goc HOSP.Web CommonLibrary/Index.cshtml: tab Thuoc co ban
// gridList1 multiselect:true, key ypId, postData organizeId="*";
// btn_Sync1 lay selarrrow, chua chon -> alert "Vui long chon it nhat mot
// ban ghi", POST /CommonLibrary/Sync {Type:"yp", idList:selectedIdList,
// organizeId:<org dich>}. 4 tab con lai cung mau: sfdl/dlId, hc/ypId,
// sfxm/sfxmId, yzpc/yzpcId — trang Next hien chi co luoi thuoc (yp) nen
// dot nay chi wiring yp, khong bia Type cho luoi chua ton tai.
// Backend HOSP.API BaseController.Sys2 CommonLibrary_Sync: P(r,"Type"),
// PIntList(r,"idList"), rong -> Fail, >500 -> Fail, Type ngoai
// yp/sfdl/hc/sfxm/yzpc -> Fail "Loai dong bo khong hop le", dich Org(r)
// session. CommonLibrary_SyncYbyp backend Blocked (dong bo toan bo BHYT
// can quyet dinh rieng) — trang ghi ro, khong mo nut.
// Luoi doc: service GetPaginationList loc OrganizeId=@organizeId, goc
// gui "*", BFF strip organizeId/orgScope cua client -> backend doc
// ScopeOrg(r) + BFF tu truyen orgScope="*" rieng GetGridJson.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  multiSelectPayload,
  selectedIdList,
  type BaseRowAction,
} from '../../src/components/BaseCrudClient';
import { withBaseOrgScope } from '../../src/lib/base-bff';
import { sanitizeBasePayload } from '../../src/lib/base-actions';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const repoRoot = join(appRoot, '../../..');
const read = (p: string) => readFileSync(p, 'utf8');
const page = read(join(appRoot, 'src/app/he-thong/thu-vien-chung/page.tsx'));
const client = read(join(appRoot, 'src/components/BaseCrudClient.tsx'));
const backend = read(
  join(
    repoRoot,
    'Newtouch.HIS.Base/Newtouch.HIS.Base.HOSP.API/Controllers/BaseController.Sys2.cs',
  ),
);

const syncAction: BaseRowAction = {
  label: 'Đồng bộ thuốc đã chọn',
  action: 'CommonLibrary_Sync',
  params: { Type: '=yp' },
  selectedIdsParam: 'idList',
};

describe('dot-1470 CommonLibrary_Sync Type+idList multi-select', () => {
  it('helper: idList so nguyen duong duy nhat, loc id gia', () => {
    expect(selectedIdList(['12', '7', '12'])).toEqual([12, 7]);
    expect(selectedIdList(['', 'abc', '0', '-3', '1.5'])).toEqual([]);
    expect(multiSelectPayload(syncAction, ['12', '7'])).toEqual({ idList: [12, 7] });
  });

  it('helper: chua chon / vuot 500 -> null chan gui; action thuong -> {}', () => {
    expect(multiSelectPayload(syncAction, [])).toBeNull();
    expect(multiSelectPayload(syncAction, ['abc'])).toBeNull();
    const many = Array.from({ length: 501 }, (_, i) => String(i + 1));
    expect(multiSelectPayload(syncAction, many)).toBeNull();
    expect(multiSelectPayload({ label: 'x', action: 'Y' }, [])).toEqual({});
  });

  it('trang: toolbar gui Type=yp literal + selectedIdsParam idList, khong field gia', () => {
    expect(page).toContain(
      "action: 'CommonLibrary_Sync', params: { Type: '=yp' }, selectedIdsParam: 'idList'",
    );
    expect(page).toContain("idField: 'ypId'");
    expect(page).toContain("listAction: 'CommonLibrary_GetGridJson'");
    // Khong mo SyncYbyp (backend Blocked) va ghi ro tren trang.
    expect(page).not.toContain("action: 'CommonLibrary_SyncYbyp'");
    expect(page).toContain('SyncYbyp) không mở — máy chủ chặn');
    // dot-1477: 4 tab con lai da co luoi that trong CommonLibraryTabs
    // (khoa chi tiet o dot1477 test); trang nay giu config yp inline.
    const tabs = read(join(appRoot, 'src/components/CommonLibraryTabs.tsx'));
    for (const t of ["'=sfdl'", "'=hc'", "'=sfxm'", "'=yzpc'"]) {
      expect(tabs).toContain(t);
    }
    expect(page).toContain('<CommonLibraryTabs medicineConfig={');
  });

  it('client: checkbox dong + chon ca trang, kiem chon truoc confirm, xoa chon khi tai lai', () => {
    expect(client).toContain('selectedIdsParam?: string');
    expect(client).toContain('aria-label="Chọn tất cả bản ghi trên trang"');
    expect(client).toContain('Vui lòng chọn ít nhất một bản ghi');
    const run = client.slice(client.indexOf('async function runAction'));
    expect(run.indexOf('multiSelectPayload')).toBeLessThan(run.indexOf('window.confirm'));
    expect(client).toContain('setSelectedIds([]);');
    expect(client).toContain('`${a.label} (${selectedIds.length})`');
  });

  it('BFF: orgScope="*" chi cho GetGridJson, Sync giu org session; client khong khai duoc', () => {
    expect(withBaseOrgScope('CommonLibrary_GetGridJson', { keyword: 'a' })).toEqual({
      keyword: 'a',
      orgScope: '*',
    });
    expect(withBaseOrgScope('CommonLibrary_Sync', { Type: 'yp', idList: [1] })).toEqual({
      Type: 'yp',
      idList: [1],
    });
    // sanitize bo orgscope/organizeId client khai truoc khi BFF gan.
    expect(sanitizeBasePayload({ orgScope: '*', organizeId: '*', Type: 'yp' })).toEqual({
      Type: 'yp',
    });
    // idList mang so qua sanitize nguyen ven toi backend PIntList.
    expect(sanitizeBasePayload({ Type: 'yp', idList: [12, 7] })).toEqual({
      Type: 'yp',
      idList: [12, 7],
    });
  });

  it('backend: GetGridJson ScopeOrg, Sync Org session + Type/idList + tran 500 + SyncYbyp Blocked', () => {
    expect(backend).toContain('GetPaginationList(ScopeOrg(r), pagination,');
    const sync = backend.slice(
      backend.indexOf('CommonLibrary_Sync([FromBody]'),
      backend.indexOf('CommonLibrary_SyncYbyp'),
    );
    expect(sync).toContain('var organizeId = Org(r);');
    expect(sync).toContain('var type = P(r, "Type", "type");');
    expect(sync).toContain('var idList = PIntList(r, "idList");');
    expect(sync).toContain('idList.Count > 500');
    for (const t of ['"yp"', '"sfdl"', '"hc"', '"sfxm"', '"yzpc"']) {
      expect(sync).toContain(`${t}.Equals(type)`);
    }
    expect(backend).toContain('Không mở SyncYbyp qua API');
  });
});
