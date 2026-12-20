import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { filterByDepartmentCode, findUserByAccount } from '@/lib/users';
import { isDischarged } from '@/lib/ops-dashboard';

/**
 * dot-1905 Sett residual (stacked dot-1901 f6df94820, base V2.2
 * 544f734ca). Verify dot-1895 CONDITIONAL PASS: 2 fix-forward cua
 * dot-1888 (assertion stale dot1575 + nhan OpsDashboard zybz so 3)
 * da dong o dot-1901; verify dot-1901 chua co luc commit.
 * Residual that cung lop trim: dong SysUser tho qua schema optStr
 * (khong transform) + toPublicUser (khong trim) nen departmentCode/
 * account dem khoang trang CHAR giu nguyen, trong khi phia client
 * da chuan hoa — dropdown khoa UsersClient lay code qua bffKeyText
 * (trim), route list zod .trim() tham so, link chi tiet dung
 * bffKeyText(account), route detail trim param. BFF so tho
 * toLowerCase (khong trim phia dong) lam chon dung khoa trong
 * dropdown mat dong va mo chi tiet user co that thanh 404 gia.
 * Goc .NET: SysUserVO.DepartmentCode/Account la string
 * (Newtouch.HIS.Base/.../ValueObjects/SysUserVO.cs:16, SysUserEntity)
 * — ma chuoi dem CHAR la runtime that, khong phai so.
 * Rationale trung thuc lop da chuan hoa upstream (khong phai sot):
 * mzzybzLabel so chuoi vi khoa goc byte da duoc DepartmentCatalog
 * doi so->chuoi, hang muc phi qua ChargeItemSchema optStr;
 * zybzLabel nhan entry.zybz qua asString da trim/so->chuoi.
 * Giu dashboard yplx loc local dot-1895 + isDischarged dot-1888/1901.
 * Khong dung svcOrganizeId, money/BHYT, select-*, formatCellValue,
 * hosp-api.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1905 ma khoa/account dong tho dem khoang trang', () => {
  it('filterByDepartmentCode: dong " KS01 " khop code dropdown da trim', () => {
    const rows = [
      { account: '000000', departmentCode: ' KS01 ' },
      { account: 'NV0001', departmentCode: 'KS04' },
      { account: 'NV0002', departmentCode: null },
      { account: 'NV0003', departmentCode: '   ' },
    ];
    expect(filterByDepartmentCode(rows, 'KS01').map((r) => r.account)).toEqual(['000000']);
    expect(filterByDepartmentCode(rows, ' ks04 ').map((r) => r.account)).toEqual(['NV0001']);
    expect(filterByDepartmentCode(rows, 'KS99')).toEqual([]);
    expect(filterByDepartmentCode(rows, '')).toHaveLength(4);
    expect(filterByDepartmentCode(rows, '   ')).toHaveLength(4);
  });

  it('findUserByAccount: account dong " 000000 " khop param da trim, la/blank khong khop', () => {
    const rows = [
      { account: ' 000000 ' },
      { account: 'Nv0001' },
      { account: null },
      { account: '   ' },
    ];
    expect(findUserByAccount(rows, '000000')?.account).toBe(' 000000 ');
    expect(findUserByAccount(rows, ' nv0001 ')?.account).toBe('Nv0001');
    expect(findUserByAccount(rows, 'NV9999')).toBeUndefined();
    expect(findUserByAccount(rows, '')).toBeUndefined();
    expect(findUserByAccount(rows, '   ')).toBeUndefined();
    expect(findUserByAccount(null as never, '000000')).toBeUndefined();
    expect(findUserByAccount([null] as never, '000000')).toBeUndefined();
  });

  it('literal lock: route detail dung helper, khong so tho; yplx/isDischarged giu nguyen', () => {
    const route = src('src/app/api/nguoi-dung/[account]/route.ts');
    expect(route).toContain('findUserByAccount(page.rows, account)');
    expect(route).not.toContain('r.account.toLowerCase() === account.toLowerCase()');
    const users = src('src/lib/users.ts');
    expect(users).toContain('r.departmentCode.trim().toLowerCase() === want');
    expect(users).toContain('r.account.trim().toLowerCase() === want');
    // assertion stale dot1637 da cap nhat theo helper
    expect(src('tests/unit/dot1637-sett-residual.test.ts')).toContain(
      'findUserByAccount(page.rows, account)',
    );
    expect(src('src/app/page.tsx')).toContain('filterDrugUsage(drugs, q, yplxFilter)');
    expect(isDischarged(3)).toBe(true);
    expect(isDischarged(' 3 ')).toBe(true);
    expect(src('src/components/OpsDashboard.tsx')).toContain('isDischarged(r.zybz)');
  });
});
