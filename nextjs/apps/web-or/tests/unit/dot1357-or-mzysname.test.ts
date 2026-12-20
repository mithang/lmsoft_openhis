import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1357 (xếp chồng dot-1352): cột "Tên bác sĩ gây mê" (mzysName) đã khai
 * ở FE + ApplyVO.cs nhưng backend chưa populate nên cột rỗng.
 * Đường dữ liệu: Next.js LookupPanel -> OR.API OpArrangement/GetApplyInfoByKey
 * -> OpArrangementDmnService.GetApplyInfoByKey (SQL chỉ lấy mã mzys từ
 * OR_ApplyInfo) -> map entity -> ApplyVO trong controller.
 * Nguồn tên xác định từ code gốc: ISysStaffRepo.GetNameByGh(mzys, orgId)
 * tra V_S_Sys_Staff theo gh + OrganizeId — cùng cách OPApplyDmnService điền
 * mzysxm và controller này điền zlys1name/xhhsname. Null-safe: mzys rỗng
 * bỏ qua (giữ null), không khớp nhân viên GetNameByGh trả null.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const segment = (t: string, from: string, to?: string) => {
  const start = t.indexOf(from);
  expect(start, `không thấy mốc "${from}"`).toBeGreaterThanOrEqual(0);
  const end = to ? t.indexOf(to, start) : t.length;
  expect(end, `không thấy mốc "${to}"`).toBeGreaterThan(start);
  return t.slice(start, end);
};

describe('dot-1357 backend populate ApplyVO.mzysName', () => {
  it('API GetApplyInfoByKey điền mzysName từ GetNameByGh(entity.mzys), guard rỗng', () => {
    const ctrl = readRepo(
      'Newtouch.HIS.OR/Newtouch.OR.API/Controllers/OpArrangementController.cs',
    );
    const action = segment(ctrl, '[HttpPost("GetApplyInfoByKey")]', '[HttpPost("DeleteForm")]');
    expect(action).toContain('applyVO.mzys = entity.mzys;');
    expect(action).toContain('if (!string.IsNullOrWhiteSpace(entity.mzys))');
    expect(action).toContain(
      'applyVO.mzysName = _sysStaff.GetNameByGh(entity.mzys, r.OrganizeId);',
    );
  });

  it('nguồn tên là V_S_Sys_Staff theo gh + OrganizeId, null-safe khi không khớp', () => {
    const repo = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/SysRepos.cs');
    const fn = segment(repo, 'public string GetNameByGh');
    expect(fn).toContain('if (string.IsNullOrWhiteSpace(gh))');
    expect(fn).toContain('return null;');
    expect(fn).toContain('[NewtouchHIS_Base]..V_S_Sys_Staff');
    expect(fn).toContain('gh=@gh and OrganizeId=@orgId');
  });

  it('tiền lệ gốc: OPApplyDmnService điền mzysxm bằng cùng GetNameByGh(mzys)', () => {
    const svc = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/OPApplyDmnService.cs');
    expect(svc).toContain('applyInfo.mzysxm = _SysStaffRepo.GetNameByGh(applyInfo.mzys, orgId);');
  });

  it('ApplyVO khai mzysName và FE đã có cột Tên bác sĩ gây mê (dot-1352)', () => {
    const vo = readRepo(
      'Newtouch.HIS.OR/Newtouch.OR.Infrastructure/ValueObjects/ApplyVO.cs',
    );
    expect(vo).toContain('public string mzysName { get; set; }');
    const fe = read('src/app/sap-xep/chi-tiet/Client.tsx');
    expect(fe).toContain("{key:'mzysName',label:'Tên bác sĩ gây mê'}");
  });
});
