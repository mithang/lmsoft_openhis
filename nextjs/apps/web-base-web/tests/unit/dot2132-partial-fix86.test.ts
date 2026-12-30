import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { orgRowsState } from '@/lib/orgs';
import { regAppRowsState } from '@/lib/reg-apps';

// dot-2132 (partial-fix86) web-base-web: OrgsClient/SystemAppsClient dong
// rac/envelope chua guard — spec BFF GET /api/co-so +
// /api/applications catalogOk {ok:true,data:normalizeOrg/
// normalizeRegApp[]} (chuoi trim, authType int|null). Dong null
// vo filter, field object vo render, ok truthy 'false' qua
// envelope (mau drugDictPageState dot-2129).
describe('dot-2132 web-base-web orgRowsState/regAppRowsState (partial-fix86)', () => {
  it('sai shape -> null (hien loi, khong rong gia); mang rong that giu []', () => {
    for (const bad of [null, undefined, 5, 'x', {}, { data: [] }]) {
      expect(orgRowsState(bad)).toBeNull();
      expect(regAppRowsState(bad)).toBeNull();
    }
    expect(orgRowsState([])).toEqual([]);
    expect(regAppRowsState([])).toEqual([]);
  });
  it('org: dong rac -> null (vong 19 S1, khong loc lang), field rac -> chuoi rong, dong that giu (ke ca ten rong/null ma)', () => {
    // Vòng 19 S1 đảo hợp đồng lọc lặng dot-2132: BFF đã typed
    // fail-closed phía máy chủ nên dòng không phải đối tượng là
    // lệch hợp đồng -> null, không thành danh sách thiếu giả.
    for (const junk of [null, 'x', 5, [1]]) {
      expect(orgRowsState([junk, { organizeId: 'org-1', name: 'Benh vien' }])).toBeNull();
      expect(regAppRowsState([junk])).toBeNull();
    }
    expect(orgRowsState([
      { organizeId: null, name: ' Benh vien demo ' },
      { organizeId: {}, name: ['x'] },
      { organizeId: ' org-1 ', name: '' },
    ])).toEqual([
      { organizeId: '', name: 'Benh vien demo' },
      { organizeId: '', name: '' },
      { organizeId: 'org-1', name: '' },
    ]);
  });
  it('regApp: authType nguyen/am/0 giu, le/chuoi/1e21 -> null', () => {
    const rows = regAppRowsState([
      { authId: 'a1', appId: 'His.NextJS', appName: ' Cong moi ', domain: 'd', host: 'h', authType: 1 },
      { appId: {}, appName: 5, authType: -3 },
      { appId: 'x', authType: 0 },
      { appId: 'y', authType: 1.5 },
      { appId: 'z', authType: '2' },
      { appId: 'w', authType: 1e21 },
    ]);
    expect(rows?.map((r) => [r.appId, r.authType])).toEqual([
      ['His.NextJS', 1], ['', -3], ['x', 0], ['y', null], ['z', null], ['w', null],
    ]);
    expect(rows?.[0]).toMatchObject({ authId: 'a1', appName: 'Cong moi', domain: 'd', host: 'h' });
  });
  it('component guard ok===true/rowsState, khong set tran', () => {
    const orgs = readFileSync(join(process.cwd(), 'src/components/OrgsClient.tsx'), 'utf8');
    expect(orgs).toContain('res.ok && json?.ok === true ? orgRowsState(json.data) : null');
    expect(orgs).toContain('.json().catch(() => null)');
    expect(orgs).not.toContain('setOrgs(json.data');
    const apps = readFileSync(join(process.cwd(), 'src/components/SystemAppsClient.tsx'), 'utf8');
    expect(apps).toContain('res.ok && json?.ok === true ? regAppRowsState(json.data) : null');
    expect(apps).toContain('.json().catch(() => null)');
    expect(apps).not.toContain('setApps(json.data');
  });
});
