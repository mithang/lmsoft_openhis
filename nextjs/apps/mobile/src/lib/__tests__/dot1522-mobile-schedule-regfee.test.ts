/**
 * dot-1522 — residual Y009 RegFee: schema lịch trực đã khai RegFee
 * union string|number và web-sett DoctorSchedule hiện cột "Phí khám"
 * (formatBookingMoney(cell(r, 'RegFee')) — 8 cột: OutDate/ysxm/czksmc/
 * ghxmmc/Period/RegFee/TotalNum/YYNum), nhưng thẻ lịch trực mobile hiện
 * đủ 7 cột còn lại mà thiếu đúng RegFee nên phí khám thật không hiện.
 * Hiện "Phí khám" bằng formatMoneyVndValue sẵn có (dot-1510, cùng
 * helper thẻ lịch hẹn Y021 dùng cho RegFee): chuỗi số/số -> tiền
 * vi-VN, rỗng/chữ/object/vô cực -> '—' fail-closed, không hiện chuỗi
 * thô như web (nguyên tắc dot-1473), giữ 0 thật.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { ScheduleRowSchema, formatMoneyVndValue } from '../sett-api';

describe('dot-1522 RegFee lịch trực Y009 (thiếu cột Phí khám)', () => {
  it('chuỗi hợp đồng: schema Y009 nhận RegFee chuỗi/số rồi hiển thị được tiền', () => {
    const row = ScheduleRowSchema.parse({ ScheduId: 1, RegFee: '15000' });
    expect(formatMoneyVndValue(row.RegFee)).toBe('15.000 ₫');
    const row2 = ScheduleRowSchema.parse({ ScheduId: 2, RegFee: 6.5 });
    expect(formatMoneyVndValue(row2.RegFee)).toBe('6,5 ₫');
    const row3 = ScheduleRowSchema.parse({ ScheduId: 3, RegFee: ' 25000.5 ' });
    expect(formatMoneyVndValue(row3.RegFee)).toBe('25.000,5 ₫');
  });

  it('0 thật giữ nguyên, rỗng/chữ/vô cực -> — (nhãn chính, không ẩn dòng)', () => {
    expect(formatMoneyVndValue(ScheduleRowSchema.parse({ RegFee: 0 }).RegFee)).toBe('0 ₫');
    expect(formatMoneyVndValue(ScheduleRowSchema.parse({ RegFee: '0' }).RegFee)).toBe('0 ₫');
    for (const v of ['', '   ', 'không phải số', null, undefined, NaN, Infinity, 'Infinity', {}, [], true]) {
      expect(formatMoneyVndValue(v)).toBe('—');
    }
  });

  it('ScheduleCard hiện Phí khám RegFee (phân biệt với Phí đăng ký của BookRecordCard)', () => {
    const src = readFileSync(join(__dirname, '../../../app/(tabs)/lich-truc.tsx'), 'utf8');
    const scheduleCard = src.slice(src.indexOf('function ScheduleCard'), src.indexOf('function BookRecordCard'));
    expect(scheduleCard).toContain('Phí khám: {formatMoneyVndValue(row.RegFee)}');
    // Thứ tự như cột web: Khung giờ (Period) -> Phí khám (RegFee) -> Số khám tối đa (TotalNum).
    expect(scheduleCard.indexOf('Khung giờ trực')).toBeLessThan(scheduleCard.indexOf('Phí khám'));
    expect(scheduleCard.indexOf('Phí khám')).toBeLessThan(scheduleCard.indexOf('Số khám tối đa'));
    // Thẻ lịch hẹn Y021 giữ nguyên nhãn Phí đăng ký, không bị đổi theo.
    const bookCard = src.slice(src.indexOf('function BookRecordCard'));
    expect(bookCard).toContain('Phí đăng ký: {formatMoneyVndValue(row.RegFee)}');
  });
});
