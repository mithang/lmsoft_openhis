import { describe, expect, it } from 'vitest';
import { buildDrgRecordFromData } from '@/lib/drg-group';
import type { CenterDiag, CenterPatient } from '@/lib/manage-api';

/**
 * dot-2103 (verify98 partial-fix58): buildDrgRecordFromData web-mrqc
 * còn Number(ZdOrder) trần (CIS đã fix dot-1756): ''->0 xếp chẩn
 * đoán thiếu thứ tự lên đầu, '0x10'->16/'1e2'->100 thành thứ tự giả
 * gửi engine DRG (zdList[0] là chẩn đoán chính), Zddm số/bool vỡ
 * .trim(). Nay chỉ thập phân thuần mới là thứ tự, còn lại xuống cuối.
 */
const patient = {
  DeptCode: 'KS01',
  Sex: '1',
  Age: '25 tuoi',
  Ryrq: '2024-10-16 16:28:56.000',
} as CenterPatient;
const now = new Date('2024-10-20T00:00:00');
const diag = (Zddm: unknown, ZdOrder: unknown): CenterDiag =>
  ({ Zddm, ZdOrder }) as CenterDiag;

describe('dot2103 drg ZdOrder decimal-only (web-mrqc)', () => {
  it('thứ tự thập phân thật (chuỗi/số) giữ nguyên', () => {
    const rec = buildDrgRecordFromData(
      '01000',
      patient,
      [diag('B', '2'), diag('A', 1), diag('C', '10')],
      now,
    );
    expect(rec.zdList).toEqual(['A', 'B', 'C']);
  });

  it("''/hex/khoa học/bool không thành thứ tự 0/16/100/1", () => {
    const rec = buildDrgRecordFromData(
      '01000',
      patient,
      [
        diag('EMPTY', ''),
        diag('HEX', '0x1'),
        diag('SCI', '1e0'),
        diag('BOOL', true),
        diag('FIRST', '1'),
        diag('SECOND', '2'),
      ],
      now,
    );
    expect(rec.zdList.slice(0, 2)).toEqual(['FIRST', 'SECOND']);
    expect(rec.zdList).toHaveLength(6);
  });

  it('Zddm số hữu hạn không vỡ trim, Zddm bool/object/null bị bỏ', () => {
    const rec = buildDrgRecordFromData(
      '01000',
      patient,
      [diag(true, '1'), diag({ x: 1 }, '1'), null as unknown as CenterDiag, diag(123, '1'), diag(' A00 ', '2')],
      now,
    );
    expect(rec.zdList).toEqual(['123', 'A00']);
  });
});
