import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1725 OR residual chắc chắn (stacked dot-1718 c209aff7a, base
 * V2.2 544f734ca; dot-1718-verify-report xuất hiện trong vòng:
 * CHƯA PASS 1 regression djzt='3' — fix-forward 2 join đăng ký +
 * test dot1718 làm trước residual dưới, xem test dot1718):
 * - 5 catalog repo GetPagintionList (Anesthesia/NotchGrade/
 *   Operation/Room/Staff) + ORArrangementRepo
 *   .GetPagintionListForRegistration bỏ lọc cơ sở khi organizeId
 *   rỗng -> đọc danh mục/lịch bệnh nhân mọi cơ sở; caller API
 *   truyền r.OrganizeId session có thể rỗng, Web truyền OrganizeId
 *   session. Riêng Web OROperation.GetPagintionGridJson truyền ""
 *   (không view/JS gọi) nay nhận rỗng thay vì danh mục mọi cơ sở.
 * - ArrangementRepo còn NRE: keyword rỗng thì pars=null, block
 *   OrganizeId/bq gọi pars.Add không khởi tạo.
 * - GetOperationList/GetStaffList (không caller) + GetFloatStaffList
 *   (live, API r.OrganizeId/Web fallback session) bỏ lọc cơ sở khi
 *   rỗng; hai list đầu keyword null NRE ở keyword.Trim() (tiền lệ
 *   FA-009 ở GetFloatStaffList). OpList kề bên lọc OrganizeId
 *   vô điều kiện.
 * - CommonDmnService.FailMessage orgId rỗng trả mọi cơ sở; chỉ
 *   guard orgId, appId rỗng giữ wildcard mọi app trong cơ sở vì
 *   caller Web ClientsData truyền FailMessage(orgId, null) có chủ
 *   đích với orgId = opr?.OrganizeId ?? "1" explicit (dot-1707).
 * Chỉ đọc backend OR Infrastructure, payload ghi/key/endpoint
 * nguyên, không or-api/Shell/HO71/allowlist, không quyết Lưu mẫu
 * phí/BedCode, không probe GetNewFieldUniqueValueDB. Backend cần
 * rebuild OR.API.
 */
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const INFRA = 'Newtouch.HIS.OR/Newtouch.OR.Infrastructure';
const API = 'Newtouch.HIS.OR/Newtouch.OR.API/Controllers';
const WEB = 'Newtouch.HIS.OR/Newtouch.OR.Web';
const segment = (s: string, from: string, to?: string) =>
  to ? s.slice(s.indexOf(from), s.indexOf(to, s.indexOf(from) + from.length)) : s.slice(s.indexOf(from));

const CATALOGS: Array<[string, string]> = [
  ['ORAnesthesiaRepo.cs', 'ORAnesthesiaEntity'],
  ['ORNotchGradeRepo.cs', 'ORNotchGradeEntity'],
  ['OROperationRepo.cs', 'OROperationEntity'],
  ['ORRoomRepo.cs', 'ORRoomEntity'],
  ['ORStaffRepo.cs', 'ORStaffEntity'],
];

describe('dot-1725 catalog GetPagintionList thiếu cơ sở fail-closed', () => {
  it('cả 5 catalog guard organizeId rỗng -> rỗng + records 0', () => {
    for (const [file, entity] of CATALOGS) {
      const list = segment(
        readRepo(`${INFRA}/${file}`),
        `public IList<${entity}> GetPagintionList`,
        'public int SubmitForm',
      );
      expect(list, file).toContain('if (string.IsNullOrWhiteSpace(organizeId))');
      expect(list, file).toContain('if (pagination != null) pagination.records = 0;');
      expect(list, file).toContain(`return new List<${entity}>();`);
      // Lọc cơ sở thật vẫn nguyên sau guard.
      expect(list, file).toContain('sql.Append(" and organizeid = @organizeId");');
    }
    // Caller API điền OrganizeId từ session (có thể rỗng) — provenance.
    const api = readRepo(`${API}/CatalogControllers.cs`);
    expect(api).toContain('_repo.GetPagintionList(pagination, r.keyword, r.OrganizeId)');
    // Caller Web stray truyền "" — nay nhận rỗng, ghi rõ không giấu.
    const web = readRepo(`${WEB}/Controllers/OROperationController.cs`);
    expect(web).toContain('_oROperationRepo.GetPagintionList(pagination, keyword,"")');
  });

  it('Arrangement GetPagintionListForRegistration guard + hết NRE pars', () => {
    const list = segment(
      readRepo(`${INFRA}/ORArrangementRepo.cs`),
      'public IList<ORArrangementEntity> GetPagintionListForRegistration',
      'public int UpdateSqzt',
    );
    expect(list).toContain('if (string.IsNullOrWhiteSpace(OrganizeId))');
    expect(list).toContain('if (pagination != null) pagination.records = 0;');
    expect(list).toContain('return new List<ORArrangementEntity>();');
    // Cả 3 block keyword/OrganizeId/bq đều khởi tạo pars trước Add.
    expect(list.match(/pars = pars \?\? new List<SugarParameter>\(\);/g)).toHaveLength(3);
  });
});

describe('dot-1725 list phẫu thuật/nhân viên + FailMessage thiếu cơ sở', () => {
  it('GetOperationList/GetStaffList/GetFloatStaffList guard + keyword null', () => {
    const op = readRepo(`${INFRA}/OROperationRepo.cs`);
    const opList = segment(
      op,
      'public IList<OROperationEntity> GetOperationList',
      'public IList<SysOpListDto> OpList',
    );
    expect(opList).toContain(
      'if (string.IsNullOrWhiteSpace(organizeId)) return new List<OROperationEntity>();',
    );
    expect(opList).toContain('new SugarParameter("@keyword", "%" + (keyword ?? "").Trim() + "%")');
    expect(opList).not.toContain('"%" + keyword.Trim() + "%"');
    // Tiền lệ kề bên: OpList lọc OrganizeId vô điều kiện.
    expect(op).toContain('where OrganizeId=@orgId and zt=\'1\'');

    const staff = readRepo(`${INFRA}/ORStaffRepo.cs`);
    const staffList = segment(
      staff,
      'public IList<ORStaffEntity> GetStaffList',
      'public IList<ORStaffEntity> GetFloatStaffList',
    );
    expect(staffList).toContain(
      'if (string.IsNullOrWhiteSpace(organizeId)) return new List<ORStaffEntity>();',
    );
    expect(staffList).toContain('(keyword ?? "").Trim()');
    expect(staffList).not.toContain('"%" + keyword.Trim() + "%"');

    const floatList = segment(staff, 'public IList<ORStaffEntity> GetFloatStaffList');
    expect(floatList).toContain(
      'if (string.IsNullOrWhiteSpace(organizeId)) return new List<ORStaffEntity>();',
    );
    // Caller live: API truyền r.OrganizeId, Web fallback session.
    const api = readRepo(`${API}/ChargeAndCommonControllers.cs`);
    expect(api).toContain('_staffRepo.GetFloatStaffList(r.OrganizeId, r.keyword)');
    const web = readRepo(`${WEB}/Areas/SystemManage/Controllers/BaseDataController.cs`);
    expect(web).toContain('organizeId = OrganizeId;');
  });

  it('FailMessage chỉ guard orgId, appId rỗng giữ wildcard trong cơ sở', () => {
    const fail = segment(
      readRepo(`${INFRA}/CommonDmnService.cs`),
      'public IList<SysFailedCodeMessageMappVO> FailMessage',
    );
    expect(fail).toContain(
      'if (string.IsNullOrWhiteSpace(orgId)) return new List<SysFailedCodeMessageMappVO>();',
    );
    // appId vẫn là lọc tùy chọn, không guard cứng.
    expect(fail).toContain('if (!string.IsNullOrWhiteSpace(appId))');
    expect(fail).not.toContain('IsNullOrWhiteSpace(appId)) return');
    // Provenance caller: appId null có chủ đích, orgId explicit "1".
    const web = readRepo(`${WEB}/Controllers/ClientsDataController.cs`);
    expect(web).toContain('_commonDmnService.FailMessage(orgId, null)');
    expect(web).toContain('var orgId = opr?.OrganizeId ?? "1";');
  });

  it('logic: cơ sở rỗng cũ xuyên cơ sở, mới rỗng; app null giữ trong cơ sở', () => {
    const rows = [
      { org: 'A', app: 'x' },
      { org: 'B', app: 'x' },
      { org: 'A', app: 'y' },
    ];
    const oldCat = (org: string | null) => rows.filter((r) => !org || r.org === org);
    const newCat = (org: string | null) =>
      !org || !org.trim() ? [] : rows.filter((r) => r.org === org);
    expect(oldCat('')).toHaveLength(3);
    expect(newCat('')).toHaveLength(0);
    expect(newCat(' ')).toHaveLength(0);
    expect(newCat(null)).toHaveLength(0);
    expect(newCat('A')).toHaveLength(2);

    const oldFail = (org: string | null, app: string | null) =>
      rows.filter((r) => (!org || r.org === org) && (!app || r.app === app));
    const newFail = (org: string | null, app: string | null) =>
      !org || !org.trim() ? [] : rows.filter((r) => r.org === org && (!app || r.app === app));
    expect(oldFail(null, null)).toHaveLength(3);
    expect(newFail(null, null)).toHaveLength(0);
    expect(newFail('A', null)).toHaveLength(2);
    expect(newFail('A', 'x')).toHaveLength(1);
    expect(newFail('1', null)).toHaveLength(0);
  });
});
