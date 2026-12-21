import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const read = (p: string) => readFileSync(join(apps, p), 'utf8');

describe('dot-322 ngày/tiền/trạng thái', () => {
  it('câu chữ hiển thị không còn tên trường trạng thái thô zybz', () => {
    const files = [
      'web-sett/src/app/danh-sach-ra-vien/page.tsx',
      'web-sett/src/app/nhap-vien/page.tsx',
      'web-sett/src/components/AdminOpsDashboard.tsx',
      'web-sett/src/components/DischargeList.tsx',
      'web-sett/src/components/OpsDashboard.tsx',
      'web-sett/src/lib/in-hos-list.ts',
      'web-cis/src/components/RoundingList.tsx',
      'web-cis/src/lib/rounding-list.ts',
    ];
    for (const f of files) {
      const s = read(f);
      const code = s.split('\n').filter((l) => !/^\s*(\*|\/\/)/.test(l)).join('\n');
      expect(code, f).not.toContain('mã zybz');
      expect(code, f).not.toContain('Mã zybz');
      // zybz= chỉ được ở comment/logic lọc, không trong chuỗi hiển thị đã sửa:
      for (const line of s.split('\n')) {
        if (line.includes('zybz=')) {
          expect(line.trimStart(), `${f} :: ${line}`).toMatch(/^(\*|\/\/)/);
        }
      }
    }
    // dot-1985: zybz đã trim/chuẩn hóa vào biến zybz trước khi hiện mã.
    expect(read('web-sett/src/lib/in-hos-list.ts')).toContain('Đang nằm (mã ${zybz})');
  });

  it('PDS cột trạng thái zt có nhãn tiếng Việt, lịch bác sĩ ngày dd/MM/yyyy', () => {
    const stock = read('web-pds/src/components/StockSearch.tsx');
    expect(stock).toContain("r.zt === '1' ? 'Đang dùng' : r.zt === '0' ? 'Ngừng dùng'");
    expect(stock).not.toContain('render: (r) => r.zt');
    const dept = read('web-pds/src/components/PharmacyDeptSearch.tsx');
    // dot-2140: zt tho da qua identityText (trim + sai kieu thanh rong)
    // truoc khi so '1'/'0', ma la hien 'Trang thai <ma>' — khoa ban that.
    expect(dept).toContain("const zt = identityText(r.zt); return zt === '1' ? 'Đang dùng' : zt === '0' ? 'Ngừng dùng'");
    const sched = read('web-sett/src/components/DoctorSchedule.tsx');
    // dot-1963: searched doc tu applied snapshot f thay filters hien tai.
    expect(sched).toContain('formatCellValue(f.ksrq)');
    expect(sched).toContain('formatCellValue(f.jsrq)');
    expect(sched).not.toContain('${f.ksrq} → ${f.jsrq}');
  });
});
