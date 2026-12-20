/**
 * dot-1545 — residual dot-1531: queno ?? '—' còn ở AdminOpsDashboard/
 * OpsDashboard/RecordSummary/VisitTimeline/UpcomingAppointments/
 * RegistrationSearch, và formatStatementValue('') hiện ô trống.
 * queno gốc short?/int? nullable (CIS RegisteredInfoRespVO/TreatEntityDTO,
 * proc usp_interface_OutPatientRegistrationQuery, typed number|null ở
 * ops-dashboard/visit-timeline/upcoming-appointments/RegistrationSearch;
 * asNumber của timeline/upcoming chỉ chặn NaN nên Infinity còn lọt tới
 * component). Qua formatCountValue dot-1523: 0 thật giữ 0, null/rỗng/
 * chữ/object/bool/NaN/Infinity -> '—' fail-closed, không hiện thô.
 * Cột động key lạ KHÔNG đoán là count/tiền: chuỗi có nội dung giữ nguyên
 * thô (kể cả "0"/mã số), chỉ rỗng/toàn khoảng trắng -> '—' như
 * formatCellValue parity. CSV giữ số thô/null rỗng cho Excel.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatCountValue } from '@/lib/booking-esb';
import { opsDashboardToSections, queueRowsToSection, visitTimelineToSection } from '@/lib/csv-export';
import { formatStatementValue } from '@/lib/itemized-statement';

const src = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');
const BAD = ['', '   ', null, undefined, 'không phải số', NaN, Infinity, -Infinity, 'Infinity', {}, [], true, false];

describe('dot-1545 queno residual + formatStatementValue rỗng', () => {
  it('queno rỗng/chữ/object/bool/NaN/Infinity -> —, 0 thật giữ 0', () => {
    for (const v of BAD) expect(formatCountValue(v)).toBe('—');
    expect(formatCountValue(0)).toBe('0');
    expect(formatCountValue('0')).toBe('0');
    expect(formatCountValue(3)).toBe('3');
    expect(formatCountValue(1000)).toBe('1.000');
  });

  it('wiring 6 component residual, không còn queno ?? —', () => {
    const cases: Array<[string, string]> = [
      ['components/AdminOpsDashboard.tsx', 'formatCountValue(longest.queno)'],
      ['components/OpsDashboard.tsx', 'formatCountValue(r.queno)'],
      ['components/RecordSummary.tsx', 'formatCountValue(entry.queno)'],
      ['components/VisitTimeline.tsx', 'formatCountValue(entry.queno)'],
      ['components/UpcomingAppointments.tsx', 'formatCountValue(entry.queno)'],
      ['components/RegistrationSearch.tsx', 'formatCountValue(r.queno)'],
    ];
    for (const [file, needle] of cases) {
      const s = src(file);
      expect(s, file).toContain(needle);
      expect(s, file).not.toContain("queno ?? '—'");
    }
  });

  it('formatStatementValue: rỗng/toàn khoảng trắng -> —, chuỗi thật trim hai đầu (dot-1920), 0 giữ 0', () => {
    expect(formatStatementValue('')).toBe('—');
    expect(formatStatementValue('   ')).toBe('—');
    expect(formatStatementValue('\t\n')).toBe('—');
    expect(formatStatementValue(0)).toBe('0');
    expect(formatStatementValue('0')).toBe('0');
    expect(formatStatementValue('abc')).toBe('abc');
    expect(formatStatementValue(' abc ')).toBe('abc'); // dot-1920: nhu formatTextValue dot-1909, khong noi long
    expect(formatStatementValue('2410120860003')).toBe('2410120860003');
    expect(formatStatementValue(null)).toBe('—');
    expect(formatStatementValue({ a: 1 })).toBe('—');
    expect(formatStatementValue(Infinity)).toBe('—');
    expect(formatStatementValue(true)).toBe('Có');
  });

  it('CSV giữ số thô/null rỗng cho Excel, không qua helper hiển thị', () => {
    const queue = queueRowsToSection([{ queno: 3 }, { queno: null }, { queno: 0 }]);
    expect(queue.rows[0][0]).toBe(3);
    expect(queue.rows[1][0]).toBe('');
    expect(queue.rows[2][0]).toBe(0);
    const ops = opsDashboardToSections([{ queno: 0 }, { queno: null }], []);
    expect(ops[0].rows[0][4]).toBe(0);
    expect(ops[0].rows[1][4]).toBe('');
    const timeline = visitTimelineToSection([
      { queno: 0 } as never,
      { queno: null } as never,
    ]);
    expect(timeline.rows[0][6]).toBe(0);
    expect(timeline.rows[1][6]).toBe('');
    const csv = src('lib/csv-export.ts');
    expect(csv).not.toContain('formatCountValue');
    expect(csv).not.toContain('formatStatementValue');
  });
});
