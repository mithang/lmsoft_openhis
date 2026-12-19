/**
 * dot-1531 — residual dot-1526: cột parity sl/tongSl/refundNum qua
 * formatCellValue (null -> ô trống, chữ/object/bool/Infinity thô/JSON/
 * Có/∞) và queno typed number|null ở QueueBoard/Kiosk/CashierDesk chưa
 * rà; cột động key lạ ItemizedStatement object hiện "[object Object]".
 * Gốc ParityService: sl select thẳng mz_jsmx/zy_xmjfb/zy_ypjfb (decimal/
 * int, dòng đảo âm), tongSl = sum(sl) (null khi mọi sl null; 0 thật qua
 * isnull(sum(sl),0) ở DrugTracking/ConsumableTracking), refundNum int
 * > 0 (HospitalRefund_btnTuiFei, controller gốc int refundNum). queno
 * gốc short?/int? nullable (CIS RegisteredInfoRespVO/TreatEntityDTO,
 * proc usp_interface_OutPatientRegistrationQuery). Cả bốn qua
 * formatCountValue dot-1523: 0 thật giữ 0, rỗng/chữ/object/bool/NaN/
 * Infinity -> '—'. Cột động key lạ KHÔNG đoán là count: chuỗi giữ
 * nguyên, chỉ object/array/số không hữu hạn -> '—' fail-closed.
 * CSV giữ số thô cho Excel (queue queno, generic cột động).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatCountValue } from '@/lib/booking-esb';
import { buildCallAnnouncement } from '@/lib/call-number';
import { genericRowsToSection, queueRowsToSection } from '@/lib/csv-export';
import { formatStatementValue } from '@/lib/itemized-statement';

const src = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');
const BAD = ['', '   ', null, undefined, 'không phải số', NaN, Infinity, -Infinity, 'Infinity', {}, [], true, false];

describe('dot-1531 parity count sl/tongSl/refundNum + queno', () => {
  it('rỗng/chữ/object/bool/NaN/Infinity -> — (trước đây trống/thô/JSON/Có/∞)', () => {
    for (const v of BAD) expect(formatCountValue(v)).toBe('—');
  });

  it('0 thật giữ 0; sl âm/thập phân, tongSl lớn, refundNum/queno hợp lệ', () => {
    expect(formatCountValue(0)).toBe('0');
    expect(formatCountValue('0')).toBe('0');
    expect(formatCountValue(-2)).toBe('-2');
    expect(formatCountValue(1.5)).toBe('1,50');
    expect(formatCountValue(1000)).toBe('1.000');
    expect(formatCountValue(3)).toBe('3');
  });

  it('SettParityPanel: sl/tongsl/refundnum qua helper như totalnum/yynum, cột khác giữ formatCellValue', () => {
    const panel = src('components/SettParityPanel.tsx');
    expect(panel).toContain("k === 'totalnum' || k === 'yynum'");
    expect(panel).toContain("k === 'sl' || k === 'tongsl' || k === 'refundnum'");
    expect(panel).toContain('return formatCellValue(v, key);');
  });

  it('queno QueueBoard/Kiosk/CashierDesk/phiếu kiosk qua helper, bỏ ?? thô', () => {
    const qb = src('components/QueueBoard.tsx');
    expect(qb).toContain('formatCountValue(currentCall.entry.queno)');
    expect(qb).toContain('formatCountValue(e.queno)');
    expect(qb).toContain('formatCountValue(r.queno)');
    expect(qb).not.toContain("queno ?? '—'");
    const kiosk = src('components/KioskLookup.tsx');
    expect(kiosk).toContain('formatCountValue(r.queno)');
    expect(kiosk).toContain('formatCountValue(v.queno)');
    expect(kiosk).not.toContain("queno ?? '—'");
    const cash = src('components/CashierDesk.tsx');
    expect(cash).toContain('formatCountValue(r.queno)');
    expect(cash).not.toContain("queno ?? '—'");
    const ticket = src('components/QueueTicketButton.tsx');
    expect(ticket).toContain('formatCountValue(ticketToPrint.queno)');
    expect(ticket).not.toContain("queno ?? '—'");
  });

  it('câu gọi số: queno 0 thật vẫn gọi, NaN/Infinity/null bỏ phần số', () => {
    expect(buildCallAnnouncement({ queno: 3, brxm: 'A Binh', ksmc: 'Khoa Noi' })).toBe(
      'Mời số 3, bệnh nhân A Binh, vào phòng khám Khoa Noi',
    );
    expect(buildCallAnnouncement({ queno: 0, brxm: 'A Binh' })).toBe('Mời số 0, bệnh nhân A Binh');
    expect(buildCallAnnouncement({ queno: NaN, brxm: 'A Binh' })).toBe('bệnh nhân A Binh');
    expect(buildCallAnnouncement({ queno: Infinity, brxm: 'A Binh' })).toBe('bệnh nhân A Binh');
    expect(buildCallAnnouncement({ queno: null, brxm: 'A Binh' })).toBe('bệnh nhân A Binh');
  });

  it('cột động key lạ: object/array/Infinity -> —, không đoán count (chuỗi giữ nguyên, 0 giữ 0)', () => {
    expect(formatStatementValue({ a: 1 })).toBe('—');
    expect(formatStatementValue([1, 2])).toBe('—');
    expect(formatStatementValue(Infinity)).toBe('—');
    expect(formatStatementValue(-Infinity)).toBe('—');
    expect(formatStatementValue(NaN)).toBe('—');
    expect(formatStatementValue(0)).toBe('0');
    expect(formatStatementValue('abc')).toBe('abc');
    expect(formatStatementValue('')).toBe('—'); // dot-1545: rỗng -> —, không ô trống
    expect(formatStatementValue(true)).toBe('Có');
    expect(formatStatementValue(15000)).toBe('15.000');
  });

  it('CSV giữ số thô/null rỗng cho Excel, không đổi dữ liệu xuất', () => {
    const queue = queueRowsToSection([{ queno: 3 }, { queno: null }, { queno: 0 }]);
    expect(queue.rows[0][0]).toBe(3);
    expect(queue.rows[1][0]).toBe('');
    expect(queue.rows[2][0]).toBe(0);
    const generic = genericRowsToSection('X', [{ sl: 2, tongSl: 0 }, { sl: null, tongSl: null }]);
    expect(generic.rows[0]).toEqual([2, 0]);
    expect(generic.rows[1]).toEqual(['', '']);
  });
});
