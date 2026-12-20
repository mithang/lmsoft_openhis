import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { addMonthsClamped, formatLocalDate } from '@/lib/local-date';

/**
 * dot-1757 (stacked dot-1753): JS month overflow ở 2 ngày bắt đầu lọc
 * mặc định duy nhất trừ tháng trong web-pds. Gốc .NET dùng
 * DateTime.AddMonths (kẹp ngày về cuối tháng đích): ReceiptApproval
 * txtStartDate = AddMonths(-2), ApplyOutStock startTime =
 * AddMonths(-1). FE trước dựng new Date(y, m - k, d): JS tràn sang
 * tháng sau khi ngày vượt cuối tháng đích (31/03 - 1 tháng -> 03/03
 * thay vì 28/02; 31/08 - 2 tháng -> 01/07 thay vì 30/06; 30/04 - 2
 * tháng -> 02/03 thay vì 28/02) nên qsrj/startTime bị đẩy muộn, cắt
 * mất chứng từ/phiếu lĩnh cuối kỳ trước. Fix: addMonthsClamped trong
 * lib/local-date (cạnh formatLocalDate dot-1549), 2 trang dùng helper.
 * jsrj/endTime, filter/endpoint/key giữ nguyên. Không #106/gys/Shell.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const fmt = (d: Date, months: number) => formatLocalDate(addMonthsClamped(d, months));

describe('dot-1757 PDS trừ tháng kẹp cuối tháng như AddMonths gốc', () => {
  it('gốc ReceiptApproval AddMonths(-2) + ApplyOutStock AddMonths(-1)', () => {
    const approval = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/ReceiptApproval.cshtml',
    );
    expect(approval).toContain(
      '@DateTime.Now.AddMonths(-2).ToString("dd/MM/yyyy 00:00:00")',
    );
    const apply = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/BillManage/Views/ApplyBill/ApplyOutStock.cshtml',
    );
    expect(apply).toContain(
      '@DateTime.Now.AddMonths(-1).ToString("dd/MM/yyyy 00:00")',
    );
  });

  it('addMonthsClamped -1 kẹp cuối tháng (don-hang), không tràn JS', () => {
    // JS cũ: new Date(2026, 2 - 1, 31) = 2026-03-03.
    expect(fmt(new Date(2026, 2, 31), -1)).toBe('2026-02-28');
    // Năm nhuận: 31/03/2024 - 1 tháng = 29/02/2024 (JS cũ 02/03).
    expect(fmt(new Date(2024, 2, 31), -1)).toBe('2024-02-29');
    expect(fmt(new Date(2026, 4, 31), -1)).toBe('2026-04-30');
    expect(fmt(new Date(2026, 9, 31), -1)).toBe('2026-09-30');
    // Ngày thường + qua năm giữ nguyên như cũ.
    expect(fmt(new Date(2026, 11, 20), -1)).toBe('2026-11-20');
    expect(fmt(new Date(2026, 0, 31), -1)).toBe('2025-12-31');
  });

  it('addMonthsClamped -2 kẹp cuối tháng (chung-tu), không tràn JS', () => {
    // JS cũ: new Date(2026, 7 - 2, 31) = 2026-07-01.
    expect(fmt(new Date(2026, 7, 31), -2)).toBe('2026-06-30');
    expect(fmt(new Date(2026, 0, 31), -2)).toBe('2025-11-30');
    // 30/04 - 2 tháng: JS cũ 02/03, AddMonths 28/02.
    expect(fmt(new Date(2026, 3, 30), -2)).toBe('2026-02-28');
    expect(fmt(new Date(2026, 3, 29), -2)).toBe('2026-02-28');
    expect(fmt(new Date(2026, 11, 20), -2)).toBe('2026-10-20');
    expect(fmt(new Date(2026, 2, 31), -2)).toBe('2026-01-31');
  });

  it('2 trang dùng helper, bỏ dựng tháng trực tiếp, phần còn lại giữ nguyên', () => {
    const chungTu = readApp('src/app/chung-tu-nhap-xuat/page.tsx');
    expect(chungTu).toContain(
      "import { addMonthsClamped, formatLocalDate } from '@/lib/local-date';",
    );
    expect(chungTu).toContain('const qsrj = formatLocalDate(addMonthsClamped(now, -2));');
    expect(chungTu).not.toContain('now.getMonth() - 2');
    // jsrj ngày mai (dot-1549) + endpoint/listParams giữ nguyên.
    expect(chungTu).toContain(
      'const jsrj = formatLocalDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));',
    );
    expect(chungTu).toContain("listParams: { from: 'approval', qsrj, jsrj }");

    const donHang = readApp('src/app/don-hang/page.tsx');
    expect(donHang).toContain(
      "import { addMonthsClamped, formatLocalDate } from '@/lib/local-date';",
    );
    expect(donHang).toContain(
      'const startTime = formatLocalDate(addMonthsClamped(now, -1));',
    );
    expect(donHang).not.toContain('now.getMonth() - 1');
    expect(donHang).toContain('const endTime = formatLocalDate(now);');
    expect(donHang).toContain(
      "{ name: 'startTime', label: 'Từ ngày', type: 'date', defaultValue: startTime }",
    );
  });
});
