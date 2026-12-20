import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1849 Sett residual (stacked dot-1839 f9ee6a291, base V2.2
 * 544f734ca; dot-1839-report + dot-1839-verify-report PASS tinh,
 * khong fix-forward bat buoc — residual vong sau verify ghi ro).
 * Residual that cung ho React key trung dot-1839 con sot: visit picker
 * KioskLookup key={v.mzh} tran, RecordSummary/UpcomingAppointments/
 * VisitTimeline key={entry.mzh ?? ...-idx} (index chi khi thieu mzh)
 * — trung mzh that thi trung React key, dong stale khi danh sach doi.
 * Nay 4 noi key kem index nhu QueueBoard/CashierDesk/KioskLookup
 * dot-1839; chooseVisit(v.mzh)/data-mzh/URL/payload tien/BHYT giu
 * nguyen. Kem assert that mjzbz/ghzt loose dot-1786 (verify dot-1839
 * ghi test cu chi ghi tieu de ma chua assert). Khong dung
 * svcOrganizeId fallback (parent quyet).
 * Residual ghi parent: catalogue select-* denylist, svcOrganizeId
 * fallback, formatCellValue package, hosp-api type.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1849 React key mzh tran kem index', () => {
  it('KioskLookup visit picker key kem index, chooseVisit/data-mzh giu', () => {
    const s = src('src/components/KioskLookup.tsx');
    expect(s).toContain('{visitChoices.map((v, i) => (');
    expect(s).toContain('key={`${v.mzh}-${i}`}');
    expect(s).not.toContain('key={v.mzh}');
    expect(s).toContain('onClick={() => chooseVisit(v.mzh)}');
    expect(s).toContain('data-mzh={v.mzh}');
  });
  it('RecordSummary/Upcoming/VisitTimeline key kem index ca khi co mzh, data-mzh giu', () => {
    for (const [file, testId] of [
      ['src/components/RecordSummary.tsx', 'record-summary-visit-item'],
      ['src/components/UpcomingAppointments.tsx', 'upcoming-appointment-item'],
      ['src/components/VisitTimeline.tsx', 'visit-timeline-item'],
    ] as const) {
      const s = src(file);
      expect(s).toContain("key={`${entry.mzh ?? entry.visitDate ?? ''}-${idx}`}");
      expect(s).not.toContain('key={entry.mzh ??');
      expect(s).toContain(`data-testid="${testId}" data-mzh={entry.mzh ?? ''}`);
      expect(s).not.toContain('ok:boolean');
    }
  });
  it('khoa key moi duy nhat khi trung mzh/thieu mzh giong het', () => {
    const entryKey = (e: { mzh: string | null; visitDate: string | null }, idx: number) =>
      `${e.mzh ?? e.visitDate ?? ''}-${idx}`;
    const rows = [
      { mzh: '2410120860003', visitDate: '2024-10-12' },
      { mzh: '2410120860003', visitDate: '2024-10-12' },
      { mzh: null, visitDate: null },
      { mzh: null, visitDate: null },
    ];
    expect(new Set(rows.map(entryKey)).size).toBe(rows.length);
    expect(entryKey(rows[0], 0)).toBe('2410120860003-0');
    expect(entryKey(rows[2], 2)).toBe('-2');
  });
  it('giu nguyen khoa dot truoc: mjzbz/ghzt loose dot-1786 con that, ok:boolean vang', () => {
    const settapi = src('src/lib/settapi.ts');
    expect(settapi).toContain('mjzbz: looseRegRecordText,');
    expect(settapi).toContain('ghzt: looseRegRecordText,');
    expect(settapi).not.toContain('ok:boolean');
    expect(src('src/components/KioskLookup.tsx')).not.toContain('ok:boolean');
  });
});
