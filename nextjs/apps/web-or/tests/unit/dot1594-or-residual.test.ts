import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { catalogNameLabel, parseStaffList } from '@/lib/or-catalog-options';

/**
 * dot-1594 OR residual chắc chắn gốc (stacked dot-1586 56f0bdc97):
 * cột mã nhân viên không kèm tên join Name thật qua GetStafflist đã có
 * allowlist (dot-1586) — ysgh GetPatInfo (zy_brxxk.ysgh cùng namespace
 * StaffGh: OPApplyDmnService.GetPatList lọc a.ysgh=@ysgh mã người vận
 * hành, CIS ClinicDmnService join Sys_Staff c.gh=a.ysgh) ở
 * lich-mo/dang-ky; zlys3/zlys4 mã phụ mổ 3/4 (OR_Arrangement/
 * ArrangeListVO, cùng hệ zlys1/zlys2 mà OpArrangementDmnService suy
 * zlys1name qua OR_OpStaffRecord rygh=zlys1; writer gốc ghi null nên
 * thường rỗng) ở sap-xep/chi-tiet. ysgh/mzys đã có cột tên kèm giữ mã
 * trung thực. ysxm lich-mo/dang-ky bỏ required: gốc ApplyOPDetail
 * không có ô nhập tên (postData.ysxm=$('#ysgh').val()), backend
 * SubmitApplyForm tự suy GetNameByGh(ysgh) ghi đè khi tìm thấy — ô tùy
 * chọn fallback khi mã không có trong Sys_Staff, payload không đổi.
 * ssdm vẫn nhập mã tay (GetOplist gốc chỉ top 100, select giấu phẫu
 * thuật ngoài 100; floating selector gốc tra GetOperations theo từ
 * khóa) và ks/ch chưa chứng minh được — khóa không đụng ở dưới.
 * Không or-api.ts/Shell/backend/allowlist mới. Tên fixture cố ý khác
 * dữ liệu thật để chứng minh join lấy từ danh mục truyền vào.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (s: string, needle: string) => s.split(needle).length - 1;

const STAFF = parseStaffList([
  { rygh: 'NV01', ryxm: 'Nhân viên fixture một' },
  { rygh: 'NV02', ryxm: 'Nhân viên fixture hai' },
]);

describe('dot-1594 join tên nhân viên catalogNameLabel + parseStaffList', () => {
  it('mã có trong danh mục -> tên thật; khoảng trắng quanh mã vẫn khớp', () => {
    expect(catalogNameLabel('NV01', STAFF)).toBe('Nhân viên fixture một');
    expect(catalogNameLabel('  NV02  ', STAFF)).toBe('Nhân viên fixture hai');
  });

  it('chưa tải/lỗi (null/undefined) -> mã gốc nguyên văn, không bịa tên', () => {
    expect(catalogNameLabel('NV01', null)).toBe('NV01');
    expect(catalogNameLabel('NV01', undefined)).toBe('NV01');
  });

  it('đã tải mà mã lạ (kể cả danh mục rỗng) -> giữ mã chưa xác minh', () => {
    expect(catalogNameLabel('NV99', STAFF)).toBe('Mã NV99 (chưa xác minh ý nghĩa)');
    expect(catalogNameLabel('NV01', [])).toBe('Mã NV01 (chưa xác minh ý nghĩa)');
  });

  it('rỗng/null/toàn khoảng trắng (zlys3/4 writer gốc null) -> —', () => {
    expect(catalogNameLabel(null, STAFF)).toBe('—');
    expect(catalogNameLabel(undefined, STAFF)).toBe('—');
    expect(catalogNameLabel('', STAFF)).toBe('—');
    expect(catalogNameLabel('   ', STAFF)).toBe('—');
  });
});

describe('dot-1594 wiring cột mã nhân viên không kèm tên', () => {
  const dangKy = read('src/app/lich-mo/dang-ky/Client.tsx');
  const chiTiet = read('src/app/sap-xep/chi-tiet/Client.tsx');

  it('lich-mo/dang-ky: ysgh PatInfo join staffOptions đã tải cho form, hết nhãn Mã', () => {
    expect(dangKy).toContain("{key:'ysgh',label:'Bác sĩ điều trị',format:(v)=>catalogNameLabel(v,staffOptions)}");
    expect(dangKy).not.toContain("label:'Mã bác sĩ điều trị'");
    // Một hook GetStafflist duy nhất dùng chung form + cột, không tải trùng.
    expect(count(dangKy, "useCatalogOptions('/api/Common/GetStafflist', parseStaffList)")).toBe(1);
  });

  it('sap-xep/chi-tiet: zlys3/zlys4 join tên, hook GetStafflist allowlist sẵn có', () => {
    expect(chiTiet).toContain("{key:'zlys3',label:'Phụ mổ 3',format:(v)=>catalogNameLabel(v,staffOptions)}");
    expect(chiTiet).toContain("{key:'zlys4',label:'Phụ mổ 4',format:(v)=>catalogNameLabel(v,staffOptions)}");
    expect(chiTiet).not.toContain("label:'Mã phụ mổ 3'");
    expect(chiTiet).not.toContain("label:'Mã phụ mổ 4'");
    expect(count(chiTiet, "useCatalogOptions('/api/Common/GetStafflist', parseStaffList)")).toBe(1);
    expect(read('src/lib/or-parity-allowlist.ts')).toContain("{ path: '/api/Common/GetStafflist' }");
  });

  it('ysgh/mzys đã có cột tên kèm giữ mã trung thực, không join trùng', () => {
    expect(count(chiTiet, "{key:'ysgh',label:'Mã bác sĩ mổ chính'}")).toBe(2);
    expect(chiTiet).toContain("{key:'mzys',label:'Mã bác sĩ gây mê'}");
    expect(chiTiet).toContain("{key:'zlys1name',label:'Phụ mổ 1'}");
  });

  it('ks/DeptCode join tên khoa dot-1623; ssdm nhập tay, ch Số giường không join', () => {
    expect(count(chiTiet, "{key:'ks',label:'Khoa',format:(v)=>departmentNameLabel(v,deptNames)}")).toBe(2);
    expect(dangKy).toContain("{key:'DeptCode',label:'Khoa',format:(v)=>departmentNameLabel(v,deptNames)}");
    expect(dangKy).toContain("{name:'ssdm',label:'Mã phẫu thuật',required:true}");
    expect(dangKy).toContain("{key:'ch',label:'Số giường'}");
  });
});

describe('dot-1594 ysxm bỏ required theo gốc + backend tự suy tên', () => {
  const dangKy = read('src/app/lich-mo/dang-ky/Client.tsx');

  it('ô ysxm tùy chọn fallback, payload ysxm vẫn gửi như cũ', () => {
    expect(dangKy).toContain("{name:'ysxm',label:'Tên bác sĩ mổ (để trống hệ thống tự lấy theo bác sĩ mổ)'}");
    expect(dangKy).not.toContain("name:'ysxm',label:'Tên bác sĩ mổ',required:true");
    expect(dangKy).toContain('ysgh: v.ysgh || null, ysxm: v.ysxm || null, mzys: v.mzys || null');
    expect(dangKy).toContain('endpoint="/api/OpApply/SubmitForm1"');
  });

  it('provenance gốc: ApplyOPDetail không ô tên, SubmitApplyForm GetNameByGh ghi đè', () => {
    const view = readRepo('Newtouch.HIS.OR/Newtouch.OR.Web/Areas/Operation/Views/OpApply/ApplyOPDetail.cshtml');
    expect(view).toContain('postData.ysxm = $("#ysgh").val();');
    const svc = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/OPApplyDmnService.cs');
    expect(svc).toContain('string ysxm = _SysStaffRepo.GetNameByGh(dto.ysgh, dto.OrganizeId);');
    expect(svc).toContain('dto.ysxm = ysxm;');
    // ysgh PatInfo cùng namespace StaffGh.
    expect(svc).toContain('sql += " and a.ysgh=@ysgh ";');
    const clinic = readRepo('Newtouch.HIS.CIS/Newtouch.CIS.Infrastructure/DomainServices/Clinic/ClinicDmnService.cs');
    expect(clinic).toContain('join [NewtouchHIS_Base].dbo.[Sys_Staff] c on a.ysgh=c.gh');
  });

  it('provenance zlys3/4: VO mã phụ mổ 3/4, backend suy tên zlys1 qua rygh', () => {
    const vo = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/ValueObjects/ArrangeListVO.cs');
    expect(vo).toContain('Bác sĩ phụ mổ3');
    expect(vo).toContain('public string zlys3 { get; set; }');
    expect(vo).toContain('public string zlys4 { get; set; }');
    const arrange = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/OpArrangementDmnService.cs');
    expect(arrange).toContain("zlys1name=(select top 1 ryxm from [dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and zt='1' and rygh="); // dot-1698 loc co so/hieu luc
  });
});
