import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1735 OR residual (stacked dot-1725 9f8b1dadd, base V2.2
 * 544f734ca; chưa có dot-1725-verify-report đầu vòng):
 * - Residual dot-1725 ghi nhận: nhiều bản hủy đăng ký liên tiếp vẫn
 *   nhân đôi dòng grid GetPagintionList / FirstOrDefault tùy ý ở
 *   getRegistrationInfo (join dot-1725 lộ mọi bản hủy khi không có
 *   bản hiệu lực, và mọi bản hiệu lực nếu trùng). Siết: chỉ giữ 1
 *   bản — ưu tiên hiệu lực zt='1', trong cùng hạng lấy
 *   CreateTime/Id mới nhất. Hủy-only vẫn djzt='3' (bản hủy mới
 *   nhất), hủy+active vẫn 1 dòng hiệu lực — không vỡ fix-forward
 *   verify dot-1718.
 * - getRegistrationInfo nhánh đã đăng ký: 12 scalar subquery nhân
 *   viên mổ OR_OpStaffRecord (rylb/px, zt='1') không top 1 nên
 *   trùng dòng hiệu lực (race writer Any-check không khóa, dữ liệu
 *   cũ) làm SQL lỗi "subquery returned more than 1 value", mất cả
 *   chi tiết. Thêm top 1 ... order by CreateTime desc, Id desc như
 *   nhánh else đã top 1. Entity có CreateTime/Id.
 * Chỉ đọc backend OR Infrastructure, payload ghi/key/endpoint
 * nguyên, không or-api/Shell/HO71, không quyết Lưu mẫu phí/BedCode,
 * không probe GetNewFieldUniqueValueDB. Backend cần rebuild OR.API.
 */
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const INFRA = 'Newtouch.HIS.OR/Newtouch.OR.Infrastructure';
const segment = (s: string, from: string, to: string) => s.slice(s.indexOf(from), s.indexOf(to));

describe('dot-1735 join đăng ký giữ đúng 1 bản (hiệu lực > hủy, mới nhất trong hạng)', () => {
  const svc = readRepo(`${INFRA}/OPRegisterDmnService.cs`);

  it('GetPagintionList: not-exists bản thắng hạng/mới hơn, cấm join dot-1725 lộ mọi bản hủy', () => {
    const list = segment(svc, 'public IList<ArrangeRegVO> GetPagintionList', 'public IList<RegistrationListVO> GetPatOpRegistList');
    expect(list).toContain(
      "left join [OR_Registration] b on a.id = b.ArrangeId and a.OrganizeId=b.OrganizeId and not exists (select 1 from [OR_Registration] b2 where b2.ArrangeId=a.Id and b2.OrganizeId=a.OrganizeId and ((case when b2.zt='1' then 1 else 0 end)>(case when b.zt='1' then 1 else 0 end) or ((case when b2.zt='1' then 1 else 0 end)=(case when b.zt='1' then 1 else 0 end) and (isnull(b2.CreateTime,'1900-01-01')>isnull(b.CreateTime,'1900-01-01') or (isnull(b2.CreateTime,'1900-01-01')=isnull(b.CreateTime,'1900-01-01') and b2.Id>b.Id)))))",
    );
    expect(list).not.toContain("(b.zt='1' or not exists");
    // Bucket hủy + filter djzt giữ nguyên (fix-forward dot-1725).
    expect(list).toContain('b.sqzt as djzt');
    expect(list).toContain('and b.sqzt=@djzt');
  });

  it('getRegistrationInfo: cùng điều kiện alias a/a2, cấm join cũ', () => {
    const info = segment(svc, 'public RegistrationListVO getRegistrationInfo', 'public IList<ArrangeRegVO> GetPagintionList');
    expect(info).toContain(
      "left join [OR_Registration] a on a.ArrangeId = b.Id and a.OrganizeId=b.OrganizeId and not exists (select 1 from [OR_Registration] a2 where a2.ArrangeId=b.Id and a2.OrganizeId=b.OrganizeId and ((case when a2.zt='1' then 1 else 0 end)>(case when a.zt='1' then 1 else 0 end) or ((case when a2.zt='1' then 1 else 0 end)=(case when a.zt='1' then 1 else 0 end) and (isnull(a2.CreateTime,'1900-01-01')>isnull(a.CreateTime,'1900-01-01') or (isnull(a2.CreateTime,'1900-01-01')=isnull(a.CreateTime,'1900-01-01') and a2.Id>a.Id)))))",
    );
    expect(info).not.toContain("(a.zt='1' or not exists");
    // Entity đăng ký có CreateTime/Id làm khóa newest/tie-break.
    const entity = readRepo(`${INFRA}/Entity/ORRegistrationEntity.cs`);
    expect(entity).toContain('public DateTime CreateTime { get; set; }');
    expect(entity).toContain('public string Id { get; set; }');
  });

  it('logic: nhiều hủy 1 dòng djzt=3 mới nhất; hủy+active/multi-active 1 dòng; cơ sở khác loại', () => {
    type Reg = { id: string; org: string; zt: string; sqzt: string; ct: number };
    const rank = (r: Reg) => (r.zt === '1' ? 1 : 0);
    const joinOld = (regs: Reg[], org: string) =>
      regs.filter((r) => r.org === org && (r.zt === '1' || !regs.some((x) => x.org === org && x.zt === '1')));
    const joinNew = (regs: Reg[], org: string) =>
      regs.filter(
        (r) =>
          r.org === org &&
          !regs.some(
            (x) =>
              x.org === org &&
              (rank(x) > rank(r) || (rank(x) === rank(r) && (x.ct > r.ct || (x.ct === r.ct && x.id > r.id)))),
          ),
      );
    const R = (id: string, zt: string, sqzt: string, ct: number, org = 'A'): Reg => ({ id, org, zt, sqzt, ct });
    const multiCancel = [R('r1', '0', '3', 1), R('r2', '0', '3', 2)];
    expect(joinOld(multiCancel, 'A')).toHaveLength(2); // residual dot-1725
    expect(joinNew(multiCancel, 'A')).toHaveLength(1);
    expect(joinNew(multiCancel, 'A')[0]).toMatchObject({ id: 'r2', sqzt: '3' }); // hủy-only djzt=3 không vỡ
    expect(joinNew([R('r1', '0', '3', 1)], 'A')[0].sqzt).toBe('3');
    const cancelActive = [R('r1', '0', '3', 1), R('r2', '1', '2', 2)];
    expect(joinNew(cancelActive, 'A')).toHaveLength(1);
    expect(joinNew(cancelActive, 'A')[0].sqzt).toBe('2');
    const multiActive = [R('r1', '1', '2', 1), R('r2', '1', '2', 2)];
    expect(joinOld(multiActive, 'A')).toHaveLength(2);
    expect(joinNew(multiActive, 'A')[0].id).toBe('r2');
    expect(joinNew([R('r1', '0', '3', 1), R('r2', '0', '3', 1)], 'A')[0].id).toBe('r2'); // tie Id
    expect(joinNew([R('r1', '1', '2', 1, 'B')], 'A')).toHaveLength(0);
  });
});

describe('dot-1735 scalar subquery nhân viên mổ top 1', () => {
  const svc = readRepo(`${INFRA}/OPRegisterDmnService.cs`);
  const info = segment(svc, 'public RegistrationListVO getRegistrationInfo', 'public IList<ArrangeRegVO> GetPagintionList');

  it('12 subquery rygh/ryxm đều top 1 + order newest, không còn scalar trần', () => {
    expect(info.match(/\(select top 1 rygh from/g)).toHaveLength(6);
    expect(info.match(/\(select top 1 ryxm from/g)).toHaveLength(6);
    expect(info).not.toContain('(select rygh from');
    expect(info).not.toContain('(select ryxm from');
    expect(info.match(/order by CreateTime desc, Id desc\)/g)).toHaveLength(12);
    // Vẫn lọc cơ sở + hiệu lực như dot-1698, đủ 6 vai rylb 1..5 (+px2).
    expect(info).toContain("where OrganizeId=@OrganizeId and ssxh=a.ssxh and rylb='1' and px='1' and zt='1' order by CreateTime desc, Id desc");
    const entity = readRepo(`${INFRA}/Entity/OROpStaffRecordEntity.cs`);
    expect(entity).toContain('public DateTime CreateTime { get; set; }');
  });

  it('logic: trùng dòng hiệu lực cũ scalar lỗi, mới lấy bản mới nhất', () => {
    const scalarOld = (rows: { id: string; ct: number }[]) => {
      if (rows.length > 1) throw new Error('subquery returned more than 1 value');
      return rows[0];
    };
    const scalarNew = (rows: { id: string; ct: number }[]) =>
      [...rows].sort((x, y) => y.ct - x.ct || y.id.localeCompare(x.id))[0];
    const dup = [
      { id: 's1', ct: 1 },
      { id: 's2', ct: 2 },
    ];
    expect(() => scalarOld(dup)).toThrow();
    expect(scalarNew(dup).id).toBe('s2');
    expect(scalarNew([{ id: 's1', ct: 1 }]).id).toBe('s1');
  });
});
