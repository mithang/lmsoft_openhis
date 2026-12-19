import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1707 OR residual chắc chắn (stacked dot-1706 5703a68b3, base
 * V2.2 544f734ca; đã đọc dot-1706-report + dot-1698-report +
 * dot-1689-verify CHƯA PASS + dot-1706-verify PASS + dot-1698-verify
 * xuất hiện trong vòng):
 * - Fix-forward bắt buộc verify dot-1698: dot1689 literal đã sửa ở
 *   dot-1706; còn dot1674 assertion `from [dbo].[OR_OpStaffRecord]`
 *   lệch 1 dấu cách so với SQL thật `from[dbo]` nên đỏ exact từ
 *   dot-1674 (drift dot-1698 giữ nguyên). Sửa test-only bỏ dấu cách,
 *   không sửa SQL, không nới guard.
 * - Residual: read service fallback cơ sở/nhân viên "1" khi null —
 *   CommonDmnService GetBqlist/GetOperations(string)/GetAneslistlist
 *   orgId null đọc danh mục cơ sở 1; OPApplyDmnService.GetPatList
 *   OrgId/ysgh null đọc bệnh nhân cơ sở 1 theo khu của staffgh "1"
 *   (exists StaffWard, type=0 còn lọc a.ysgh="1"). Caller API/Web đều
 *   truyền OrganizeId/rygh session/identity thật (Web ClientsData tự
 *   truyền rõ ràng nếu muốn cơ sở 1, giữ nguyên); method kề bên
 *   (GetOplist/GetStafflist/GetRoomlist/GetNotchGradelist/
 *   GetPatInfobyzyh) truyền raw fail-closed, tiền lệ khóa/cơ sở rỗng
 *   dot-1698. Nay null -> rỗng, không khớp cơ sở/nhân viên nào.
 * Chỉ đọc backend OR, payload ghi/key/endpoint nguyên, không
 * or-api/Shell/HO71/allowlist, không quyết Lưu mẫu phí/BedCode,
 * không probe GetNewFieldUniqueValueDB. Backend cần rebuild OR.API.
 */
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const INFRA = 'Newtouch.HIS.OR/Newtouch.OR.Infrastructure';
const API = 'Newtouch.HIS.OR/Newtouch.OR.API/Controllers';
const count = (s: string, sub: string) => s.split(sub).length - 1;

describe('dot-1707 fix-forward verify dot-1698: dot1674 dấu cách from[dbo]', () => {
  it('assertion khớp SQL thật, dạng có dấu cách không còn trong test dot1674', () => {
    const sql = readRepo(`${INFRA}/OPRegisterDmnService.cs`);
    const needle =
      "mzysname = (select top 1 ryxm from[dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and ssxh = a.ssxh and rylb = '5'";
    expect(sql).toContain(needle);
    expect(sql).not.toContain(needle.replace('from[dbo]', 'from [dbo]'));
    const t1674 = read('tests/unit/dot1674-or-residual.test.ts');
    expect(t1674).toContain(needle);
    expect(t1674).not.toContain(needle.replace('from[dbo]', 'from [dbo]'));
  });
});

describe('dot-1707 bỏ fallback cơ sở/nhân viên "1" ở read service', () => {
  it('CommonDmnService: 3 chỗ orgId null -> rỗng, không còn fallback "1"', () => {
    const svc = readRepo(`${INFRA}/CommonDmnService.cs`);
    expect(count(svc, 'new SugarParameter("@orgId",orgId??"")')).toBe(3);
    expect(svc).not.toContain('orgId??"1"');
    // Provenance fail-closed kề bên: truyền raw orgId.
    expect(svc).toContain('new SugarParameter("@orgId",orgId),');
  });

  it('GetPatList: OrgId/ysgh null -> rỗng, type=0 chỉ lọc ysgh khi có mã thật', () => {
    const svc = readRepo(`${INFRA}/OPApplyDmnService.cs`);
    expect(svc).toContain('para.Add(new SugarParameter("@OrgId", OrgId??""));');
    expect(svc).toContain('para.Add(new SugarParameter("@ysgh", ysgh??""));');
    expect(svc).not.toContain('??"1"');
    expect(svc).toContain('if (!string.IsNullOrWhiteSpace(ysgh))');
    // Tiền lệ kề bên GetPatInfobyzyh truyền raw, fail-closed.
    expect(svc).toContain('para.Add(new SugarParameter("@OrgId", OrgId));');
    expect(svc).toContain('para.Add(new SugarParameter("@ysgh", ysgh));');
  });

  it('caller truyền session/identity thật; Web ClientsData explicit giữ nguyên', () => {
    const ctrl = readRepo(`${API}/OpApplyController.cs`);
    expect(count(ctrl, 'r.rygh, r.OrganizeId, 1)')).toBe(2);
    expect(ctrl).toContain('_commonDmnService.GetBqlist(r.code, r.OrganizeId, null)');
    expect(ctrl).toContain('_commonDmnService.GetAneslistlist(r.code, r.OrganizeId)');
    const clients = readRepo('Newtouch.HIS.OR/Newtouch.OR.Web/Controllers/ClientsDataController.cs');
    expect(clients).toContain('_commonDmnService.GetOperations("", OrganizeId ?? "1")');
  });

  it('logic: null/null cũ lấy bệnh nhân cơ sở 1, mới rỗng; mã thật nguyên', () => {
    const rows = [
      { org: '1', staff: '1', pat: 'P-org1' },
      { org: 'ORG-A', staff: 'NV01', pat: 'P-A' },
    ];
    const pick = (org: string, staff: string) =>
      rows.filter((r) => r.org === org && r.staff === staff).map((r) => r.pat);
    const oldFb = (v: string | null) => v ?? '1';
    const newFb = (v: string | null) => v ?? '';
    expect(pick(oldFb(null), oldFb(null))).toEqual(['P-org1']);
    expect(pick(newFb(null), newFb(null))).toEqual([]);
    expect(pick(newFb('ORG-A'), newFb('NV01'))).toEqual(['P-A']);
    expect(pick(newFb('1'), newFb('1'))).toEqual(['P-org1']);
  });
});
