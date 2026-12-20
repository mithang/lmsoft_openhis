import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1742 OR residual (stacked dot-1735 05802ea55, base V2.2
 * 544f734ca; verify dot-1735 PASS tĩnh, không fix-forward bắt buộc):
 * - Fix-forward caveat verify dot-1735: predicate bản thắng đăng ký
 *   so CreateTime trần không null-safe, bản CreateTime IS NULL sống
 *   sót cạnh bản thắng nhân đôi dòng -> coalesce
 *   isnull(...,'1900-01-01') cả 2 join; hủy-only vẫn djzt='3'.
 * - SysDiagnosisRepo.GetList: orgId rỗng bỏ lọc cơ sở đọc chẩn đoán
 *   mọi cơ sở (caller API r.OrganizeId, Web OrganizeId session) ->
 *   guard rỗng fail-closed như 5 catalog dot-1725.
 * - Expand px=1 trùng hiệu lực (writer luôn Insert không dup-check,
 *   xóa+chèn không khóa) nhân đôi 4 join (GetOpApplybyzyh,
 *   getRegistrationInfo, OPRegister GetPagintionList, GetArrangeList)
 *   -> bản thắng mới nhất, CreateTime nullable nên coalesce sẵn.
 * - Lịch hiệu lực trùng ApplyId (Any-check writer không khóa) nhân
 *   đôi GetArrangeList, Top 1/FirstOrDefault tùy ý ở
 *   GetArrangeObjByApplyId/getArrangeIdByApplyId, 4 scalar tên nhân
 *   viên top 1 không order lấy lịch khác dòng b -> bản thắng mới
 *   nhất + order scalar trong/ngoài.
 * - Join operation d theo ssmc trong getRegistrationInfo: dup-check
 *   writer chỉ ssdm nên trùng tên khác mã là thật, nhân đôi chi
 *   tiết -> 1 bản mới nhất.
 * Chỉ đọc backend OR Infrastructure, payload ghi/key/endpoint
 * nguyên, không or-api/Shell/HO71, không quyết Lưu mẫu phí/BedCode,
 * không probe GetNewFieldUniqueValueDB. Backend cần rebuild OR.API.
 */
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const INFRA = 'Newtouch.HIS.OR/Newtouch.OR.Infrastructure';
const segment = (s: string, from: string, to: string) => s.slice(s.indexOf(from), s.indexOf(to));

describe('dot-1742 fix-forward caveat verify dot-1735: coalesce CreateTime đăng ký', () => {
  const svc = readRepo(`${INFRA}/OPRegisterDmnService.cs`);

  it('cả 2 join isnull CreateTime, cấm so trần, bucket djzt nguyên', () => {
    expect(svc).toContain("isnull(a2.CreateTime,'1900-01-01')>isnull(a.CreateTime,'1900-01-01')");
    expect(svc).toContain("isnull(b2.CreateTime,'1900-01-01')>isnull(b.CreateTime,'1900-01-01')");
    expect(svc).not.toContain('a2.CreateTime>a.CreateTime');
    expect(svc).not.toContain('b2.CreateTime>b.CreateTime');
    expect(svc).toContain('b.sqzt as djzt');
    expect(svc).toContain('and b.sqzt=@djzt');
  });

  it('logic null-safe: null+mới 1 dòng djzt=3, cả hai null tie Id, hủy-only nguyên', () => {
    type Reg = { id: string; rank: number; ct: number | null; sqzt: string };
    const ct = (r: Reg) => r.ct ?? 0;
    const winner = (rows: Reg[]) =>
      rows.filter(
        (r) =>
          !rows.some(
            (x) => x.rank > r.rank || (x.rank === r.rank && (ct(x) > ct(r) || (ct(x) === ct(r) && x.id > r.id))),
          ),
      );
    const R = (id: string, rank: number, c: number | null, sqzt: string): Reg => ({ id, rank, ct: c, sqzt });
    expect(winner([R('r1', 0, null, '3'), R('r2', 0, 2, '3')])).toHaveLength(1);
    expect(winner([R('r1', 0, null, '3'), R('r2', 0, 2, '3')])[0].sqzt).toBe('3');
    expect(winner([R('r1', 0, null, '3'), R('r2', 0, null, '3')])[0].id).toBe('r2');
    expect(winner([R('r1', 0, 1, '3')])[0].sqzt).toBe('3'); // hủy-only không vỡ
    expect(winner([R('r1', 0, 9, '3'), R('r2', 1, 1, '2')])[0].sqzt).toBe('2'); // hạng thắng recency
  });
});

describe('dot-1742 SysDiagnosisRepo cơ sở rỗng fail-closed', () => {
  it('guard trước SQL, caller API/Web provenance, lọc cơ sở thật nguyên', () => {
    const repo = readRepo(`${INFRA}/SysDiagnosisRepo.cs`);
    const guard = repo.indexOf('if (string.IsNullOrWhiteSpace(orgId)) return new List<SysDiagnosisVO>();');
    expect(guard).toBeGreaterThan(-1);
    expect(guard).toBeLessThan(repo.indexOf('V_S_xt_zd'));
    expect(repo).toContain('sql += " and OrganizeId=@orgId"');
    const api = readRepo('Newtouch.HIS.OR/Newtouch.OR.API/Controllers/ChargeAndCommonControllers.cs');
    expect(api).toContain('_sysDiagnosisRepo.GetList(r.OrganizeId, r.keyword, r.zdlx, ybnhlx)');
    const rows = [{ org: 'A' }, { org: 'B' }];
    const oldList = (org: string) => (org ? rows.filter((r) => r.org === org) : rows);
    const newList = (org: string) => (!org.trim() ? [] : rows.filter((r) => r.org === org));
    expect(oldList('')).toHaveLength(2);
    expect(newList('')).toHaveLength(0);
    expect(newList('A')).toHaveLength(1);
  });
});

describe('dot-1742 expand px=1 / lịch / operation trùng giữ 1 bản thắng', () => {
  it('4 join expand đều not-exists bản thắng coalesce, entity CreateTime nullable', () => {
    const app = readRepo(`${INFRA}/OPApplyDmnService.cs`);
    const reg = readRepo(`${INFRA}/OPRegisterDmnService.cs`);
    const arr = readRepo(`${INFRA}/OpArrangementDmnService.cs`);
    expect(app).toContain('from [dbo].[OR_ApplyInfo_Expand] b2 where b2.Applyno=b.applyno');
    expect(reg).toContain('from [dbo].[OR_ApplyInfo_Expand] e2 where e2.Applyno=e.Applyno');
    expect(reg).toContain('from [OR_ApplyInfo_Expand] c2 where c2.Applyno=c.applyno');
    expect(arr).toContain('from [OR_ApplyInfo_Expand] c2 where c2.Applyno=c.applyno');
    expect(app).toContain("isnull(b2.CreateTime,'1900-01-01')");
    expect(reg).toContain("isnull(e2.CreateTime,'1900-01-01')");
    expect(reg).toContain("isnull(c2.CreateTime,'1900-01-01')");
    expect(arr).toContain("isnull(c2.CreateTime,'1900-01-01')");
    const entity = readRepo(`${INFRA}/Entity/ORApplyInfoExpandEntity.cs`);
    expect(entity).toContain('public DateTime? CreateTime { get; set; }');
    // Writer expand luôn Insert, không dup-check — provenance trùng.
    const repo = readRepo(`${INFRA}/ORApplyInfoExpandRepo.cs`);
    expect(repo).toContain('EntityHelper.Create(entity, true);');
    expect(repo).toContain('return Insert(entity);');
  });

  it('lịch trùng: GetArrangeList/GetArrangeObj bản thắng, getArrangeId + scalar order', () => {
    const arr = readRepo(`${INFRA}/OpArrangementDmnService.cs`);
    expect(arr.match(/OR_Arrangement b2 where b2\.ApplyId=a\.Id/g)).toHaveLength(2);
    expect(arr).toContain('sql += " order by b.CreateTime desc, b.Id desc";');
    // 4 scalar: order trong (lịch) + order ngoài (staff) = 8.
    const obj = segment(arr, 'public ArrangeListVO GetArrangeObjByApplyId', 'public ORApplyInfoEntity GetApplyInfoByKey');
    expect(obj.match(/order by CreateTime desc, Id desc/g)).toHaveLength(8);
    // Needle cũ dot1330/dot1718 vẫn là substring của join mới.
    expect(arr).toContain('from [dbo].OR_ApplyInfo a left join [dbo].OR_Arrangement b on a.Id=b.ApplyId');
    expect(arr).toContain("left join [dbo].OR_Arrangement b on a.Id=b.ApplyId and a.OrganizeId=b.OrganizeId and b.zt='1'");
  });

  it('operation trùng tên: bản thắng d2, dup-check writer chỉ ssdm', () => {
    const reg = readRepo(`${INFRA}/OPRegisterDmnService.cs`);
    expect(reg).toContain('from [OR_Operation] d2 where d2.ssmc=d.ssmc');
    const opRepo = readRepo(`${INFRA}/OROperationRepo.cs`);
    expect(opRepo).toContain('p.ssdm == entity.ssdm');
    expect(opRepo).not.toContain('p.ssmc == entity.ssmc');
  });

  it('logic: trùng expand/lịch/operation cũ nhân đôi, mới 1 bản mới nhất', () => {
    type Row = { id: string; ct: number | null };
    const ct = (r: Row) => r.ct ?? 0;
    const winner = (rows: Row[]) =>
      rows.filter((r) => !rows.some((x) => ct(x) > ct(r) || (ct(x) === ct(r) && x.id > r.id)));
    const dup = [
      { id: 'x1', ct: 1 },
      { id: 'x2', ct: 2 },
    ];
    expect(dup).toHaveLength(2);
    expect(winner(dup)).toHaveLength(1);
    expect(winner(dup)[0].id).toBe('x2');
    expect(winner([{ id: 'x1', ct: null }])[0].id).toBe('x1');
  });
});
