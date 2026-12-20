import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildQueueTicket, ticketFromQueueRow } from '@/lib/kiosk';
import { formatStatementValue } from '@/lib/itemized-statement';
import { formatTextValue } from '@/lib/money';
import { isDischarged } from '@/lib/ops-dashboard';
import { deptLabel } from '@/lib/queue-board';

/**
 * dot-1930 Sett residual (stacked dot-1920 627b0d0db, base V2.2
 * 544f734ca). Verify dot-1920 PASS tinh, khong fix-forward (xuat hien
 * truoc commit, da doc).
 * Ra helper hien thi/render dong tho con lai: buildQueueTicket
 * (kiosk.ts) va textOrNull cuc bo QueueBoard la 2 helper cuoi nhan
 * thang field dong tho chua trim upstream (KioskLookup/QueueBoard
 * truyen r.ksmc/r.ysxm/r.ghsj va row.brxm/ksmc/ysxm tu
 * bffObjectRows/snapshot) nhung chi kiem blank bang trim roi tra
 * chuoi dem quanh nguyen ven — phieu dung san/entry luot goi giu dem
 * CHAR, lech deptLabel/queueRowKey/buildCallAnnouncement/
 * formatTextValue da trim dot-1909/1915 o cung dong (render/print
 * qua formatTextValue chi che dem, object trung gian van dem).
 * Khong caller nao can dem quanh co chu dich (khoa/ten/gio dang ky
 * hien thi, khong payload/tien) -> trim hai dau tai goc, khoang
 * trang giua giu, blank/object/bool/so huu han/queno sentinel cu.
 * Khong sua: bffErrorText/bffNoteText (caller token hosp-api — quyet
 * rieng), CSV text() tho Excel co chu dich, cell formatCellValue
 * i18n, helper upstream da trim (countBy nhan da trim,
 * displayIdentityValue/formatAddress qua asString, compareTextOf
 * qua mergeVisitTimeline asString, RecentLookups parse/add trim).
 * Giu yplx loc local dot-1895, isDischarged dot-1888/1901, trim
 * users dot-1905, formatTextValue dot-1909, KioskLookup dot-1915,
 * helper dot-1920. Khong dung svcOrganizeId, money/BHYT, select-*,
 * formatCellValue i18n, hosp-api.
 */
const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1930 helper phieu/luot-goi dong tho trim dem quanh', () => {
  it('buildQueueTicket: dem trim, giua giu, blank/object/so/queno nhu cu', () => {
    expect(
      buildQueueTicket({
        queno: 3,
        ksmc: '  Khoa Noi  ',
        ysxm: ' Nguyen  Van A ',
        ghsj: ' 2024-10-12 17:08:11 ',
        code: '10000',
      }),
    ).toEqual({
      queno: 3,
      ksmc: 'Khoa Noi',
      ysxm: 'Nguyen  Van A',
      ghsj: '2024-10-12 17:08:11',
      maskedCode: '10**0',
    });
    expect(
      buildQueueTicket({ queno: 0, ksmc: '   ', ysxm: {}, ghsj: true, code: '10000' } as never),
    ).toEqual({ queno: 0, ksmc: null, ysxm: null, ghsj: null, maskedCode: '10**0' });
    expect(buildQueueTicket({ queno: Number.POSITIVE_INFINITY } as never).queno).toBeNull();
    expect(buildQueueTicket(null as never).maskedCode).toBe('—');
    const ticket = ticketFromQueueRow(
      { queno: 3, ksmc: ' Khoa Noi ', ysxm: ' BS A ', ghsj: ' 2024-10-12 17:08:11 ' } as never,
      '10000',
    );
    expect(ticket.ksmc).toBe('Khoa Noi');
    expect(ticket.ysxm).toBe('BS A');
    expect(ticket.ghsj).toBe('2024-10-12 17:08:11');
  });

  it('literal lock textOrNull QueueBoard + text kiosk, khong con tra dem tho', () => {
    const board = src('src/components/QueueBoard.tsx');
    expect(board).toContain("v.trim() !== '' ? v.trim() :");
    expect(board).not.toContain("v.trim() !== '' ? v :");
    const kiosk = src('src/lib/kiosk.ts');
    expect(kiosk).toContain("v.trim() !== '' ? v.trim() :");
    expect(kiosk).not.toContain("v.trim() !== '' ? v :");
  });

  it('giu dot-1895/1901/1905/1909/1915/1920', () => {
    expect(src('src/app/page.tsx')).toContain('filterDrugUsage(drugs, q, yplxFilter)');
    expect(isDischarged(3)).toBe(true);
    expect(isDischarged(' 3 ')).toBe(true);
    expect(src('src/lib/users.ts')).toContain('r.departmentCode.trim().toLowerCase() === want');
    expect(src('src/lib/users.ts')).toContain('r.account.trim().toLowerCase() === want');
    expect(formatTextValue(' 1 ')).toBe('1');
    expect(src('src/components/KioskLookup.tsx')).toContain('{deptLabel(r.ksmc)}');
    expect(deptLabel('   ')).toBe('Chưa phân khoa');
    expect(formatStatementValue('  Khoa Noi  ')).toBe('Khoa Noi');
  });
});
