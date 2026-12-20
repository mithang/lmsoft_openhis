import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1819 Sett residual (stacked dot-1810 21808bc91, base V2.2 544f734ca;
 * verify dot-1810 PASS tinh, khong fix-forward bat buoc — steer controller
 * da nhan). Residual cung ho trim-blank dot-1810/1602: 4 form filter
 * (InHosPatientSearch/OrderSearch/RegRecordSearch/LisReportSearch) loc
 * v !== '' nen khoa toan khoang trang van gui lam khoa that (BFF
 * in-hos-patients/orders/reg-record/lis-report deu trim tung field ->
 * orders/reg-record 400 can khoa, con lai thanh filter rong gia) va khoa
 * quanh khoang trang gui nguyen van; ItemizedStatement da loc blank
 * nhung gia tri quanh khoang trang van gui + hien searchedKeys nguyen
 * van; RegistrationSearch gui q nguyen van (BFF registration trim q);
 * QueueBoard/CashierDesk setAppliedKeyword(keyword) chua trim nen tu
 * khoa toan khoang trang thanh thong bao "khong co ca nao khop tu khoa"
 * gia (filterQueueRows/filterDeskRows da trim khi loc) va QueueBoard
 * auto-refresh load(keywordRef.current) gui q trang. Nay trim dong nhat
 * nhu DoctorSchedule/BFF; khoa/tu khoa that, URL, payload khong doi.
 * Residual ghi parent: catalogue select-* denylist, svcOrganizeId,
 * formatCellValue package, hosp-api token/code/msg type.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

const FILTER_FILES: Array<[string, string]> = [
  ['InHosPatientSearch', '/api/sett/in-hos-patients?'],
  ['OrderSearch', '/api/sett/orders?'],
  ['RegRecordSearch', '/api/sett/reg-record?'],
];

describe('dot-1819 form filter trim blank + khoa that trim nhu BFF', () => {
  for (const [name, endpoint] of FILTER_FILES) {
    it(`${name} loc blank va trim gia tri, endpoint giu`, () => {
      const s = src(`src/components/${name}.tsx`);
      expect(s).toContain(".filter(([, v]) => v.trim() !== '')");
      expect(s).toContain('.map(([k, v]) => [k, v.trim()] as const)');
      expect(s).not.toContain("filter(([, v]) => v !== '')");
      expect(s).toContain(endpoint);
    });
  }
  it('LisReportSearch giu loai sqdh, loc blank + trim, endpoint giu', () => {
    const s = src('src/components/LisReportSearch.tsx');
    expect(s).toContain(".filter(([k, v]) => k !== 'sqdh' && v.trim() !== '')");
    expect(s).toContain('.map(([k, v]) => [k, v.trim()] as const)');
    expect(s).not.toContain("k !== 'sqdh' && v !== ''");
    expect(s).toContain('/api/sett/lis-report?');
    // sqdh tra chi tiet dot-1810 giu nguyen.
    expect(s).toContain("return typeof v === 'string' && v.trim() ? v.trim() : null;");
  });
  it('ItemizedStatement keys trim gia tri (searchedKeys/qs sach), endpoint giu', () => {
    const s = src('src/components/ItemizedStatement.tsx');
    expect(s).toContain(".filter(([, v]) => v.trim() !== '')");
    expect(s).toContain('.map(([k, v]) => [k, v.trim()] as const)');
    expect(s).toContain('const qs = new URLSearchParams(keys);');
    expect(s).toContain('/api/sett/orders?');
  });
  it('RegistrationSearch q trim nhu BFF, rows/page giu', () => {
    const s = src('src/components/RegistrationSearch.tsx');
    expect(s).toContain("const qs = new URLSearchParams({ q: keyword.trim(), rows: '10', page: '1' });");
    expect(s).not.toContain('q: keyword,');
    expect(s).toContain('/api/sett/registration?');
  });
});

describe('dot-1819 appliedKeyword trim het thong bao tu khoa gia', () => {
  for (const name of ['QueueBoard', 'CashierDesk']) {
    it(`${name} setAppliedKeyword(keyword.trim()), thong bao rong giu`, () => {
      const s = src(`src/components/${name}.tsx`);
      expect(s).toContain('setAppliedKeyword(keyword.trim());');
      expect(s).not.toContain('setAppliedKeyword(keyword);');
      expect(s).toContain('Không có ca nào khớp từ khóa');
    });
  }
  it('QueueBoard load van trim nhu cu (auto-refresh qua keywordRef sach)', () => {
    const s = src('src/components/QueueBoard.tsx');
    expect(s).toContain('void load(keyword.trim());');
    expect(s).toContain('keywordRef.current = appliedKeyword;');
  });
});

describe('dot-1819 replica filter cu vs moi', () => {
  const oldQs = (filters: Record<string, string>) =>
    Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
  const newQs = (filters: Record<string, string>) =>
    Object.fromEntries(
      Object.entries(filters)
        .filter(([, v]) => v.trim() !== '')
        .map(([k, v]) => [k, v.trim()] as const),
    );
  it('khoa toan khoang trang: cu gui khoa gia, moi bo han', () => {
    expect(oldQs({ kh: '   ', mzh: '' })).toEqual({ kh: '   ' });
    expect(newQs({ kh: '   ', mzh: '' })).toEqual({});
  });
  it('khoa quanh khoang trang: moi trim, khoa that nguyen', () => {
    expect(newQs({ kh: ' 10000 ', mzh: '2410120860003' })).toEqual({
      kh: '10000',
      mzh: '2410120860003',
    });
    expect(newQs({ kh: '', mzh: '' })).toEqual({});
  });
  it('tu khoa trang: applied cu truthy (thong bao gia), moi rong', () => {
    expect(Boolean('   ')).toBe(true);
    expect('   '.trim()).toBe('');
    expect('  A Binh '.trim()).toBe('A Binh');
  });
});
