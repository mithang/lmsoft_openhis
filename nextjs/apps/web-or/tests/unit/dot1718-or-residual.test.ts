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
 *   đăng ký đã xóa (DeleteForm zt='0') vẫn cấp ssxh/djzt và nhân
 *   đôi dòng khi đăng ký lại; join expand c thiếu zt.
 * - getRegistrationInfo: join đăng ký a chỉ theo ArrangeId (đăng ký
 *   đã xóa cấp ssxh/giờ mổ, nhân đôi FirstOrDefault), join đơn c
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

  it('GetPagintionList: join đăng ký b cơ sở + zt, expand c zt', () => {
    const list = segment(svc, 'public IList<ArrangeRegVO> GetPagintionList', 'public IList<RegistrationListVO> GetPatOpRegistList');
    expect(list).toContain(
      "left join [OR_Registration] b on a.id = b.ArrangeId and a.OrganizeId=b.OrganizeId and b.zt='1'",
    );
    expect(list).toContain('a.applyno=c.applyno and c.px=1 and c.zt=1');
    // Writer xóa đăng ký đặt zt='0' — provenance lọc zt.
    const repo = readRepo(`${INFRA}/ORRegistrationRepo.cs`);
    expect(repo).toContain('dbEntity.zt = "0";');
  });

  it('getRegistrationInfo: join đăng ký a/đơn c/danh mục d thêm cơ sở/hiệu lực', () => {
    const info = segment(svc, 'public RegistrationListVO getRegistrationInfo', 'public IList<ArrangeRegVO> GetPagintionList');
    expect(info).toContain(
      "left join [OR_Registration] a on a.ArrangeId = b.Id and a.OrganizeId=b.OrganizeId and a.zt='1'",
    );
    expect(info).toContain('left join[OR_ApplyInfo] c on b.ApplyId = c.Id and c.OrganizeId=b.OrganizeId');
    expect(info).toContain("d.organizeId=@OrganizeId and d.zt='1'");
    // Writer xóa danh mục phẫu thuật đặt zt='0', GetOperations lọc zt='1'.
    const opRepo = readRepo(`${INFRA}/OROperationRepo.cs`);
    expect(opRepo).toContain('dbEntity.zt = "0";');
    const common = readRepo(`${INFRA}/CommonDmnService.cs`);
    expect(common).toContain("where zt='1' and organizeid=@orgId");
  });

  it('logic: cơ sở rỗng cũ xuyên cơ sở, mới rỗng; đăng ký xóa không nhân đôi', () => {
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

    const regs = [
      { arr: 'X', org: 'A', zt: '1', ssxh: 'S-new' },
      { arr: 'X', org: 'A', zt: '0', ssxh: 'S-deleted' },
      { arr: 'X', org: 'B', zt: '1', ssxh: 'S-other-org' },
    ];
    expect(regs.filter((r) => r.arr === 'X')).toHaveLength(3);
    const joined = regs.filter((r) => r.arr === 'X' && r.org === 'A' && r.zt === '1');
    expect(joined).toHaveLength(1);
    expect(joined[0].ssxh).toBe('S-new');
  });
});
