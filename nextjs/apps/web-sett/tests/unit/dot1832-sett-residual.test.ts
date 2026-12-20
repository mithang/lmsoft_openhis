import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dischargeSummaryUrl, hasDischargeSummaryKey } from '@/lib/discharge-list';

/**
 * dot-1832 Sett residual (stacked dot-1825 2ca34d570, base V2.2
 * 544f734ca; dot-1825-verify-report.md xuat hien truoc commit: PASS
 * tinh, khong fix-forward bat buoc). Residual that cung ho link/nut
 * gia khi thieu khoa
 * (sqdh dot-1810, mzh CashierDesk, entry.mzh Upcoming/Visit):
 * UsersClient account rong/hong (bffKeyText null) van render 2 link
 * /nguoi-dung/ quay ve danh sach + "Xem chi tiet" gia, getRowKey ''
 * trung; Discharge/InHos/Shift dong thieu ca zyh lan kh van link ten
 * sang /tom-tat-nam-vien khong kem ma benh nhan; DrugUsage getRowKey
 * yfCode tho (rong/object/trung o tab xuoi, trung ma o tab nguoc).
 * Nay chi link khi co khoa that, con lai ten/— thuong, rowKey kem
 * index nhu bang jxCode cung file. Khoa/URL that giu nguyen.
 * Residual ghi parent: catalogue select-* denylist, svcOrganizeId
 * fallback (parent quyet), formatCellValue package, hosp-api type.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1832 hasDischargeSummaryKey + URL that giu nguyen', () => {
  const base = { zyh: null, kh: null } as never;
  it('co zyh/kh that (ke ca quanh khoang trang) thi co khoa', () => {
    expect(hasDischargeSummaryKey({ zyh: '01000', kh: null } as never)).toBe(true);
    expect(hasDischargeSummaryKey({ zyh: ' 01000 ', kh: null } as never)).toBe(true);
    expect(hasDischargeSummaryKey({ zyh: null, kh: '10000' } as never)).toBe(true);
    expect(hasDischargeSummaryKey({ zyh: '   ', kh: ' 10000 ' } as never)).toBe(true);
  });
  it('thieu/rong/object ca hai thi khong khoa', () => {
    expect(hasDischargeSummaryKey(base)).toBe(false);
    expect(hasDischargeSummaryKey({ zyh: '   ', kh: '' } as never)).toBe(false);
    expect(hasDischargeSummaryKey({ zyh: {}, kh: [] } as never)).toBe(false);
    expect(hasDischargeSummaryKey(null as never)).toBe(false);
  });
  it('dischargeSummaryUrl giu nguyen moi nhanh cu', () => {
    expect(dischargeSummaryUrl({ zyh: '01000', kh: '10000' } as never)).toBe(
      '/tom-tat-nam-vien?zyh=01000',
    );
    expect(dischargeSummaryUrl({ zyh: null, kh: ' 10000 ' } as never)).toBe(
      '/tom-tat-nam-vien?code=10000',
    );
    expect(dischargeSummaryUrl(base)).toBe('/tom-tat-nam-vien');
  });
});

describe('dot-1832 3 board chi link ten khi co khoa', () => {
  it('Discharge/InHos/Shift guard hasDischargeSummaryKey, span thuong khi thieu', () => {
    for (const f of [
      'src/components/DischargeList.tsx',
      'src/components/InHosList.tsx',
      'src/components/ShiftHandoverBoard.tsx',
    ]) {
      const s = src(f);
      expect(s).toContain('{hasDischargeSummaryKey(e) ? (');
      expect(s).toContain('<span className="font-semibold text-slate-900">{e.xm ?? \'—\'}</span>');
      expect(s).toContain('title="Xem tóm tắt đợt nằm viện"');
    }
    expect(src('src/components/DischargeList.tsx')).toContain('href={dischargeSummaryUrl(e)}');
    expect(src('src/components/InHosList.tsx')).toContain('href={inHosSummaryUrl(e)}');
    expect(src('src/components/ShiftHandoverBoard.tsx')).toContain('href={inHosSummaryUrl(e)}');
    expect(src('src/lib/in-hos-list.ts')).toContain('hasDischargeSummaryKey,');
  });
});

describe('dot-1832 UsersClient het link chi tiet gia', () => {
  const s = src('src/app/nguoi-dung/UsersClient.tsx');
  it('chi link khi account that, href/testid theo account da trim', () => {
    expect(s).toContain('const account = bffKeyText(r.account);');
    expect(s).toContain('href={`/nguoi-dung/${encodeURIComponent(account)}`}');
    expect(s).toContain('data-testid={`nguoi-dung-row-${account}`}');
    expect(s).toContain('Xem chi tiết');
    expect(s).not.toContain("bffKeyText(r.account) ?? ''");
  });
  it('getRowKey khong con chuoi rong trung', () => {
    expect(s).toContain(
      "getRowKey={(row, i) => bffKeyText(row.account) ?? bffKeyText(row.id) ?? `row-${i}`}",
    );
  });
});

describe('dot-1832 DrugUsage rowKey khong rong/trung', () => {
  const s = src('src/components/DrugUsageDictionary.tsx');
  it('tab xuoi bffKeyText + index, tab nguoc yfCode + index', () => {
    expect(s).toContain("getRowKey={(r, i) => `${bffKeyText(r.yfCode) ?? 'row'}-${i}`}");
    expect(s).toContain('getRowKey={(r, i) => `${r.yfCode}-${i}`}');
    expect(s).not.toContain('getRowKey={(r) => r.yfCode}');
    expect(s).toContain("import { bffErrorText, bffKeyText, bffObject, bffObjectRows }");
  });
});
