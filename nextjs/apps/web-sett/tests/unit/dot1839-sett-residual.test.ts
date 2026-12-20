import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { queueRowKey } from '@/lib/queue-board';

/**
 * dot-1839 Sett residual (stacked dot-1832 eb10e406c, base V2.2
 * 544f734ca; dot-1832-verify-report.md xuat hien truoc commit:
 * PASS tinh, khong fix-forward bat buoc). Residual that cung ho rowKey trung dot-1832
 * (DrugUsage getRowKey): dong dang ky cho kham khong duoc dedupe theo
 * mzh o QueueBoard/CashierDesk/KioskLookup — trung mzh hoac fallback
 * giong het thi trung React key; rieng queueRowKey fallback cu
 * brxm|queno trung giua 2 khoa (queno reset theo khoa, cung ten +
 * cung so) lam goi 1 ca danh dau "Da goi" ca khoa kia va recent
 * calls (pushRecentCall dedupe theo key) gop 2 ca thanh 1 dong.
 * Nay fallback kem ksmc/ysxm/ghsj/blh, React key 3 noi kem index;
 * mzh that giu nguyen khoa cu, trang thai da goi van tra theo
 * queueRowKey. Khong doi URL/payload/tien/BHYT.
 * Residual ghi parent: catalogue select-* denylist, svcOrganizeId
 * fallback (parent quyet), formatCellValue package, hosp-api type.
 */

const src = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1839 queueRowKey fallback phan biet khoa', () => {
  it('mzh that giu nguyen khoa cu (ke ca quanh khoang trang/so)', () => {
    expect(queueRowKey({ mzh: '2410120860003', brxm: 'A Binh', queno: 3 })).toBe('2410120860003');
    expect(queueRowKey({ mzh: ' 2410120860003 ' })).toBe('2410120860003');
    expect(queueRowKey({ mzh: 10000 as never })).toBe('10000');
  });
  it('thieu mzh: cung ten + cung queno khac khoa/bac si/gio/blh thi khac khoa', () => {
    const noi = { brxm: 'A Binh', queno: 3, ksmc: 'Khoa Noi' };
    expect(queueRowKey(noi)).not.toBe(queueRowKey({ ...noi, ksmc: 'Khoa Ngoai' }));
    expect(queueRowKey(noi)).not.toBe(queueRowKey({ ...noi, ysxm: 'BS A' }));
    expect(queueRowKey(noi)).not.toBe(queueRowKey({ ...noi, ghsj: '2024-10-12 17:08:11' }));
    expect(queueRowKey(noi)).not.toBe(queueRowKey({ ...noi, blh: '11000' }));
    // Cung du lieu thi cung khoa (trang thai da goi on dinh qua auto-refresh).
    expect(queueRowKey(noi)).toBe(queueRowKey({ ...noi }));
  });
  it('field hong/object/queno khong huu han khong thanh khoa gia', () => {
    expect(
      queueRowKey({ mzh: {}, brxm: {}, ksmc: {}, ysxm: [], ghsj: {}, blh: {}, queno: Number.POSITIVE_INFINITY } as never),
    ).toBe('|||||');
    expect(queueRowKey(null as never)).toBe('|||||');
    expect(queueRowKey({ brxm: ' A Binh ', queno: 3, ksmc: ' Khoa Noi ' })).toBe('A Binh|3|Khoa Noi|||');
  });
});

describe('dot-1839 React key dong dang ky kem index', () => {
  it('QueueBoard key kem index, da goi van tra theo queueRowKey', () => {
    const s = src('src/components/QueueBoard.tsx');
    expect(s).toContain('{g.rows.map((r, i) => {');
    expect(s).toContain('const calledAt = called[key];');
    expect(s).toContain('key={`${key}-${i}`}');
    expect(s).not.toContain('key={key}');
  });
  it('CashierDesk/KioskLookup key kem index, het key trung mzh+queno', () => {
    const cashier = src('src/components/CashierDesk.tsx');
    expect(cashier).toContain('{g.rows.map((r, i) => (');
    expect(cashier).toContain('key={`${queueRowKey(r)}-${i}`}');
    expect(cashier).not.toContain('key={queueRowKey(r)}');
    const kiosk = src('src/components/KioskLookup.tsx');
    expect(kiosk).toContain("key={`${r.mzh ?? ''}|${r.queno ?? ''}-${i}`}");
    expect(kiosk).not.toContain('${r.queno ?? i}');
  });
  it('giu nguyen khoa dot truoc: ok:boolean=0, mjzbz/ghzt con', () => {
    const queue = src('src/components/QueueBoard.tsx');
    expect(queue).not.toContain('ok:boolean');
    expect(src('src/lib/queue-board.ts')).not.toContain('ok:boolean');
  });
});
