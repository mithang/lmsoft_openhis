import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { bffCount, bffErrorText, bffNoteText } from '@/lib/bff-envelope';
import {
  activeDepartments,
  buildAdminKpis,
  buildDeptWidgets,
  isActiveDept,
  longestWaitingPatient,
  sharedAreas,
  sumRegRecordFees,
} from '@/lib/admin-ops-dashboard';
import { buildCallAnnouncement, pickVietnameseVoice, pushRecentCall } from '@/lib/call-number';
import { deskDeptOptions, feesLabel, groupDeskByDept, summarizeDesk, unpaidLabel } from '@/lib/cashier-desk';
import {
  contactIdentityFromEntry,
  contactIdentityFromRow,
  formatAddress,
  hasCjk,
  hasContactIdentityData,
  hasContactInfoData,
  hasContactPersonData,
  newestEntryWithContactIdentity,
} from '@/lib/contact-identity';
import {
  buildCsvDocument,
  billItemsToSection,
  csvFileName,
  csvLine,
  genericRowsToSection,
  opsDashboardToSections,
  queueRowsToSection,
  shouldEnableCsvExport,
} from '@/lib/csv-export';
import { filterQueueRowsByDept, groupDeptWaiting } from '@/lib/dept-waiting';
import { dischargeSummaryUrl } from '@/lib/discharge-list';
import { distinctDoctors, filterQueueRowsByDoctor } from '@/lib/doctor-queue';
import { dynamicColumnKeys, isDeniedDynamicColumn, stripDeniedDynamicColumns } from '@/lib/dynamic-columns';
import { inHosStatusText } from '@/lib/in-hos-list';
import { mergeInHosSummary, summaryMissingLabels } from '@/lib/in-hos-summary';
import { buildVisitChoices, registrationRowsForMzh } from '@/lib/kiosk-derive';
import { countBy, parseSettDateTime, summarizeInHos, summarizeOpd } from '@/lib/ops-dashboard';
import { dedupeRows, normalizeLookupCode, orderNoOf, sqdhOf } from '@/lib/patient-lookup';
import {
  distinctRegistrationMzhs,
  feeByMzh,
  groupByPaymentObject,
  regRecordCallsForMzhs,
} from '@/lib/payment-object-groups';
import { compareQueueByGhsj, compareQueueByQueno, filterQueueRows, groupQueueByDept, sortQueueRows } from '@/lib/queue-board';
import { buildRecordSummary, identityFromRows, sumVisitFees } from '@/lib/record-summary';
import { todayStrVn } from '@/lib/shift-handover';
import { daysUntil, partitionAppointments, upcomingMissingLabels } from '@/lib/upcoming-appointments';
import {
  compareVisits,
  distinctMzhs,
  mergeVisitTimeline,
  parseVisitDate,
  toggleCompareSelection,
  visitMissingLabels,
  visitTotalFee,
} from '@/lib/visit-timeline';

/**
 * dot-1602 Sett residual (stacked dot-1590 8b0a0e297): residual ghi trong
 * report dot-1590 — AdminOps/Ops `.trim()` + render typed thô, QueueBoard
 * brxm, cộng lớp cùng họ còn sót: envelope BFF error/note/data/total cast
 * thẳng, entry null/hỏng trong mảng lib normalize/CSV. Fail-closed, giữ
 * chuỗi thật/số hữu hạn/0 thật. Không Shell/HO71/money-write.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const bad = [null, undefined, '', '   ', true, false, {}, [], ['A'], Number.NaN, Number.POSITIVE_INFINITY];

describe('dot-1602 bff-envelope gốc', () => {
  it('error/note chỉ chuỗi có nội dung; count chỉ nguyên không âm, 0 thật giữ', () => {
    expect(bffErrorText('Lỗi thật', 'fallback')).toBe('Lỗi thật');
    expect(bffNoteText(' Ghi chú ')).toBe(' Ghi chú ');
    for (const v of bad) {
      expect(bffErrorText(v, 'fallback')).toBe('fallback');
      expect(bffNoteText(v)).toBeNull();
    }
    expect(bffCount(0, 9)).toBe(0);
    expect(bffCount(12, 9)).toBe(12);
    for (const v of [...bad, -1, 1.5, '12']) expect(bffCount(v, 9)).toBe(9);
  });
});

describe('dot-1602 ops/admin dashboard lib', () => {
  it('countBy/parse/summarize bỏ entry hỏng, label lạ -> Chưa rõ, ghsj object không crash', () => {
    expect(countBy([null, { k: 'Khoa Noi' }, { k: {} }] as never, (r: { k: unknown }) => r.k as string)).toEqual([
      { label: 'Chưa rõ', count: 1 },
      { label: 'Khoa Noi', count: 1 },
    ]);
    for (const v of bad) expect(parseSettDateTime(v as never)).toBeNull();
    const opd = summarizeOpd([null, { mzh: '1', ksmc: {}, ghsj: {} }, { mzh: '2', ksmc: 'Khoa Noi', ghsj: '2024-10-12 17:08:11' }] as never);
    expect(opd.total).toBe(2);
    expect(opd.unknownTimeCount).toBe(1);
    expect(opd.byDept).toContainEqual({ label: 'Chưa phân khoa', count: 1 });
    const inh = summarizeInHos([null, { zyh: '01000', zybz: '3', zyts: Number.POSITIVE_INFINITY }] as never);
    expect(inh).toMatchObject({ total: 1, discharged: 1, currentlyIn: 0 });
    expect(summarizeOpd(null as never).total).toBe(0);
    expect(summarizeInHos(undefined as never).total).toBe(0);
  });

  it('isActiveDept zt mảng không thành khoa thật; widgets/KPI/fees/longest bỏ entry hỏng', () => {
    expect(isActiveDept({ code: 'KS01', name: 'Khoa Noi', zt: ['1'] as never })).toBe(false);
    expect(isActiveDept({ code: 'KS01', name: 'Khoa Noi', zt: 1 })).toBe(true);
    expect(isActiveDept({ code: 'KS01', name: 'Khoa Noi', zt: ' 1 ' })).toBe(true);
    expect(isActiveDept(null as never)).toBe(false);
    expect(activeDepartments([null, { code: 'KS01', name: 'Khoa Noi', zt: '1' }] as never)).toHaveLength(1);
    const w = buildDeptWidgets({
      opdRows: [null, { ksmc: {} }, { ksmc: 'Khoa Noi' }] as never,
      inHosRows: [null, { bqmc: {} }] as never,
      departments: [{ code: 'KS01', name: 'Khoa Noi', zt: '1' }],
      areas: [null] as never,
      relations: [null] as never,
    });
    expect(w.unassignedWaiting).toBe(1);
    expect(w.unassignedWaitingLabels).toEqual(['Chưa phân khoa']);
    expect(w.unassignedInHos).toBe(1);
    expect(w.widgets[0]).toMatchObject({ code: 'KS01', waiting: 1 });
    expect(sharedAreas({ areas: null, relations: null, departments: null } as never)).toEqual([]);
    expect(sumRegRecordFees([null, { ghf: 0, zlf: 15 }] as never)).toEqual({ visits: 1, totalFee: 15 });
    expect(longestWaitingPatient([{ ghsj: {} }, { mzh: '2', ghsj: '2024-10-12 17:08:11' }] as never)?.mzh).toBe('2');
    const k = buildAdminKpis({
      opdRows: [null, {}] as never,
      inHosRows: [null, { zybz: '3' }] as never,
      regRecordRows: [null, { ghf: 5, zlf: 0 }] as never,
      drugUsageCount: Number.POSITIVE_INFINITY,
      drugFormulationCount: -1,
      departments: [{ code: 'KS01', name: 'Khoa Noi', zt: ['1'] as never }],
    });
    expect(k).toMatchObject({ waiting: 1, inHosTotal: 1, discharged: 1, regVisits: 1, drugUsageCount: 0, drugFormulationCount: 0, deptCount: 0 });
  });
});

describe('dot-1602 payment/queue/dept/doctor/cashier/call lib', () => {
  it('payment bỏ entry hỏng, mzh object không gọi BFF giả', () => {
    expect(feeByMzh([null, { mzh: '1', ghf: 0, zlf: 15 }] as never).totalByMzh.get('1')).toBe(15);
    expect(groupByPaymentObject([null, { mzh: '1', brxzmc: {} }] as never, [null] as never)).toEqual([
      { label: 'Chưa rõ đối tượng', count: 1, totalFee: 0, feeCases: 0, avgFee: null },
    ]);
    expect(distinctRegistrationMzhs([null, { mzh: ' 1 ' }, { mzh: {} }] as never)).toEqual(['1']);
    expect(regRecordCallsForMzhs([null, {}, ' 1 '] as never)).toHaveLength(1);
    expect(regRecordCallsForMzhs(null as never)).toEqual([]);
  });

  it('queue/dept/doctor bỏ entry hỏng, comparator null không crash', () => {
    const rows = [null, { mzh: '1', brxm: 'A Binh', ksmc: 'Khoa Noi', ysxm: 'BS A', queno: 0 }, { mzh: '2', queno: Number.NaN }] as never;
    expect(filterQueueRows(rows, '')).toHaveLength(2);
    expect(groupQueueByDept(rows).flatMap((g) => g.rows)).toHaveLength(2);
    expect(sortQueueRows(rows, 'ghsj')).toHaveLength(2);
    expect(compareQueueByQueno(null as never, { queno: 0 })).toBeGreaterThan(0);
    expect(compareQueueByGhsj(null as never, null as never)).toBe(0);
    expect(filterQueueRowsByDept(rows, '')).toHaveLength(2);
    expect(groupDeptWaiting(rows).reduce((n, g) => n + g.waitingCount, 0)).toBe(2);
    expect(distinctDoctors(rows)).toContain('BS A');
    expect(filterQueueRowsByDoctor(rows, '')).toHaveLength(2);
  });

  it('cashier/call: count Infinity không thành đơn giả, max/entry hỏng fail-closed', () => {
    const row = { mzh: '1', ksmc: 'Khoa Noi', queno: 0, ghf: 0, zlf: 15, feesKnown: true, unpaidStatus: 'unpaid', unpaidCount: 2, unpaidTotal: 35.5 };
    expect(summarizeDesk([null, row] as never)).toMatchObject({ total: 1, unpaidCases: 1 });
    expect(feesLabel(row as never)).toBe('Phí khám 0,00 ₫ · Phí điều trị 15,00 ₫');
    expect(feesLabel({ ...row, feesKnown: 'false' } as never)).toBe('Chưa có dữ liệu phí');
    expect(feesLabel(null as never)).toBe('Chưa có dữ liệu phí');
    expect(unpaidLabel(row as never)).toContain('Còn 2 đơn');
    expect(unpaidLabel({ ...row, unpaidCount: Number.POSITIVE_INFINITY } as never)).toBe('Chưa rõ — lỗi tra cứu');
    expect(unpaidLabel({ ...row, unpaidCount: 1.5 } as never)).toBe('Chưa rõ — lỗi tra cứu');
    expect(groupDeskByDept([null, row] as never)[0].rows).toHaveLength(1);
    expect(deskDeptOptions([null, row] as never)).toEqual([{ dept: 'Khoa Noi', count: 1 }]);
    expect(buildCallAnnouncement(null as never)).toBe('Mời bệnh nhân vào phòng khám');
    expect(buildCallAnnouncement({ queno: 0, brxm: 'A Binh', ksmc: 'Khoa Noi' })).toContain('Mời số 0');
    expect(pickVietnameseVoice([null, { lang: 'vi-VN', name: 'An' }] as never)?.name).toBe('An');
    expect(pickVietnameseVoice(null as never)).toBeNull();
    const entry = { key: 'k1', queno: 1, brxm: 'A', ksmc: null, calledAt: '10:00' };
    expect(pushRecentCall([null, entry] as never, { ...entry, key: 'k2' }, Number.NaN)).toHaveLength(2);
    expect(pushRecentCall([entry], null as never, -1)).toEqual([entry]);
  });
});

describe('dot-1602 normalize lib entry hỏng', () => {
  it('patient-lookup/visit/record/upcoming/in-hos/contact không crash, không tạo entry giả', () => {
    expect(normalizeLookupCode({} as never)).toBe('');
    expect(dedupeRows([null, 'x', { a: 1 }, { a: 1 }] as never)).toEqual([{ a: 1 }]);
    expect(orderNoOf(null as never)).toBeNull();
    expect(sqdhOf([] as never)).toBeNull();
    expect(mergeVisitTimeline([null] as never, [null] as never)).toEqual([]);
    expect(buildVisitChoices([null] as never, [null] as never)).toEqual([]);
    expect(distinctMzhs([null, { mzh: '1' }] as never)).toEqual(['1']);
    for (const v of bad) expect(parseVisitDate(v as never)).toBeNull();
    expect(visitMissingLabels(null as never)).toContain('khoa');
    expect(visitTotalFee(null as never)).toBeNull();
    expect(compareVisits(null as never, null as never).every((f) => !f.different)).toBe(true);
    expect(toggleCompareSelection([null, 'a'] as never, {} as never)).toEqual(['a']);
    expect(identityFromRows([null] as never, [null] as never)).toBeNull();
    expect(sumVisitFees([null] as never)).toBeNull();
    const summary = buildRecordSummary({ regRecords: [null], registrations: [null], inHosPatients: [null], unpaidBills: [null], lisReports: [null] } as never);
    expect(summary).toMatchObject({ identity: null, totalVisitCount: 0, inHos: null, unpaidBillCount: 0, lisReportCount: 0, hasData: false });
    const part = partitionAppointments([null, { mzh: '1', ghsj: '2999-01-01 00:00:00' }] as never, 0);
    expect(part.upcoming).toHaveLength(1);
    expect(part.unknown).toHaveLength(0);
    expect(daysUntil(Number.POSITIVE_INFINITY, 0)).toBe(0);
    expect(upcomingMissingLabels(null as never)).toContain('khoa');
    expect(mergeInHosSummary([null] as never)).toBeNull();
    expect(summaryMissingLabels(null as never)).toContain('khu');
    expect(contactIdentityFromRow(null as never).zjh).toBeNull();
    expect(contactIdentityFromEntry({ zjh: {}, contPerName: '  ' } as never)).toMatchObject({ zjh: null, contPerName: null });
    expect(hasCjk({} as never)).toBe(false);
    expect(formatAddress(null as never)).toBeNull();
    expect(hasContactIdentityData(null as never)).toBe(false);
    expect(hasContactPersonData(null as never)).toBe(false);
    expect(hasContactInfoData(null as never)).toBe(false);
    expect(newestEntryWithContactIdentity([null] as never)).toBeNull();
    expect(registrationRowsForMzh([null, { mzh: '1' }] as never, {} as never)).toEqual([]);
    expect(registrationRowsForMzh([null, { mzh: '1' }] as never, '1')).toHaveLength(1);
  });

  it('discharge/in-hos/shift: mã object không vào URL/nhãn, ngày hỏng không crash', () => {
    expect(dischargeSummaryUrl({ zyh: {}, kh: ' 10000 ' } as never)).toBe('/tom-tat-nam-vien?code=10000');
    expect(dischargeSummaryUrl(null as never)).toBe('/tom-tat-nam-vien');
    expect(inHosStatusText({ zybz: {} } as never)).toBe('Đang nằm');
    expect(inHosStatusText({ zybz: ' 3 ' } as never)).toBe('Đã xuất viện (mã 3)');
    expect(todayStrVn(new Date(Number.NaN))).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('dot-1602 dynamic-columns/CSV entry hỏng', () => {
  it('cột động/CSV bỏ entry hỏng, giữ số thô thật, title/presId object không [object Object]', () => {
    expect(dynamicColumnKeys([null, { mzh: '1', CardNo: 'x' }] as never)).toEqual(['mzh']);
    expect(isDeniedDynamicColumn({} as never)).toBe(false);
    expect(stripDeniedDynamicColumns({ mzh: '1', CardNo: 'x' }, {} as never)).toEqual({ mzh: '1' });
    expect(csvLine(null as never)).toBe('');
    expect(buildCsvDocument({ source: {}, sections: [null, { title: {}, headers: ['A'], rows: [[0], 'x'] }] } as never)).toContain('# Dữ liệu');
    expect(csvFileName({} as never, new Date(Number.NaN))).toMatch(/^sett_\d{4}-\d{2}-\d{2}_\d{4}\.csv$/);
    expect(shouldEnableCsvExport(null as never)).toBe(false);
    expect(queueRowsToSection([null, { queno: 0, brxm: 'A Binh' }] as never).rows).toEqual([[0, 'A Binh', '', '', '', '', '', '', '']]);
    expect(opsDashboardToSections([null] as never, [null] as never).every((s) => s.rows.length === 0)).toBe(true);
    expect(billItemsToSection([null] as never, {} as never).title).toContain('đơn —');
    const generic = genericRowsToSection({} as never, [null, { mzh: '1', CardNo: 'x' }] as never);
    expect(generic.title).toBe('Dữ liệu');
    expect(generic.rows).toHaveLength(1);
  });
});

describe('dot-1602 component source-assert', () => {
  it('error/note BFF qua helper gốc, data mảng + total/pagination fail-closed', () => {
    const files = [
      'DeptWaitingBoard', 'DischargeList', 'InHosList', 'AdminOpsDashboard', 'BillUnpaidLookup',
      'CashierDesk', 'ChargeItemCatalog', 'DepartmentCatalog', 'DoctorSchedule', 'InHosSummary',
      'ItemizedStatement', 'LisReportSearch', 'OpsDashboard', 'OrderSearch', 'PatientLookup',
      'QueueBoard', 'RecordSummary', 'ShiftHandoverBoard', 'UpcomingAppointments', 'VisitTimeline',
    ];
    for (const name of files) {
      const s = src(`src/components/${name}.tsx`);
      expect(s, name).toContain('bff-envelope');
      // dot-1985: cấm raw envelope error/note ?? fallback; note đã qua
      // bffNoteText (string|null, vd sections.*.note ?? empty) là hợp lệ.
      expect(s, name).not.toMatch(/\b(json|data|payload|envelope)\??\.(error|note) \?\?/);
      expect(s, name).not.toMatch(/\.error \?\?/);
    }
    for (const name of ['BillUnpaidLookup', 'ItemizedStatement', 'LisReportSearch', 'OrderSearch', 'DoctorSchedule']) {
      expect(src(`src/components/${name}.tsx`), name).toContain('!Array.isArray(json.data)');
    }
    // dot-1801 fix-forward dot-1796: pagination qua bffObject.
    expect(src('src/components/QueueBoard.tsx')).toContain('bffCount(bffObject(data.pagination)?.records, list.length)');
    expect(src('src/components/CashierDesk.tsx')).toContain('bffCount(json.data.total, rows.length)');
    expect(src('src/components/ChargeItemCatalog.tsx')).toContain('bffCount(json.totalPages, 1)');
    // dot-1754 fix-forward tiền lệ dot-1637: literal theo source hiện tại
    // (obj.total), không nới logic/assert khác.
    expect(src('src/components/AdminOpsDashboard.tsx')).toContain('Number.isInteger(obj.total)');
  });

  it('render typed thô Admin/Ops/Queue/Cashier/chon-co-so qua formatTextValue/label', () => {
    const queue = src('src/components/QueueBoard.tsx');
    expect(queue).toContain('formatTextValue(r.brxm)');
    expect(queue).not.toContain("r.brxm ?? '—'");
    expect(queue).not.toContain('`BS ${r.ysxm}`');
    const cashier = src('src/components/CashierDesk.tsx');
    expect(cashier).toContain('formatTextValue(r.brxm)');
    expect(cashier).toContain("typeof r.mzh === 'string'");
    const ops = src('src/components/OpsDashboard.tsx');
    expect(ops).toContain('formatTextValue(r.brxm)');
    expect(ops).toContain('formatCountValue(r.zyts)');
    expect(ops).not.toContain("r.xm ?? '—'");
    const admin = src('src/components/AdminOpsDashboard.tsx');
    expect(admin).toContain('formatTextValue(longest.brxm)');
    expect(admin).toContain('deptLabel(longest.ksmc)');
    expect(src('src/app/chon-co-so/page.tsx')).toContain('formatTextValue(org?.name)');
  });
});
