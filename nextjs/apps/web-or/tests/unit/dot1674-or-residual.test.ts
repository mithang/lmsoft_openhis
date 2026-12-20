import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { clampListPage } from '@/lib/or-lookup';
import { kffwLabel, mzzybzLabel } from '@/lib/or-enum-labels';

/**
 * dot-1674 OR residual chắc chắn (stacked dot-1667 05de74f4e) +
 * fix-forward verify dot-1667 CONDITIONAL PASS (drift dot1606/dot1615):
 * - Mẫu phí chi tiết: GetSysChargeTemplateInfo SQL không select
 *   mzzybz/kffw, DTO byte non-nullable nên payload luôn 0 -> cột
 *   TemplateEntity.mzzybz/kffw hiện "Chung"/"Toàn viện" giả cho mọi
 *   mẫu (grid Search select mb.mzzybz thật, writer insert xt_sfmb có
 *   [mzzybz],[kffw]). Nay select thêm 2 cột, chỉ đọc.
 * - getRegistrationInfo nhánh chưa đăng ký: SQL chỉ select c.mzys
 *   (mã), không mzysname như nhánh đã đăng ký (ryxm rylb='5'), API
 *   chỉ điền tên zlys1/zlys2/xhhs/xshs -> cột Bác sĩ gây mê luôn
 *   trống dù đơn có mzys. Nay điền GetNameByGh(mzys) như 4 vai trò
 *   kia (tiền lệ mzysxm ở OPApplyDmnService); mzysname không được
 *   đọc khi ghi (BuildStaffRecordList chỉ đọc entity.mzys).
 * - GetArrangeObjByApplyId: AnesCode chỉ b.AnesCode nên chưa xếp
 *   lịch (left join b null/sqzt='1') cột Phương pháp gây mê trống
 *   dù đơn a.AnesCode có, lệch ysgh/ysxm/ssbw cùng SQL đã fallback
 *   về đơn. Nay cùng case; đã xếp giữ b.AnesCode. Chỉ đọc.
 * - Dashboard cách dùng thuốc: page URL vượt totalPages slice rỗng
 *   + "Không tìm thấy" giả dù tổng > 0 -> clampListPage kẹp trang
 *   cuối thật; yplx lạ trên URL làm select trống (defaultValue
 *   không khớp option) -> chỉ nhận 1/2 đã parse.
 * - Drift verify-1667: dot1606/dot1615 cập nhật assert yplx/zt sang
 *   drugUsageYplxCellText/drugUsageZtCellText đúng cột page.tsx mới,
 *   không nới lỏng (khóa nguyên chuỗi cột).
 * Backend OR.API/Infrastructure cần rebuild/redeploy mới có hiệu
 * lực live; payload ghi/key/endpoint nguyên, không or-api/Shell/
 * allowlist mới, không probe GetNewFieldUniqueValueDB.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) => readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const INFRA = 'Newtouch.HIS.OR/Newtouch.OR.Infrastructure';
const API = 'Newtouch.HIS.OR/Newtouch.OR.API/Controllers';

describe('dot-1674 mẫu phí chi tiết mzzybz/kffw không còn byte 0 giả', () => {
  it('provenance: DTO byte, grid select thật, writer có cột, FE có cột', () => {
    const dto = readRepo(`${INFRA}/DTO/InputDto/SysChargeTemplateDto.cs`);
    expect(dto).toContain('public byte mzzybz { get; set; }');
    expect(dto).toContain('public byte kffw { get; set; }');
    const svc = readRepo(`${INFRA}/SysChargeItemDmnService.cs`);
    expect(svc).toContain('mb.mzzybz ,');
    expect(svc).toContain('xt_sfmb([sfmbbh],[OrganizeId],[sfmb],[sfmbmc],[mzzybz],[kffw],[zt],');
    const mau = read('src/app/mau-phi/Client.tsx');
    expect(mau).toContain("{key:'TemplateEntity.mzzybz',label:'Dấu hiệu ngoại trú/nội trú',format:mzzybzLabel}");
    expect(mau).toContain("{key:'TemplateEntity.kffw',label:'Phạm vi',format:kffwLabel}");
  });

  it('SQL chi tiết select mzzybz,kffw; nhãn phân biệt giá trị thật với 0 giả cũ', () => {
    const svc = readRepo(`${INFRA}/SysChargeItemDmnService.cs`);
    expect(svc).toContain('select sfmbbh,OrganizeId,sfmb,sfmbmc,mzzybz,kffw,ks,px,zt');
    expect(svc).not.toContain('select sfmbbh,OrganizeId,sfmb,sfmbmc,ks,px,zt');
    // Mẫu nội trú/khoa thật (2/1) trước đây bị hiện Chung/Toàn viện.
    expect(mzzybzLabel(2)).toBe('Nội trú');
    expect(kffwLabel(1)).toBe('Khoa');
    expect(mzzybzLabel(0)).toBe('Chung');
    expect(kffwLabel(0)).toBe('Toàn viện');
  });
});

describe('dot-1674 mzysname nhánh chưa đăng ký', () => {
  it('provenance: SQL 2 nhánh + tiền lệ GetNameByGh(mzys), ghi không đọc mzysname', () => {
    const svc = readRepo(`${INFRA}/OPRegisterDmnService.cs`);
    expect(svc).toContain("mzysname = (select top 1 ryxm from[dbo].[OR_OpStaffRecord] where OrganizeId=@OrganizeId and ssxh = a.ssxh and rylb = '5'"); // dot-1698 loc co so; dot-1707 fix-forward verify dot-1698: SQL that la from[dbo] khong dau cach, assertion cu do exact tu dot-1674
    expect(svc).toContain('"c.mzys"');
    const apply = readRepo(`${INFRA}/OPApplyDmnService.cs`);
    expect(apply).toContain('applyInfo.mzysxm = _SysStaffRepo.GetNameByGh(applyInfo.mzys, orgId);');
    const ctrl = readRepo(`${API}/OpRegisterController.cs`);
    expect(ctrl).toContain('Add(entity.mzys, "5", 1);');
    expect(ctrl).not.toContain('entity.mzysname');
    const fe = read('src/app/ca-mo/dang-ky-sau-mo/Client.tsx');
    expect(fe).toContain("{key:'mzysname',label:'Bác sĩ gây mê'}");
  });

  it('API điền mzysname theo mã như 4 vai trò kia, chỉ khi trống', () => {
    const ctrl = readRepo(`${API}/OpRegisterController.cs`);
    expect(ctrl).toContain(
      'if (!string.IsNullOrWhiteSpace(result.mzys) && string.IsNullOrWhiteSpace(result.mzysname))\n                    result.mzysname = _sysStaff.GetNameByGh(result.mzys, r.OrganizeId);',
    );
  });
});

describe('dot-1674 AnesCode fallback đơn khi chưa xếp lịch', () => {
  it('cùng case ysgh/ysxm/ssbw trong GetArrangeObjByApplyId, chỉ đọc', () => {
    const svc = readRepo(`${INFRA}/OpArrangementDmnService.cs`);
    expect(svc).toContain("case when b.sqzt='1' or b.sqzt is null then a.ysgh else b.ysgh end ysgh");
    expect(svc).toContain("case when b.sqzt='1' or b.sqzt is null then a.AnesCode else b.AnesCode end AnesCode");
    expect(svc).not.toContain('b.AnesCode,oproom,oporder');
    const fe = read('src/app/sap-xep/chi-tiet/Client.tsx');
    expect(fe).toContain("{key:'AnesCode',label:'Phương pháp gây mê',format:(v)=>catalogNameLabel(v,anesOptions)}");
  });
});

describe('dot-1674 dashboard clamp trang + yplx lạ', () => {
  it('clampListPage: vượt cuối kẹp cuối, le/NaN/<=0 về 1, trong khoảng nguyên', () => {
    expect(clampListPage(999, 5)).toBe(5);
    expect(clampListPage(5, 5)).toBe(5);
    expect(clampListPage(3, 5)).toBe(3);
    expect(clampListPage(1, 1)).toBe(1);
    expect(clampListPage(0, 5)).toBe(1);
    expect(clampListPage(-2, 5)).toBe(1);
    expect(clampListPage(1.9, 5)).toBe(1);
    expect(clampListPage(Number.NaN, 5)).toBe(1);
    expect(clampListPage(3, 0)).toBe(1);
    expect(clampListPage(3, Number.NaN)).toBe(1);
  });

  it('wiring page.tsx: effectivePage cho slice/nav/link, yplx chỉ 1/2 đã parse', () => {
    const page = read('src/app/page.tsx');
    expect(page).toContain('const effectivePage = clampListPage(page, totalPages);');
    expect(page).toContain('filtered.slice((effectivePage - 1) * rowsPerPage, effectivePage * rowsPerPage)');
    expect(page).toContain('Trang {formatNumber(effectivePage)} trên {formatNumber(totalPages)}');
    expect(page).toContain('page=${effectivePage - 1}');
    expect(page).toContain('page=${effectivePage + 1}');
    expect(page).toContain("defaultValue={yplx ? String(yplx) : ''}");
    expect(page).not.toContain("defaultValue={sp.yplx ?? ''}");
  });
});

describe('dot-1674 fix-forward drift verify-1667', () => {
  it('dot1606/dot1615 khóa cột yplx/zt mới, không còn chuỗi đã xóa', () => {
    for (const rel of [
      'tests/unit/dot1606-or-residual.test.ts',
      'tests/unit/dot1615-or-residual.test.ts',
    ]) {
      const t = read(rel);
      expect(t).toContain(
        `expect(page).toContain("{ key: 'yplx', header: 'Loại', render: (r) => drugUsageYplxCellText(r.yplx) }");`,
      );
      expect(t).toContain(
        `expect(page).toContain("{ key: 'zt', header: 'Hiệu lực', render: (r) => drugUsageZtCellText(r.zt) }");`,
      );
      expect(t).not.toContain('`Loại ${plainCellText(r.yplx)}`');
      expect(t).not.toContain('`Hiệu lực ${plainCellText(r.zt)}`');
    }
    const page = read('src/app/page.tsx');
    expect(page).toContain("{ key: 'yplx', header: 'Loại', render: (r) => drugUsageYplxCellText(r.yplx) }");
    expect(page).toContain("{ key: 'zt', header: 'Hiệu lực', render: (r) => drugUsageZtCellText(r.zt) }");
  });
});
