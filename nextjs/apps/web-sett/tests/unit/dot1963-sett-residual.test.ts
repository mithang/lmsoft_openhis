import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dedupeFormulationsByJxCode } from '@/lib/drug-usage-dict';
import { sortDepartments } from '@/lib/catalog';
import { groupDeptWaiting } from '@/lib/dept-waiting';
import { buildQueueTicket } from '@/lib/kiosk';
import { isDischarged } from '@/lib/ops-dashboard';

/**
 * dot-1963 Sett residual (stacked dot-1956 6b0d30fff, base V2.2
 * 544f734ca). Verify dot-1956 PASS tinh, khong fix-forward (da doc
 * truoc commit).
 * Ra residual race seq/applied/trim-sort-dedupe/nhan raw con lai:
 * - countBy keyFn (dept/doctor/status/ward/paymentObjectLabel),
 *   compareTextOf/displayIdentityValue/formatAddress (entry/identity
 *   qua asString), RecentLookups name (parse/add trim) deu upstream
 *   da trim — khong claim, khong sua.
 * - dedupeRows/appointmentKeyOf/visitKeyOf nokey cham dem, dynamic-
 *   ColumnKeys variant, bffErrorText/bffNoteText, CSV tho,
 *   formatCellValue i18n, svcOrganizeId: quyet rieng/cho parent.
 * Chi 1 noi chung minh duoc: DoctorSchedule la component phan trang
 * duy nhat khong co applied snapshot (ChargeItemCatalog
 * searchedKeyword, DrugUsageDictionary appliedQ, UsersClient
 * appliedKeyword deu co). fetchPage doc thang filters hien tai nen
 * sua khoa/bac si/ngay chua bam Xem roi Trang sau la ap bo loc moi
 * o trang N (bo qua trang 1 bo loc moi, records/totalPages bo loc
 * moi ghep page cu); xoa ngay roi Trang sau bypass validate
 * onSubmit — BFF booking-schedule route da kiem: trim ngay rong
 * thanh undefined roi getBookingSchedule bo paradata ksrq/jsrq
 * (khoang mac dinh phia goc) thay vi bao chon khoang ngay.
 * Sua: appliedFilters chot luc submit (trim tung field nhu route
 * BFF trim param — gia tri that khong doi), fetchPage(p, f) chi
 * doc snapshot, phan trang chi dung appliedFilters, validate ngay
 * trim nhu anh em. Seq guard dot-1692 giu nguyen.
 * Giu 1621/1637/1664/1683/1692/1700/1720/1754/1786/1895/1901 va
 * phieu dot-1930 + sort/earliest dot-1935 + Ops/dedupe dot-1943 +
 * PatientLookup validate dot-1956.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1963 DoctorSchedule applied snapshot phan trang', () => {
  it('fetchPage chi doc snapshot f, khong doc filters hien tai', () => {
    const s = src('src/components/DoctorSchedule.tsx');
    const start = s.indexOf('async function fetchPage');
    expect(start).toBeGreaterThan(-1);
    const block = s.slice(start, s.indexOf('async function onSubmit', start));
    expect(block).toContain(
      'async function fetchPage(p: number, f: { ksrq: string; jsrq: string; ks: string; ysgh: string })',
    );
    expect(block).toContain('ksrq: f.ksrq,');
    expect(block).toContain('jsrq: f.jsrq,');
    expect(block).toContain("if (f.ks) qs.set('ks', f.ks);");
    expect(block).toContain("if (f.ysgh) qs.set('ysgh', f.ysgh);");
    // Code cu doc filters.* trong fetchPage -> do o day.
    expect(block).not.toContain('filters.');
    // Seq guard dot-1692 con nguyen trong fetchPage.
    expect(block).toContain('const seq = ++seqRef.current;');
    expect(block).toContain('if (seq !== seqRef.current) return;');
  });

  it('submit chot applied da trim truoc trang 1; phan trang chi dung applied', () => {
    const s = src('src/components/DoctorSchedule.tsx');
    const start = s.indexOf('async function onSubmit');
    const block = s.slice(start, s.indexOf('const totalPages', start));
    expect(block).toContain('if (!filters.ksrq.trim() || !filters.jsrq.trim())');
    const iApplied = block.indexOf('const applied = {');
    const iSet = block.indexOf('setAppliedFilters(applied);');
    const iFetch = block.indexOf('await fetchPage(1, applied);');
    expect(iApplied).toBeGreaterThan(-1);
    expect(block).toContain('ks: filters.ks.trim(),');
    expect(block).toContain('ysgh: filters.ysgh.trim(),');
    expect(iApplied).toBeLessThan(iSet);
    expect(iSet).toBeLessThan(iFetch);
    // Validate rong van huy seq + tat loading (dot-1692).
    expect(block.indexOf('++seqRef.current;')).toBeLessThan(
      block.indexOf("setError('Chọn khoảng ngày"),
    );
    expect(s).toContain('onClick={() => appliedFilters && fetchPage(page - 1, appliedFilters)}');
    expect(s).toContain('onClick={() => appliedFilters && fetchPage(page + 1, appliedFilters)}');
    expect(s).not.toContain('fetchPage(page - 1)}');
    expect(s).not.toContain('fetchPage(page + 1)}');
  });

  it('giu khoa dot-1895/1901/1930/1935/1943/1956', () => {
    expect(src('src/app/page.tsx')).toContain('filterDrugUsage(drugs, q, yplxFilter)');
    expect(isDischarged(' 3 ' as never)).toBe(true);
    expect(buildQueueTicket({ queno: 3, ksmc: ' Khoa Noi ', ysxm: null, ghsj: null, code: '10000' }).ksmc).toBe('Khoa Noi');
    expect(sortDepartments([{ code: ' KS02 ', name: 'B' }, { code: 'KS01', name: 'A' }] as never[]).map((d) => d.code)).toEqual(['KS01', ' KS02 ']);
    expect(groupDeptWaiting([{ ksmc: 'Khoa Noi', ghsj: ' 2024-10-12 17:08:11 ' }] as never[])[0]?.earliestGhsj).toBe('2024-10-12 17:08:11');
    const out = dedupeFormulationsByJxCode([{ jxCode: ' 34 ' }, { jxCode: '34' }] as never[]);
    expect(out.map((r) => r.jxCode)).toEqual(['34']);
    const patient = src('src/components/PatientLookup.tsx');
    const onSubmit = patient.slice(patient.indexOf('async function onSubmit'));
    expect(onSubmit.indexOf('++seqRef.current;')).toBeLessThan(
      onSubmit.indexOf("setError('Nhập mã thẻ"),
    );
  });
});
