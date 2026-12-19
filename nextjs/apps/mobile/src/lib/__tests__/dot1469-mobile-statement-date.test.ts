/**
 * dot-1469 — residual dot-1414 ở màn Sao kê: formatStatementValue (regex
 * dot-1409) còn trả thô ISO kèm múi giờ/phần lẻ giây và format ngày giả
 * (2024-13-45 -> 45/13/2024) như ngày thật. Phải dùng helper ngày dot-1414:
 * ngày máy thật -> vi-VN (múi giờ quy về địa phương), ngày giả/dạng máy
 * không parse được -> '—', mã ORD/mã thuần số/chữ thường giữ nguyên,
 * payload tra cứu (paradata) không đổi.
 * TZ ghim Asia/Ho_Chi_Minh để ca ISO kèm múi giờ có kỳ vọng cố định.
 */
process.env.TZ = 'Asia/Ho_Chi_Minh';

import { buildOrderQueryParadata, formatStatementValue } from '../sett-api';

describe('dot-1469 formatStatementValue ISO kèm múi giờ/phần lẻ giây', () => {
  it('ISO-Z/offset quy về giờ địa phương, không trả thô', () => {
    expect(formatStatementValue('2024-10-16T09:28:56Z')).toBe('16:28:56 16/10/2024');
    expect(formatStatementValue('2024-10-16T23:30:00Z')).toBe('06:30:00 17/10/2024'); // +07 qua ngày
    expect(formatStatementValue('2024-10-16T16:28:56+07:00')).toBe('16:28:56 16/10/2024');
    expect(formatStatementValue('2024-10-16T10:20+07:00')).toBe('10:20:00 16/10/2024');
  });

  it('phần lẻ giây/dạng máy còn lại -> vi-VN như helper dot-1414', () => {
    expect(formatStatementValue('2024-10-16 10:20:00.123')).toBe('10:20:00 16/10/2024');
    expect(formatStatementValue('2024-10-16T10:20:00.123Z')).toBe('17:20:00 16/10/2024');
    expect(formatStatementValue('2024/10/16 10:20')).toBe('10:20 16/10/2024');
    expect(formatStatementValue('2024-1-5')).toBe('05/01/2024');
    expect(formatStatementValue('16/10/2024 4:20:00 CH')).toBe('16:20:00 16/10/2024'); // vi-VN SA/CH
    expect(formatStatementValue('10/16/2024 10:20:00 AM')).toBe('10:20:00 16/10/2024'); // en-US MM/dd
    // Hành vi cũ dot-1409 giữ nguyên:
    expect(formatStatementValue('2024-10-16')).toBe('16/10/2024');
    expect(formatStatementValue('2024-10-16 10:20:00')).toBe('10:20:00 16/10/2024');
    expect(formatStatementValue('2024-10-16T10:20')).toBe('10:20 16/10/2024');
  });
});

describe('dot-1469 formatStatementValue ngày giả -> —', () => {
  it('ngày/giờ không có thật không format như thật, không trả thô dạng máy', () => {
    expect(formatStatementValue('2024-13-45')).toBe('—');
    expect(formatStatementValue('2023-02-29')).toBe('—'); // 2023 không nhuận
    expect(formatStatementValue('2024-02-29')).toBe('29/02/2024'); // 2024 nhuận
    expect(formatStatementValue('2024-02-30T10:00:00Z')).toBe('—');
    expect(formatStatementValue('2024-10-16T25:00:00')).toBe('—');
    expect(formatStatementValue('2024-10-16T10:20:60')).toBe('—');
    expect(formatStatementValue('45/13/2024')).toBe('—');
    expect(formatStatementValue('29/02/2023')).toBe('—');
    expect(formatStatementValue('2024-10-16 10:20:00 UTC')).toBe('—');
  });
});

describe('dot-1469 giữ mã/payload nguyên', () => {
  it('mã ORD/mã thuần số/chữ thường không bị cắt thành ngày', () => {
    expect(formatStatementValue('ORD-20241016-0001')).toBe('ORD-20241016-0001');
    expect(formatStatementValue('ORD-2024-10-12')).toBe('ORD-2024-10-12');
    expect(formatStatementValue('10000')).toBe('10000');
    expect(formatStatementValue('20241012')).toBe('20241012'); // thuần số: mơ hồ với mã thẻ/lần khám
    expect(formatStatementValue('2410120860003')).toBe('2410120860003');
    expect(formatStatementValue('Đã thanh toán')).toBe('Đã thanh toán');
    expect(formatStatementValue(12500)).toBe('12.500');
    expect(formatStatementValue(true)).toBe('Có');
    expect(formatStatementValue(null)).toBe('—');
  });

  it('paradata tra cứu giữ nguyên mã đã nhập', () => {
    expect(buildOrderQueryParadata({ OrderNo: ' ORD-20241016-0001 ' })).toEqual({
      OrderNo: 'ORD-20241016-0001',
    });
  });
});
