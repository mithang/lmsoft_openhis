import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const apps = join(process.cwd(), '..');
const read = (p: string) => readFileSync(join(apps, p), 'utf8');

describe('dot-410 ngày/tiền/trạng thái', () => {
  it('chi tiết thuốc/hạng mục qua formatCellValue theo khóa tiền/trạng thái', () => {
    for (const p of [
      'web-base-hosp/src/components/MedicineDetail.tsx',
      'web-pds/src/components/MedicineDetail.tsx',
    ]) {
      const s = read(p);
      expect(s).toContain("field('Giá bán lẻ', row.lsj, 'medicine-detail-lsj', 'lsj')");
      expect(s).toContain("field('Giá bán buôn', row.pfj, 'medicine-detail-pfj', 'pfj')");
      expect(s).toContain("field('Trạng thái', row.zt, 'medicine-detail-zt', 'zt')");
      expect(s).not.toContain('return String(v);');
    }
    expect(read('web-base-hosp/src/components/ChargeItemDetail.tsx')).toContain(
      "field('Đơn giá', row.dj, 'charge-item-detail-dj', 'dj')",
    );
    expect(read('web-base-hosp/src/components/MedicineSearch.tsx')).toContain("cell(row.lsj, 'lsj')");
    expect(read('web-pds/src/components/MedicineSearch.tsx')).toContain("cell(row.lsj, 'lsj')");
    expect(read('web-base-hosp/src/components/ChargeItemSearch.tsx')).toContain("cell(row.dj, 'dj')");
    expect(read('web-base-hosp/src/components/MaterialSearch.tsx')).toContain("cell(row.dj, 'dj')");
    expect(read('web-or/src/components/ChargeItemSearch.tsx')).toContain("cell(row.price, 'price')");
  });

  it('từ điển/thông báo Base HOSP + chi tiết Base Web + ngày CIS qua formatCellValue', () => {
    expect(read('web-base-hosp/src/lib/sys-dictionary.ts')).toContain('return formatCellValue(v, key);');
    expect(read('web-base-hosp/src/components/SysDictionary.tsx')).toContain("cellText(row.zt, 'zt')");
    expect(read('web-base-hosp/src/components/NoticeCenter.tsx')).toContain(
      "cellText(n.CreateTime, 'CreateTime')",
    );
    // dot-2141: dot-2054 guard bool/số/chuỗi trước formatCellValue theo
    // khóa (object/rác -> '—'), không còn return trần một dòng.
    const detail = read('web-base-web/src/components/DetailGroups.tsx');
    expect(detail).toContain('return Number.isFinite(v) ? formatCellValue(v, key) :');
    expect(detail).toContain('return formatCellValue(t, key);');
    const med = read('web-base-web/src/app/danh-muc-thuoc/[ypCode]/page.tsx');
    expect(med).toContain("fmtDetail(row.zt, 'zt')");
    expect(med).toContain("fmtDetail(row.lsj, 'lsj')");
    expect(med).toContain("fmtDetail(row.pfj, 'pfj')");
    expect(read('web-base-web/src/app/danh-muc-thu-phi/[sfxmCode]/page.tsx')).toContain(
      "fmtDetail(row.dj, 'dj')",
    );
    expect(read('web-cis/src/components/PatientRecord360Search.tsx')).toContain(
      "banner.date, undefined, 'date'",
    );
  });

  it('không còn nhãn kỹ thuật zfxz/zfbl trên lưới hạng mục', () => {
    for (const p of [
      'web-base-hosp/src/components/ChargeItemSearch.tsx',
      'web-base-hosp/src/components/MaterialSearch.tsx',
      'web-or/src/components/ChargeItemSearch.tsx',
    ]) {
      const s = read(p);
      expect(s).not.toContain('zfxz={');
      expect(s).toContain('Tỷ lệ tự trả');
    }
  });
});
