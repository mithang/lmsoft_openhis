import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dedupeFormulationsByJxCode } from '@/lib/drug-usage-dict';
import { sortDepartments } from '@/lib/catalog';
import { groupDeptWaiting } from '@/lib/dept-waiting';
import { buildQueueTicket } from '@/lib/kiosk';
import { isDischarged } from '@/lib/ops-dashboard';

/**
 * dot-1956 Sett residual (stacked dot-1943 ee0cb4fae, base V2.2
 * 544f734ca). Verify dot-1943 PASS tinh, khong fix-forward (xuat
 * hien truoc commit, da doc).
 * Ra residual race/dedupe/sort/render tho con lai sau dot-1943
 * (moi finally/catch seq-guard, validate-submit, selected-vs-
 * options, pagination, AppTable getRowKey, join/slice/mask,
 * countBy/displayIdentityValue upstream asString/label trim,
 * appointmentKeyOf/visitKeyOf nokey gop dong thieu khoa — cham
 * dem, quyet rieng nhu dedupeRows). Chi 1 noi chung minh duoc
 * upstream chua guard:
 * PatientLookup.onSubmit nhanh ma rong la anh em duy nhat thieu
 * mau dot-1692 (++seqRef + tat loading) co o BillUnpaidLookup/
 * DoctorSchedule/InHosSummary/KioskLookup/RecordSummary/
 * UpcomingAppointments/VisitTimeline/ItemizedStatement: tra
 * cuu/chi tiet dang chay (seq dung chung dot-1675) ma xoa ma
 * roi Enter thi loi nhap ma bi ban cu ghi de setSections/
 * setSearchedCode + recordRecentLookup ghi lich su BN cu, va
 * loading/detailLoading chi tat khi ban cu xong. Sua dung mau
 * BillUnpaidLookup (seq dung chung tra+chi tiet): ++seqRef,
 * setLoading(false), setDetailLoading(false) truoc setError.
 * Khong sua: dedupeRows/appointmentKeyOf/visitKeyOf nokey
 * (cham dem — quyet rieng), dynamicColumnKeys variant,
 * bffErrorText/bffNoteText (quyet rieng), CSV tho Excel,
 * formatCellValue i18n, svcOrganizeId, money/BHYT/select-*,
 * feeGroups tong tien, countBy/displayIdentityValue (upstream
 * da trim), clear-recent khi dang tra (ban tra xong sau clear
 * ghi lai dung thu tu thoi gian).
 * Giu yplx loc local dot-1895, isDischarged dot-1888/1901,
 * phieu dot-1930, sort/earliest dot-1935, OpsDashboard race +
 * dedupe jxCode trim dot-1943.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1956 PatientLookup validate rong huy seq', () => {
  it('nhanh rong: ++seqRef + tat ca hai loading truoc setError, thu tu literal', () => {
    const s = src('src/components/PatientLookup.tsx');
    const start = s.indexOf('async function onSubmit');
    expect(start).toBeGreaterThan(-1);
    const block = s.slice(start, s.indexOf('await runLookup(c);', start));
    const iSeq = block.indexOf('++seqRef.current;');
    const iLoad = block.indexOf('setLoading(false);');
    const iDetail = block.indexOf('setDetailLoading(false);');
    const iErr = block.indexOf("setError('Nhập mã thẻ, số khám bệnh hoặc số nhập viện để tra cứu.');");
    expect(iSeq).toBeGreaterThan(-1);
    expect(iSeq).toBeLessThan(iLoad);
    expect(iLoad).toBeLessThan(iDetail);
    expect(iDetail).toBeLessThan(iErr);
    // Ban cu xong sau do bi guard seq chan setSections/ghi lich su.
    expect(s).toContain('if (seq !== seqRef.current) return;');
    expect(s).toContain('recordRecentLookup({');
  });

  it('giu khoa dot-1895/1901/1930/1935/1943', () => {
    expect(src('src/app/page.tsx')).toContain('filterDrugUsage(drugs, q, yplxFilter)');
    expect(isDischarged(' 3 ' as never)).toBe(true);
    expect(buildQueueTicket({ queno: 3, ksmc: ' Khoa Noi ', ysxm: null, ghsj: null, code: '10000' }).ksmc).toBe('Khoa Noi');
    expect(sortDepartments([{ code: ' KS02 ', name: 'B' }, { code: 'KS01', name: 'A' }] as never[]).map((d) => d.code)).toEqual(['KS01', ' KS02 ']);
    expect(groupDeptWaiting([{ ksmc: 'Khoa Noi', ghsj: ' 2024-10-12 17:08:11 ' }] as never[])[0]?.earliestGhsj).toBe('2024-10-12 17:08:11');
    const out = dedupeFormulationsByJxCode([{ jxCode: ' 34 ' }, { jxCode: '34' }] as never[]);
    expect(out.map((r) => r.jxCode)).toEqual(['34']);
    const ops = src('src/components/OpsDashboard.tsx');
    expect(ops.indexOf('const regJson')).toBeLessThan(ops.indexOf('setOpdRows(loadedOpd);'));
  });
});
