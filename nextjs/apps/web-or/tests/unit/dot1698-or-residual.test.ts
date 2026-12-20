import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1698 OR residual chắc chắn (stacked dot-1689 b0d031078; không có
 * dot-1689-verify-report.md nên không fix-forward bắt buộc; đã đọc
 * dot-1689-report + dot-1682-verify-report PASS):
 * - Search mẫu phí: join xt_sfmbxm/V_S_xt_sfxm không lọc zt nên zje
 *   cộng cả khoản đã xóa (sửa mẫu đặt zt='0' item cũ, insert item mới
 *   zt='1'; item-list lọc a.zt='1' + b.zt='1') -> Tổng số tiền nhân
 *   đôi sau mỗi lần sửa. Nay lọc zt ở join. Chỉ đọc, không đụng form
 *   Lưu mẫu phí mzzybz/kffw write semantics.
 * - Khóa/cơ sở rỗng trả bản ghi đầu tùy ý hoặc đọc xuyên cơ sở:
 *   GetApplyInfoByKey (key rỗng -> đơn đầu tiên), getArrangeIdByApplyId
 *   (ApplyId rỗng -> lịch đầu tiên), GetArrangeObjByApplyId +
 *   getRegistrationInfo (OrganizeId rỗng -> bỏ lọc cơ sở, riêng
 *   getRegistrationInfo còn thiếu @OrganizeId mà join OR_Operation
 *   tham chiếu vô điều kiện), GetPatInfo (zyh+keyword rỗng -> pat[0]
 *   bệnh nhân đầu tiên). Nay fail-closed như guard kề bên
 *   (GetFormJson/GetGridListOP/controller getRegistrationInfo).
 * - Subquery nhân viên thiếu cơ sở/hiệu lực: getRegistrationInfo nhánh
 *   đã đăng ký 12 subquery chỉ ssxh (ssxh cấp theo cơ sở GetOPSsxh nên
 *   trùng xuyên cơ sở -> scalar subquery nhiều dòng/lỗi SQL hoặc tên
 *   cơ sở khác), nhánh chưa đăng ký so staffPY với zlys1/xhhs là mã
 *   StaffGh (selector GetStafflist rygh=StaffGh) nên tên không khớp
 *   hoặc khớp nhầm người có PY trùng mã, chặn fallback GetNameByGh;
 *   GetArrangeObjByApplyId 4 subquery chỉ rygh. Nay lọc
 *   OrganizeId+zt, staffPY -> StaffGh như GetStafflist.
 * - Join expand thiếu cơ sở: GetOpApplybyzyh + getRegistrationInfo chỉ
 *   applyno+px (Applyno cấp theo cơ sở GetOPApplyNo) nên kéo
 *   ssmcn/ssdm/ssjb của đơn cơ sở khác trùng số đơn. Nay thêm
 *   OrganizeId+zt như getApplyExtendByApplyno.
 * Payload ghi/key/endpoint nguyên, không or-api/Shell/allowlist,
 * không probe GetNewFieldUniqueValueDB, không alias BedCode ch.
 * Backend OR.API/Infrastructure cần rebuild/redeploy mới live.
 */
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const INFRA = 'Newtouch.HIS.OR/Newtouch.OR.Infrastructure';
const API = 'Newtouch.HIS.OR/Newtouch.OR.API/Controllers';
const count = (s: string, sub: string) => s.split(sub).length - 1;

describe('dot-1698 Search mẫu phí zje không cộng khoản đã xóa', () => {
  it('provenance: sửa mẫu đặt zt=0 item cũ + insert zt=1, item-list lọc zt', () => {
    const svc = readRepo(`${INFRA}/SysChargeItemDmnService.cs`);
    expect(svc).toContain("set a.zt = '0'");
    expect(svc).toContain("and a.zt = '1' and b.zt = '1'");
    expect(svc).toContain('SUM(ISNULL(sfxm.dj');
  });

  it('join xm/sfxm lọc zt=1, không còn join trần', () => {
    const svc = readRepo(`${INFRA}/SysChargeItemDmnService.cs`);
    expect(svc).toContain(
      "LEFT JOIN [NewtouchHIS_Sett].dbo.xt_sfmbxm xm ON xm.sfmbbh = mb.sfmbbh AND xm.OrganizeId = mb.OrganizeId AND xm.zt = '1'",
    );
    expect(svc).toContain(
      "LEFT JOIN NewtouchHIS_Base.dbo.V_S_xt_sfxm sfxm ON sfxm.sfxmCode = xm.sfxm AND sfxm.OrganizeId = xm.OrganizeId AND sfxm.zt = '1'",
    );
    expect(svc).not.toContain('xm.OrganizeId = mb.OrganizeId\n');
  });
});

describe('dot-1698 khóa/cơ sở rỗng fail-closed', () => {
  it('OpArrangement 3 method guard khóa+cơ sở, controller xử lý null sẵn', () => {
    const svc = readRepo(`${INFRA}/OpArrangementDmnService.cs`);
    expect(count(svc, 'if (string.IsNullOrWhiteSpace(ApplyId) || string.IsNullOrWhiteSpace(OrganizeId))')).toBe(2);
    expect(svc).toContain('if (string.IsNullOrWhiteSpace(keyValue) || string.IsNullOrWhiteSpace(OrganizeId))');
    expect(svc).toContain("where 1=1 and a.zt='1' and b.zt='1'");
    const ctrl = readRepo(`${API}/OpArrangementController.cs`);
    expect(ctrl).toContain('if (entity == null)');
    expect(ctrl).toContain('if (result == null)');
    // Caller ghi đã guard khóa trước khi gọi getArrangeIdByApplyId.
    expect(ctrl).toContain('if (string.IsNullOrWhiteSpace(applyId))');
    expect(ctrl).toContain('if (string.IsNullOrWhiteSpace(r.keyValue))');
  });

  it('getRegistrationInfo guard cơ sở+lịch, @OrganizeId luôn có tham số', () => {
    const svc = readRepo(`${INFRA}/OPRegisterDmnService.cs`);
    expect(svc).toContain('if (string.IsNullOrWhiteSpace(OrganizeId) || string.IsNullOrWhiteSpace(ArrangeId))');
    expect(svc).toContain('d.organizeId=@OrganizeId');
    expect(svc).toContain('para.Add(new SugarParameter("@OrganizeId",OrganizeId));');
    expect(svc).toContain('para.Add(new SugarParameter("@arrangeId", ArrangeId));');
  });

  it('GetPatInfo zyh+keyword rỗng trả null, guard GetGridListOP tiền lệ', () => {
    const ctrl = readRepo(`${API}/OpApplyController.cs`);
    expect(ctrl).toContain(
      'if (string.IsNullOrWhiteSpace(r.zyh) && string.IsNullOrWhiteSpace(r.keyword))',
    );
    expect(ctrl).toContain('if (string.IsNullOrWhiteSpace(r.zyh))');
    expect(ctrl).toContain('pat.Count > 0 ? (object)pat[0] : null');
  });
});

describe('dot-1698 subquery nhân viên lọc cơ sở/hiệu lực, staffPY -> StaffGh', () => {
  it('provenance: ssxh/Applyno cấp theo cơ sở, GetStafflist rygh=StaffGh', () => {
    const helper = readRepo(`${INFRA}/EFDBBaseFuncHelper.cs`);
    expect(helper).toContain('GetNewFieldUniqueValue("OR_Registration.ssxh", orgId');
    expect(helper).toContain('GetNewFieldUniqueValue("OR_ApplyInfo.Applyno", orgId');
    const common = readRepo(`${INFRA}/CommonDmnService.cs`);
    expect(common).toContain('select StaffGh rygh, StaffName ryxm');
  });

  it('12 subquery ssxh + 4 StaffGh đều lọc OrganizeId, không còn staffPY', () => {
    const svc = readRepo(`${INFRA}/OPRegisterDmnService.cs`);
    expect(count(svc, 'where OrganizeId=@OrganizeId and ssxh')).toBe(12);
    expect(count(svc, 'where StaffGh = (select top 1')).toBe(4);
    expect(count(svc, "and OrganizeId=@OrganizeId and zt='1') and OrganizeId=@OrganizeId and zt='1'")).toBe(4);
    expect(svc).not.toContain('staffPY');
    expect(svc).not.toContain('where ssxh=a.ssxh');
    expect(svc).not.toContain('where ssxh = a.ssxh');
  });

  it('GetArrangeObjByApplyId 4 subquery rygh lọc OrganizeId+zt cả hai bảng', () => {
    const svc = readRepo(`${INFRA}/OpArrangementDmnService.cs`);
    expect(count(svc, "where OrganizeId=@OrganizeId and zt='1' and rygh=(select top 1")).toBe(4);
    // dot-1982: subquery OR_Arrangement thêm ORDER BY CreateTime/Id
    // desc (chọn bản ghi mới nhất xác định) sau dot-1698 nên needle
    // cũ "...zt='1')" count=0 stale; guard OrganizeId+zt còn nguyên.
    expect(count(svc, "where applyId=@ApplyId and OrganizeId=@OrganizeId and zt='1' order by CreateTime desc, Id desc)")).toBe(4);
    expect(svc).not.toContain('where rygh=(select top 1');
  });
});

describe('dot-1698 join expand lọc cơ sở/hiệu lực', () => {
  it('GetOpApplybyzyh + getRegistrationInfo thêm OrganizeId+zt, tiền lệ repo expand', () => {
    const apply = readRepo(`${INFRA}/OPApplyDmnService.cs`);
    expect(apply).toContain(
      'on a.applyno=b.applyno and a.OrganizeId=b.OrganizeId and b.zt=1 and b.px=1',
    );
    expect(apply).not.toContain('on a.applyno=b.applyno and b.px=1');
    const reg = readRepo(`${INFRA}/OPRegisterDmnService.cs`);
    expect(reg).toContain(
      'e on e.Applyno=c.Applyno and e.OrganizeId=@OrganizeId and e.zt=1 and e.px=1',
    );
    const repo = readRepo(`${INFRA}/ORApplyInfoExpandRepo.cs`);
    expect(repo).toContain('WHERE zt=1 and [OrganizeId]=@orgId');
  });
});
