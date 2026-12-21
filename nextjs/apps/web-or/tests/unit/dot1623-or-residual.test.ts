import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  departmentNameLabel,
  extractDepartmentItems,
  parseDepartmentResponse,
} from '@/lib/department-dictionary';

/**
 * dot-1623 (stacked dot-1615): residual chắc chắn ks/DeptCode + ch +
 * drift test dot-1346, đối chiếu gốc/backend, không chạm or-api.ts.
 * - ks/DeptCode join tên khoa thật: ks=pat.DeptCode (writer OR),
 *   DeptCode join V_S_Sys_Department.Code cùng org zt='1' (CIS), mẫu phí
 *   mb.ks=d.code; danh mục Sys_Department qua BaseAPI GetsysDepartList
 *   đã có sẵn (getDepartList trang chủ, probe web-base-web/hosp) — BFF
 *   /api/dictionary/department lọc chặt org session vì vendor GetList
 *   bỏ qua OrganizeId trả khoa mọi org. Chưa tải/lỗi hiện mã gốc, lạ
 *   chưa xác minh, rỗng —; payload/filter/key không đổi.
 * - ch/bedcode nhãn gốc 'Số giường' (ApplyOPDetail #sq_bedcode,
 *   ArrangementDetail #ch, PostoperativeReg #ch) thay 'Giường' chung;
 *   giá trị ch lưu lẫn BedCode (ety.ch=pat.ch, [BedCode] ch GetPatList)
 *   và cwmc tên giường (ety.ch=pat.cwmc) nên KHÔNG format join.
 * - Drift dot-1346: kỳ vọng AnesCode 'Mã gây mê' -> 'Phương pháp gây mê'
 *   (đã join AnesName dot-1574) cùng ks/ch/mẫu phí/sqzt; regex cột nhận
 *   format arrow, hết bỏ qua im lặng cột format (v)=>helper(v,options).
 * Không vitest/build/login/DB trong round (lệnh parent) — simulation
 * node helper thật + wiring, xem report.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (t: string, s: string) => t.split(s).length - 1;

const ORG = 'org-fixture-1';
const ROWS = [
  { code: 'K01', name: 'Khoa fixture', organizeId: ORG, zt: '1' },
  { Code: 'K02', Name: 'Khoa Pascal', OrganizeId: ORG.toUpperCase(), zt: 1 },
  { code: 'K01', name: 'Trùng mã', organizeId: ORG, zt: '1' },
  { code: 'K03', name: 'Khoa org khác', organizeId: 'org-khac', zt: '1' },
  { code: 'K04', name: 'Khoa thiếu org', zt: '1' },
  { code: 'K05', name: 'Khoa ngừng dùng', organizeId: ORG, zt: '0' },
  { code: '  ', name: 'Thiếu mã', organizeId: ORG, zt: '1' },
  { code: 'K06', name: '   ', organizeId: ORG, zt: '1' },
  null,
  'rác',
];

describe('dot-1623 extractDepartmentItems lọc chặt org session', () => {
  it('chỉ khoa org mình zt=1, trùng mã giữ đầu, PascalCase nhận', () => {
    expect(extractDepartmentItems(ROWS, [ORG])).toEqual([
      { code: 'K01', name: 'Khoa fixture' },
      { code: 'K02', name: 'Khoa Pascal' },
    ]);
  });

  it('org session rỗng/không mảng -> [] (không lộ khoa org khác)', () => {
    expect(extractDepartmentItems(ROWS, [])).toEqual([]);
    expect(extractDepartmentItems(ROWS, [null, '  '])).toEqual([]);
    expect(extractDepartmentItems(null, [ORG])).toEqual([]);
    expect(extractDepartmentItems({ data: ROWS }, [ORG])).toEqual([]);
  });

  it('nhận cả organizeId lẫn topOrganizeId của session', () => {
    const rows = [{ code: 'K09', name: 'Khoa top', organizeId: 'org-top', zt: '1' }];
    expect(extractDepartmentItems(rows, ['org-con', 'org-top'])).toEqual([
      { code: 'K09', name: 'Khoa top' },
    ]);
    expect(extractDepartmentItems(rows, ['org-con'])).toEqual([]);
  });
});

describe('dot-1623 departmentNameLabel/parseDepartmentResponse', () => {
  const names = parseDepartmentResponse({
    ok: true,
    data: [{ code: 'K01', name: 'Khoa fixture' }],
  });

  it('có tên -> Name; lạ -> chưa xác minh; chưa tải -> mã gốc; rỗng -> —', () => {
    expect(departmentNameLabel('K01', names)).toBe('Khoa fixture');
    expect(departmentNameLabel(' K01 ', names)).toBe('Khoa fixture');
    expect(departmentNameLabel('K99', names)).toBe('Mã K99 (chưa xác minh ý nghĩa)');
    expect(departmentNameLabel('K01', null)).toBe('K01');
    expect(departmentNameLabel('K01', undefined)).toBe('K01');
    expect(departmentNameLabel('', names)).toBe('—');
    expect(departmentNameLabel('   ', names)).toBe('—');
    expect(departmentNameLabel(null, names)).toBe('—');
  });

  it('response sai shape/ok=false -> null (hiện mã gốc, không vỡ panel)', () => {
    expect(parseDepartmentResponse(null)).toBeNull();
    expect(parseDepartmentResponse({ ok: false, data: [] })).toBeNull();
    expect(parseDepartmentResponse({ ok: true, data: [{ code: 'K01' }] })).toBeNull();
    expect(parseDepartmentResponse({ ok: true, data: [] })).toEqual(new Map());
  });
});

describe('dot-1623 wiring ks/DeptCode + ch Số giường', () => {
  it('sap-xep/chi-tiet ks x2 join, ch x2 Số giường không format', () => {
    const t = read('src/app/sap-xep/chi-tiet/Client.tsx');
    expect(count(t, "{key:'ks',label:'Khoa',format:(v)=>departmentNameLabel(v,deptNames)}")).toBe(2);
    expect(count(t, "{key:'ch',label:'Số giường'}")).toBe(2);
    expect(t).toContain('const deptNames = useDepartmentNames();');
    expect(t).not.toContain("label:'Mã khoa'");
    expect(t).not.toContain("label:'Giường'");
  });

  it('lich-mo/dang-ky DeptCode join, ch Số giường, cwmc Tên giường giữ', () => {
    const t = read('src/app/lich-mo/dang-ky/Client.tsx');
    expect(t).toContain("{key:'DeptCode',label:'Khoa',format:(v)=>departmentNameLabel(v,deptNames)}");
    expect(t).toContain("{key:'ch',label:'Số giường'}");
    expect(t).toContain("{key:'cwmc',label:'Tên giường'}");
    expect(t).toContain('const deptNames = useDepartmentNames();');
  });

  it('mau-phi ks grid + lookup join tên khoa', () => {
    const t = read('src/app/mau-phi/Client.tsx');
    expect(t).toContain("{ key: 'ks', label: 'Khoa hạng mục thu phí', format: (v) => departmentNameLabel(v, deptNames) }");
    expect(t).toContain("{key:'TemplateEntity.ks',label:'Khoa hạng mục thu phí',format:(v)=>departmentNameLabel(v,deptNames)}");
    expect(t).toContain('const deptNames = useDepartmentNames();');
  });

  it('ch/bedcode còn lại nhãn Số giường, không format join', () => {
    expect(read('src/app/lich-mo/Client.tsx')).toContain("{key:'ch',label:'Số giường'}");
    expect(read('src/app/lich-mo/chi-tiet/Client.tsx')).toContain("{key:'bedcode',label:'Số giường'}");
    expect(read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx')).toContain("{key:'ch',label:'Số giường'}");
  });

  it('BFF department: session org, 401/502, không fallback demo/client org', () => {
    const route = read('src/app/api/dictionary/department/route.ts');
    expect(route).toContain('getSession(req.cookies.get(SESSION_COOKIE)?.value)');
    expect(route).toContain('operator.organizeId, operator.topOrganizeId');
    expect(route).toContain('status: 401');
    expect(route).toContain('status: 502');
    expect(route).not.toContain('searchParams');
    const base = read('src/lib/baseapi.ts');
    expect(base).toContain('export async function getDepartmentDictionary(');
    expect(base).toContain("'/api/organize/GetsysDepartList'");
    expect(base).toContain('extractDepartmentItems(rows, orgs)'); // dot-2275 fail-closed Data=null
    const hook = read('src/lib/use-department-names.ts');
    expect(hook).toContain("fetch('/api/dictionary/department')");
    expect(hook).toContain('parseDepartmentResponse(json)');
  });

  it('không mở allowlist parity mới, không chạm or-api.ts trong wiring', () => {
    const allow = read('src/lib/or-parity-allowlist.ts');
    expect(allow).not.toContain('GetsysDepartList');
    expect(allow).not.toContain('department');
  });
});

describe('dot-1623 drift test dot-1346 AnesCode + regex arrow', () => {
  it('kỳ vọng AnesCode Phương pháp gây mê, hết Mã gây mê trong PANELS', () => {
    const t = read('tests/unit/dot1346-or-lookup-columns.test.ts');
    expect(count(t, "['AnesCode', 'Phương pháp gây mê']")).toBe(4);
    expect(t).not.toContain("['AnesCode', 'Mã gây mê']");
    expect(t).toContain("['DeptCode', 'Khoa']");
    expect(count(t, "['ks', 'Khoa']")).toBe(2);
    expect(t).toContain("['TemplateEntity.ks', 'Khoa hạng mục thu phí']");
    expect(count(t, "['ch', 'Số giường']")).toBe(4);
    expect(t).toContain("['bedcode', 'Số giường']");
  });

  it('regex declaredColumns nhận format arrow (hết bỏ qua cột join)', () => {
    const t = read('tests/unit/dot1346-or-lookup-columns.test.ts');
    expect(t).toContain(String.raw`(?:,format:(?:\w+|\(v\)=>\w+\(v,\w+\)))?`);
    const pat = read('tests/unit/dot1365-or-pat-cols.test.ts');
    expect(pat).toContain(String.raw`(?:,format:(?:\w+|\(v\)=>\w+\(v,\w+\)))?`);
    expect(pat).toContain("['DeptCode', 'Khoa']");
  });
});

describe('dot-1623 provenance gốc/backend', () => {
  it('ks=DeptCode writer OR; DeptCode/ks join Sys_Department.Code', () => {
    const svc = readRepo('Newtouch.HIS.OR/Newtouch.OR.Infrastructure/OPApplyDmnService.cs');
    expect(svc).toContain('ety.ks = pat.DeptCode;');
    expect(svc).toContain('[BedCode] ch');
    expect(svc).toContain('ety.ch = pat.ch;');
    expect(svc).toContain('ety.ch = pat.cwmc;');
    const cis = readRepo(
      'Newtouch.HIS.CIS/Newtouch.CIS.Infrastructure/DomainServices/Inpatient/EntryRegistrationDmnService.cs',
    );
    expect(cis).toContain('a.DeptCode=e.Code');
    const charge = readRepo(
      'Newtouch.HIS.OR/Newtouch.OR.Infrastructure/SysChargeItemDmnService.cs',
    );
    expect(charge).toContain('mb.ks=d.code');
  });

  it('GetsysDepartList = Sys_Department, GetList bỏ qua org (BFF lọc)', () => {
    const ctrl = readRepo('Newtouch.HIS.SSO/HIS.BaseAPI/Controllers/OrgServiceController.cs');
    expect(ctrl).toContain('[Route("GetsysDepartList")]');
    expect(ctrl).toContain('_sysDepartmentDmnService.GetList(request.OrganizeId)');
    const svc = readRepo(
      'Newtouch.HIS.Center/NewtouchHIS.Base.DomainService/SysManage/SysDepartmentDmnService.cs',
    );
    expect(svc).toContain('FindAllWithAttr<SysDepartmentEntity>()');
    const entity = readRepo(
      'Newtouch.HIS.Center/NewtouchHIS.Base.Domain/Entity/Organize/SysDepartmentEntity.cs',
    );
    expect(entity).toContain('[SugarTable("Sys_Department"');
  });

  it("nhãn gốc 'Số giường' cho bedcode/ch", () => {
    const detail = readRepo(
      'Newtouch.HIS.OR/Newtouch.OR.Web/Areas/Operation/Views/OpApply/ApplyOPDetail.cshtml',
    );
    expect(detail).toContain('Số giường:');
    expect(detail).toContain('id="sq_bedcode"');
    const arrange = readRepo(
      'Newtouch.HIS.OR/Newtouch.OR.Web/Areas/Operation/Views/OpArrangement/ArrangementDetail.cshtml',
    );
    expect(arrange).toContain('Số giường:');
    expect(arrange).toContain('id="ch"');
    const post = readRepo(
      'Newtouch.HIS.OR/Newtouch.OR.Web/Areas/Operation/Views/OpRegister/PostoperativeReg.cshtml',
    );
    expect(post).toContain('Số giường:');
    expect(post).toContain('id="ch" name="ch"');
  });
});
