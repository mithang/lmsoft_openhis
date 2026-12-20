import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { catalogField, parseStaffList } from '@/lib/or-catalog-options';

/**
 * dot-1586 OR residual chắc chắn gốc (stacked dot-1574 19ba839b2):
 * field nhân viên ekip mổ còn nhập mã tay (ysgh/zlys1/zlys2/xhhs/xshs/
 * mzys ở sap-xep, ca-mo/dang-ky-sau-mo, lich-mo/dang-ky) trong khi gốc
 * chọn nhân viên thật — ArrangementDetail/PostoperativeReg/ApplyOPDetail
 * bindSelect GetStafflist id=rygh text=ryxm cho đúng các field này (đã
 * comment khi chuyển staffFloatingSelector, selector hiện hành vẫn ghi
 * data-code vào field mã ẩn). CommonDmnService.GetStafflist SELECT
 * StaffGh rygh, StaffName ryxm FROM V_C_Sys_StaffWard zt='1' theo org,
 * lọc exact StaffGh=@rygh khi có code nên hook không gửi code; OpRegister
 * ghi đăng ký tra tên qua GetStafflist(gh)[0].ryxm, SubmitForm1 tự suy
 * ysxm từ ysgh qua GetNameByGh -> value gửi đi là StaffGh, payload cũ
 * không đổi. Endpoint /api/Common/GetStafflist đã có sẵn allowlist
 * parity, không mở mới, không or-api.ts/Shell/backend. Chưa tải/lỗi/
 * rỗng -> nhập mã tay như cũ (mẫu qkdj dot-1497/catalog dot-1528).
 * ks (chưa có danh mục khoa allowlist) và ch (writer gốc lẫn pat.ch/
 * pat.cwmc) không chứng minh được nên không đụng — khóa ở dưới.
 * Tên fixture cố ý khác dữ liệu thật để chứng minh option lấy từ danh
 * mục truyền vào, không map cứng.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (s: string, needle: string) => s.split(needle).length - 1;

const STAFF = parseStaffList([
  { rygh: 'NV01', ryxm: 'Nhân viên fixture một' },
  { rygh: 'NV02', ryxm: 'Nhân viên fixture hai' },
]);

describe('dot-1586 parseStaffList shape StaffListVO gốc', () => {
  it('rygh/ryxm + PascalCase, trùng rygh (StaffWard theo khu) giữ mục đầu', () => {
    expect(parseStaffList([
      { rygh: 'NV01', ryxm: 'Nhân viên fixture một' },
      { rygh: 'NV01', ryxm: 'Trùng khu khác' },
      { Rygh: 'NV02', Ryxm: 'Nhân viên fixture hai' },
      { rygh: '  NV03  ', ryxm: '  Nhân viên fixture ba  ' },
      { rygh: '', ryxm: 'Thiếu mã' },
      { rygh: 'NV04' },
      { ryxm: 'Thiếu mã 2' },
      null,
      'rác',
    ])).toEqual([
      { code: 'NV01', name: 'Nhân viên fixture một' },
      { code: 'NV02', name: 'Nhân viên fixture hai' },
      { code: 'NV03', name: 'Nhân viên fixture ba' },
    ]);
  });

  it('không phải mảng -> null (chưa tải/lỗi), mảng rỗng -> []', () => {
    expect(parseStaffList(null)).toBeNull();
    expect(parseStaffList(undefined)).toBeNull();
    expect(parseStaffList({})).toBeNull();
    expect(parseStaffList([])).toEqual([]);
  });
});

describe('dot-1586 catalogField nhân viên select/fallback nhập mã', () => {
  it('có danh mục -> select value=rygh text=ryxm, giữ required của ysgh', () => {
    const f = catalogField({
      name: 'ysgh', label: 'Bác sĩ mổ chính', required: true,
      options: STAFF, emptyLabel: 'Vui lòng chọn', fallbackLabel: 'Mã bác sĩ mổ chính',
    });
    expect(f).toEqual({
      name: 'ysgh', label: 'Bác sĩ mổ chính', type: 'select', required: true,
      options: [
        { value: '', label: 'Vui lòng chọn' },
        { value: 'NV01', label: 'Nhân viên fixture một' },
        { value: 'NV02', label: 'Nhân viên fixture hai' },
      ],
    });
  });

  it('chưa tải/lỗi/rỗng -> nhập mã tay như cũ, giữ required; optional không required', () => {
    for (const options of [null, undefined, []] as const) {
      expect(catalogField({
        name: 'ysgh', label: 'Bác sĩ mổ chính', required: true,
        options, emptyLabel: 'Vui lòng chọn', fallbackLabel: 'Mã bác sĩ mổ chính',
      })).toEqual({ name: 'ysgh', label: 'Mã bác sĩ mổ chính', required: true });
      expect(catalogField({
        name: 'zlys1', label: 'Phụ mổ 1',
        options, emptyLabel: 'Chưa chọn', fallbackLabel: 'Mã phụ mổ 1',
      })).toEqual({ name: 'zlys1', label: 'Mã phụ mổ 1' });
    }
  });
});

describe('dot-1586 wiring 3 form ekip + payload không đổi', () => {
  const sapXep = read('src/app/sap-xep/Client.tsx');
  const sauMo = read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx');
  const dangKy = read('src/app/lich-mo/dang-ky/Client.tsx');

  it('mỗi form tải GetStafflist allowlist sẵn có đúng 1 lần', () => {
    for (const src of [sapXep, sauMo, dangKy]) {
      expect(count(src, "useCatalogOptions('/api/Common/GetStafflist', parseStaffList)")).toBe(1);
    }
    expect(read('src/lib/or-parity-allowlist.ts')).toContain("{ path: '/api/Common/GetStafflist' }");
  });

  it('sap-xep 5 field form + 1 filter ysgh, sau-mo 6, dang-ky 2 qua catalogField staffOptions', () => {
    // dot-1982: field thứ 6 ở sap-xep là filter Bác sĩ mổ chính của
    // danh sách (stafflist gốc, buildParams gửi ysgh lọc b.ysgh), thêm
    // sau dot-1586 — test cũ đếm 5 stale, không phải trùng field form.
    expect(count(sapXep, 'options: staffOptions')).toBe(6);
    expect(sapXep).toContain(
      "const ysghFilterField = catalogField({ name: 'ysgh', label: 'Bác sĩ mổ chính', options: staffOptions, emptyLabel: 'Tất cả bác sĩ'",
    );
    expect(sapXep).toContain('ysgh:v.ysgh||null');
    expect(count(sauMo, 'options: staffOptions')).toBe(6);
    expect(count(dangKy, 'options: staffOptions')).toBe(2);
    for (const name of ['ysgh', 'zlys1', 'zlys2', 'xhhs', 'xshs']) {
      expect(sapXep).toContain(`name: '${name}'`);
      expect(sauMo).toContain(`name: '${name}'`);
    }
    expect(sauMo).toContain("name: 'mzys'");
    expect(dangKy).toContain("name: 'ysgh'");
    expect(dangKy).toContain("name: 'mzys'");
    // Không còn field nhân viên nhập mã tay khai trực tiếp trong fields.
    for (const src of [sapXep, sauMo, dangKy]) {
      expect(src).not.toMatch(/\{name:'(ysgh|zlys1|zlys2|xhhs|xshs|mzys)',label:'Mã/);
    }
    // ysgh required giữ nguyên ở cả 3 form; sap-xep còn 1 ysgh filter
    // không required (dot-1982) nên tổng 4, filter không required.
    expect(count(sapXep + sauMo + dangKy, "name: 'ysgh'")).toBe(4);
    expect(sapXep).not.toContain("ysghFilterField = catalogField({ name: 'ysgh', label: 'Bác sĩ mổ chính', required");
    expect(sapXep).toContain("name: 'ysgh', label: 'Bác sĩ mổ chính', required: true");
    expect(sauMo).toContain("name: 'ysgh', label: 'Bác sĩ mổ chính', required: true");
    expect(dangKy).toContain("name: 'ysgh', label: 'Bác sĩ mổ', required: true");
  });

  it('buildParams payload mã nhân viên giữ nguyên từng form', () => {
    expect(sapXep).toContain('zlys1: v.zlys1 || null, zlys2: v.zlys2 || null, xhhs: v.xhhs || null, xshs: v.xshs || null');
    expect(sapXep).toContain('AnesCode: v.AnesCode || null, ysgh: v.ysgh || null');
    expect(sauMo).toContain('arrangeId: v.arrangeId, ysgh: v.ysgh || null, zlys1: v.zlys1 || null, zlys2: v.zlys2 || null');
    expect(sauMo).toContain('xhhs: v.xhhs || null, xshs: v.xshs || null, mzys: v.mzys || null');
    expect(dangKy).toContain('ysgh: v.ysgh || null, ysxm: v.ysxm || null, mzys: v.mzys || null');
    // dot-1594: ysxm bỏ required (gốc không ô tên, backend tự suy
    // GetNameByGh(ysgh)); ô tùy chọn fallback, payload giữ nguyên.
    expect(dangKy).toContain("{name:'ysxm',label:'Tên bác sĩ mổ (để trống hệ thống tự lấy theo bác sĩ mổ)'}");
  });

  it('ks join tên khoa dot-1623, ch nhãn Số giường không format join', () => {
    const chiTiet = read('src/app/sap-xep/chi-tiet/Client.tsx');
    expect(chiTiet).toContain("{key:'ks',label:'Khoa',format:(v)=>departmentNameLabel(v,deptNames)}");
    expect(chiTiet).toContain("{key:'ch',label:'Số giường'}");
    expect(sauMo).toContain("{key:'ch',label:'Số giường'}");
  });
});

describe('dot-1586 provenance gốc .NET', () => {
  it('GetStafflist StaffGh rygh/StaffName ryxm + lọc exact StaffGh', () => {
    const svc = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/CommonDmnService.cs');
    expect(svc).toContain('select StaffGh rygh, StaffName ryxm');
    expect(svc).toContain('V_C_Sys_StaffWard');
    expect(svc).toContain('and StaffGh=@rygh');
    const vo = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/ValueObjects/StaffListVO.cs');
    expect(vo).toContain('public string rygh');
    expect(vo).toContain('public string ryxm');
  });

  it('view gốc bindSelect rygh/ryxm + staffFloatingSelector đúng field ekip', () => {
    const arrangement = readRepo('Newtouch.HIS.OR/Newtouch.OR.Web/Areas/Operation/Views/OpArrangement/ArrangementDetail.cshtml');
    const postop = readRepo('Newtouch.HIS.OR/Newtouch.OR.Web/Areas/Operation/Views/OpRegister/PostoperativeReg.cshtml');
    const apply = readRepo('Newtouch.HIS.OR/Newtouch.OR.Web/Areas/Operation/Views/OpApply/ApplyOPDetail.cshtml');
    for (const view of [arrangement, postop, apply]) {
      expect(view).toContain('"/Operation/Common/GetStafflist"');
      expect(view).toContain('id: "rygh"');
      expect(view).toContain('text: "ryxm"');
      expect(view).toContain('staffFloatingSelector');
    }
    expect(postop).toContain('$("#mzysname").staffFloatingSelector');
  });

  it('backend ghi tra tên theo mã nhân viên: OpRegister GetStafflist(gh), SubmitForm1 GetNameByGh(ysgh)', () => {
    const register = readRepo('Newtouch.HIS.OR/Newtouch.OR.Web/Areas/Operation/Controllers/OpRegisterController.cs');
    expect(register).toContain('_CommonDmnService.GetStafflist(gh, OrganizeId)');
    expect(register).toContain('staffList[0].ryxm');
    const applySvc = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/OPApplyDmnService.cs');
    expect(applySvc).toContain('_SysStaffRepo.GetNameByGh(dto.ysgh, dto.organizeid)');
  });
});
