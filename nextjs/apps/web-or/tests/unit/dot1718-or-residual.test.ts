import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1718 OR residual chắc chắn (stacked dot-1707 eebcb09b0, base
 * V2.2 544f734ca; dot-1707-verify-report xuất hiện trong vòng:
 * PASS, không còn fix-forward bắt buộc):
 * - GetArrangeList: dto/orgId null bỏ lọc cơ sở (chỉ loc khi
 *   dto.orgId != null) nên thiếu cơ sở đọc đơn bệnh nhân mọi cơ sở;
 *   caller API/Web điền orgId từ session có thể null. Join lịch b
 *   chỉ theo ApplyId (không cơ sở/hiệu lực như getArrangeIdByApplyId
 *   /GetArrangeObjByApplyId), join expand c chỉ px=1 không zt như
 *   getApplyExtendByApplyno/dot-1698.
 * - OPRegister GetPagintionList: OrganizeId rỗng bỏ lọc cơ sở, đọc
 *   lịch/đăng ký mọi cơ sở; join đăng ký b chỉ theo ArrangeId nên
 *   nhân đôi dòng khi đăng ký lại; join expand c thiếu zt.
 *   Fix-forward dot-1725 (verify dot-1718 CHƯA PASS): lọc thẳng
 *   zt='1' làm mất đăng ký đã hủy zt='0'/sqzt='3' (bucket djzt='3'
 *   Hủy đăng ký có chủ đích, filter 3 chết) nên join giữ cơ sở +
 *   ưu tiên bản hiệu lực, chỉ lộ bản hủy khi không có bản hiệu lực.
 * - getRegistrationInfo: join đăng ký a chỉ theo ArrangeId (nhân
 *   đôi FirstOrDefault; cùng fix-forward ưu tiên hiệu lực), join đơn c
 *   không cơ sở, join danh mục phẫu thuật d không zt (DeleteForm
 *   zt='0', GetOperations lọc zt='1').
 * Chỉ đọc backend OR, payload ghi/key/endpoint nguyên, không
 * or-api/Shell/HO71/allowlist, không quyết Lưu mẫu phí/BedCode,
 * không probe GetNewFieldUniqueValueDB. Backend cần rebuild OR.API.
 */
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const INFRA = 'Newtouch.HIS.OR/Newtouch.OR.Infrastructure';
const API = 'Newtouch.HIS.OR/Newtouch.OR.API/Controllers';
const segment = (s: string, from: string, to: string) => s.slice(s.indexOf(from), s.indexOf(to));

describe('dot-1718 GetArrangeList thiếu cơ sở fail-closed + join cơ sở/hiệu lực', () => {
  const svc = readRepo(`${INFRA}/OpArrangementDmnService.cs`);
  const list = segment(svc, 'public IList<ArrangeListVO> GetArrangeList', 'public string getArrangeIdByApplyId');

  it('dto/orgId rỗng trả danh sách rỗng, không bỏ lọc cơ sở', () => {
    expect(list).toContain('if (dto == null || string.IsNullOrWhiteSpace(dto.orgId))');
    expect(list).toContain('return new List<ArrangeListVO>();');
    // Caller điền orgId từ session (có thể null) — provenance guard.
    const api = readRepo(`${API}/OpArrangementController.cs`);
    expect(api).toContain('if (string.IsNullOrWhiteSpace(dto.orgId)) dto.orgId = r.OrganizeId;');
  });

  it('join lịch b thêm cơ sở + zt, join expand c thêm zt', () => {
    expect(list).toContain(
      "left join [dbo].OR_Arrangement b on a.Id=b.ApplyId and a.OrganizeId=b.OrganizeId and b.zt='1'",
    );
    expect(list).toContain('a.applyno=c.applyno and c.px=1 and c.zt=1');
    expect(list).not.toContain('a.applyno=c.applyno and px=1');
    // Tiền lệ kề bên: getArrangeIdByApplyId lọc b.zt + OrganizeId.
    expect(svc).toContain("a.zt='1' and b.zt='1'");
    const expand = readRepo(`${INFRA}/ORApplyInfoExpandRepo.cs`);
    expect(expand).toContain('WHERE zt=1 and [OrganizeId]=@orgId');
  });
});

describe('dot-1718 OPRegister list/detail join đăng ký đã xóa + thiếu cơ sở', () => {
  const svc = readRepo(`${INFRA}/OPRegisterDmnService.cs`);

  it('GetPagintionList: OrganizeId rỗng trả rỗng + records 0', () => {
    const list = segment(svc, 'public IList<ArrangeRegVO> GetPagintionList', 'public IList<RegistrationListVO> GetPatOpRegistList');
    expect(list).toContain('if (string.IsNullOrWhiteSpace(OrganizeId))');
    expect(list).toContain('pagination.records = 0;');
    expect(list).toContain('return new List<ArrangeRegVO>();');
    const api = readRepo(`${API}/OpRegisterController.cs`);
    expect(api).toContain('_registerDmnService.GetPagintionList(pagination, r.OrganizeId, r.keyword, r.bq, r.djzt)');
  });

  it('GetPagintionList: join đăng ký b cơ sở + ưu tiên hiệu lực, expand c zt', () => {
    const list = segment(svc, 'public IList<ArrangeRegVO> GetPagintionList', 'public IList<RegistrationListVO> GetPatOpRegistList');
    // dot-1725 fix-forward verify dot-1718: hủy-only còn djzt='3',
    // hủy+active đúng 1 dòng hiệu lực; cấm zt='1' trần giết bucket hủy.
    expect(list).toContain(
      "left join [OR_Registration] b on a.id = b.ArrangeId and a.OrganizeId=b.OrganizeId and not exists (select 1 from [OR_Registration] b2 where b2.ArrangeId=a.Id and b2.OrganizeId=a.OrganizeId and ((case when b2.zt='1' then 1 else 0 end)>(case when b.zt='1' then 1 else 0 end) or ((case when b2.zt='1' then 1 else 0 end)=(case when b.zt='1' then 1 else 0 end) and (isnull(b2.CreateTime,'1900-01-01')>isnull(b.CreateTime,'1900-01-01') or (isnull(b2.CreateTime,'1900-01-01')=isnull(b.CreateTime,'1900-01-01') and b2.Id>b.Id)))))",
    );
    expect(list).not.toContain("a.OrganizeId=b.OrganizeId and b.zt='1' left join");
    expect(list).toContain('a.applyno=c.applyno and c.px=1 and c.zt=1');
    // Writer xóa đăng ký đặt zt='0' — provenance lọc zt.
    const repo = readRepo(`${INFRA}/ORRegistrationRepo.cs`);
    expect(repo).toContain('dbEntity.zt = "0";');
  });

  it('getRegistrationInfo: join đăng ký a/đơn c/danh mục d thêm cơ sở/hiệu lực', () => {
    const info = segment(svc, 'public RegistrationListVO getRegistrationInfo', 'public IList<ArrangeRegVO> GetPagintionList');
    expect(info).toContain(
      "left join [OR_Registration] a on a.ArrangeId = b.Id and a.OrganizeId=b.OrganizeId and not exists (select 1 from [OR_Registration] a2 where a2.ArrangeId=b.Id and a2.OrganizeId=b.OrganizeId and ((case when a2.zt='1' then 1 else 0 end)>(case when a.zt='1' then 1 else 0 end) or ((case when a2.zt='1' then 1 else 0 end)=(case when a.zt='1' then 1 else 0 end) and (isnull(a2.CreateTime,'1900-01-01')>isnull(a.CreateTime,'1900-01-01') or (isnull(a2.CreateTime,'1900-01-01')=isnull(a.CreateTime,'1900-01-01') and a2.Id>a.Id)))))",
    );
    expect(info).not.toContain("a.OrganizeId=b.OrganizeId and a.zt='1' left join");
    expect(info).toContain('left join[OR_ApplyInfo] c on b.ApplyId = c.Id and c.OrganizeId=b.OrganizeId');
    expect(info).toContain("d.organizeId=@OrganizeId and d.zt='1'");
    // Writer xóa danh mục phẫu thuật đặt zt='0', GetOperations lọc zt='1'.
    const opRepo = readRepo(`${INFRA}/OROperationRepo.cs`);
    expect(opRepo).toContain('dbEntity.zt = "0";');
    const common = readRepo(`${INFRA}/CommonDmnService.cs`);
    expect(common).toContain("where zt='1' and organizeid=@orgId");
  });

  it('logic: cơ sở rỗng xuyên cơ sở; hủy-only djzt=3, hủy+active 1 dòng', () => {
    const applies = [
      { org: 'A', xm: 'P-A' },
      { org: 'B', xm: 'P-B' },
    ];
    const oldList = (org: string | null) => applies.filter((r) => org == null || r.org === org);
    const newList = (org: string | null) =>
      !org || !org.trim() ? [] : applies.filter((r) => r.org === org);
    expect(oldList(null)).toHaveLength(2);
    expect(newList(null)).toHaveLength(0);
    expect(newList(' ')).toHaveLength(0);
    expect(newList('A')).toHaveLength(1);

    type Reg = { arr: string; org: string; zt: string; sqzt: string; ssxh: string };
    // Mô hình join dot-1725 (dot-1735 siết thêm newest-trong-hạng, test dot1735 khóa): cơ sở + ưu tiên hiệu lực.
    const joinNew = (regs: Reg[], org: string) =>
      regs.filter(
        (r) =>
          r.org === org &&
          (r.zt === '1' || !regs.some((x) => x.arr === r.arr && x.org === org && x.zt === '1')),
      );
    const join1718 = (regs: Reg[], org: string) =>
      regs.filter((r) => r.org === org && r.zt === '1');
    // Hủy-only: dot-1718 mất dòng (djzt null, filter 3 chết), mới còn djzt='3'.
    const cancelledOnly: Reg[] = [{ arr: 'X', org: 'A', zt: '0', sqzt: '3', ssxh: 'S-cancelled' }];
    expect(join1718(cancelledOnly, 'A')).toHaveLength(0);
    expect(joinNew(cancelledOnly, 'A')).toHaveLength(1);
    expect(joinNew(cancelledOnly, 'A')[0].sqzt).toBe('3');
    // Hủy + đăng ký lại: đúng 1 dòng bản hiệu lực, cơ sở khác bị loại.
    const regs: Reg[] = [
      { arr: 'X', org: 'A', zt: '1', sqzt: '2', ssxh: 'S-new' },
      { arr: 'X', org: 'A', zt: '0', sqzt: '3', ssxh: 'S-cancelled' },
      { arr: 'X', org: 'B', zt: '1', sqzt: '2', ssxh: 'S-other-org' },
    ];
    expect(regs.filter((r) => r.arr === 'X')).toHaveLength(3);
    const joined = joinNew(regs, 'A');
    expect(joined).toHaveLength(1);
    expect(joined[0].ssxh).toBe('S-new');
    expect(joined[0].sqzt).toBe('2');
  });
});
