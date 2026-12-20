import { describe, expect, it } from 'vitest';
import { foldSearchText, formatCellValue, formatCurrencyVND, formatDate, formatDateISO, formatDateTime, formatNumber, formatNumber2, parseViNumber } from './format.js';

describe('format vi-VN — bài học 37.5 thành 375 nếu sai culture', () => {
  it('37.5 phải ra "37,5" (dấu phẩy thập phân), không phải "375"', () => {
    expect(formatNumber(37.5)).toBe('37,5');
    expect(formatNumber2(37.5)).toBe('37,50');
  });
  it('số lớn dùng dấu chấm phân tách hàng nghìn', () => {
    expect(formatNumber(1234567.89)).toBe('1.234.567,89');
    expect(formatCurrencyVND(1234567)).toBe('1.234.567 ₫');
  });
  it('ngày/giờ theo múi giờ Asia/Ho_Chi_Minh, định dạng dd/MM/yyyy', () => {
    expect(formatDate('2026-12-11T03:00:00Z')).toBe('11/12/2026');
    // Intl vi-VN (CLDR) đặt giờ TRƯỚC ngày: '10:00:00 11/12/2026' — theo chuẩn Intl, không tự đảo thứ tự.
    expect(formatDateTime('2026-12-11T03:00:00Z')).toBe('10:00:00 11/12/2026');
  });
  it('formatDateISO theo ICT, không lùi ngày trong 00:00–06:59 ICT (dot-1242)', () => {
    // 17:30Z = 00:30 ICT ngày hôm sau; toISOString().slice(0,10) cho 2026-12-19 (sai).
    expect(formatDateISO(new Date('2026-12-19T17:30:00Z'))).toBe('2026-12-20');
    // 16:59Z = 23:59 ICT cùng ngày; 17:00Z = 00:00 ICT ngày hôm sau.
    expect(formatDateISO(new Date('2026-12-19T16:59:00Z'))).toBe('2026-12-19');
    expect(formatDateISO(new Date('2026-12-19T17:00:00Z'))).toBe('2026-12-20');
    // Kiểu PDS "ngày mai": 00:30 ICT 20/12 + 1 ngày = 21/12, không phải 20/12.
    expect(formatDateISO(new Date(Date.parse('2026-12-19T17:30:00Z') + 86400000))).toBe('2026-12-21');
  });
  it('parse số nhập theo vi-VN', () => {
    expect(parseViNumber('37,5')).toBe(37.5);
    expect(parseViNumber('1.234.567,89')).toBe(1234567.89);
    expect(parseViNumber('abc')).toBeNull();
  });
  it('parseViNumber dot-1243: "37.5" -> 37.5 (không thành 375), cùng ngữ nghĩa parseDecimalVi web-sett', () => {
    expect(parseViNumber('37.5')).toBe(37.5);
    expect(parseViNumber('37.5')).not.toBe(375);
    expect(parseViNumber('37,5')).toBe(37.5);
    expect(parseViNumber('1.234.567,89')).toBe(1234567.89);
    expect(parseViNumber('15.000')).toBe(15000);
    expect(parseViNumber('15.000,50')).toBe(15000.5);
    expect(parseViNumber('')).toBeNull();
    expect(parseViNumber('   ')).toBeNull();
    expect(parseViNumber('abc')).toBeNull();
    expect(parseViNumber('37,5,1')).toBeNull();
    expect(parseViNumber('1.23.45')).toBeNull();
  });
  it('giá trị rỗng trả về gạch ngang', () => {
    expect(formatNumber(null)).toBe('—');
    expect(formatDate('không-phải-ngày')).toBe('—');
  });
});

describe('formatCellValue — ô bảng dot-189', () => {
  it('ngày ISO dấu cách/T -> dd/MM/yyyy, nửa đêm bỏ giờ', () => {
    expect(formatCellValue('2026-01-12 00:00:00', 'yxq')).toBe('12/01/2026');
    expect(formatCellValue('2026-12-15T19:40:54', 'ghrq')).toBe('15/12/2026 19:40:54');
    expect(formatCellValue('2024-10-22 11:30:23')).toBe('22/10/2024 11:30:23');
  });
  it('ngày ISO có phần lẻ giây (.NET DateTime) vẫn định dạng, bỏ phần lẻ', () => {
    expect(formatCellValue('2026-12-15T19:40:54.73', 'ghrq')).toBe('15/12/2026 19:40:54');
    expect(formatCellValue('2024-10-22T17:33:16.9', 'ghrq')).toBe('22/10/2024 17:33:16');
    expect(formatCellValue('2026-01-12T00:00:00.000', 'yxq')).toBe('12/01/2026');
    expect(formatCellValue('2026-12-15T19:40:54.7300000', 'ghrq')).toBe('15/12/2026 19:40:54');
  });
  it('tiền/số lượng phân cách vi-VN, mã giữ nguyên', () => {
    expect(formatCellValue(11000, 'ghf')).toBe('11.000');
    expect(formatCellValue('10000', 'zje')).toBe('10.000');
    expect(formatCellValue('1500.5', 'dj')).toBe('1.500,5'); // dot-251 đơn giá
    expect(formatCellValue('00000019', 'yfbmCode')).toBe('00000019');
    expect(formatCellValue(123456, 'ypdm')).toBe('123456');
    expect(formatCellValue('01000', 'zyh')).toBe('01000');
  });
  it('tài khoản dạng mã số giữ nguyên văn, không bị QTY khớp count trong account (dot-1300)', () => {
    expect(formatCellValue('000000', 'Account')).toBe('000000');
    expect(formatCellValue('001234', 'Account')).toBe('001234');
    expect(formatCellValue('000000', 'account')).toBe('000000');
    expect(formatCellValue('001234', 'account')).toBe('001234');
  });
  it('neo từ camelCase: chuỗi con tien/fee/count không còn nuốt key không phải tiền (dot-1306)', () => {
    // Nguyên văn: tên bệnh nhân, phản hồi, nội/ngoại trú, quận/huyện, thời gian kê đơn/hạn xử lý.
    expect(formatCellValue('001234', 'patientName')).toBe('001234');
    expect(formatCellValue('001234', 'patient')).toBe('001234');
    expect(formatCellValue('001234', 'inpatient')).toBe('001234');
    expect(formatCellValue('001234', 'outpatient')).toBe('001234');
    expect(formatCellValue('001234', 'feedback')).toBe('001234');
    expect(formatCellValue('001234', 'county')).toBe('001234');
    expect(formatCellValue('001234', 'klsj')).toBe('001234');
    expect(formatCellValue('001234', 'qxclsj')).toBe('001234');
    // Vẫn format tiền/số lượng đúng lớp.
    expect(formatCellValue('1234567', 'tongTien')).toBe('1.234.567');
    expect(formatCellValue('150000', 'phiDangKy')).toBe('150.000');
    expect(formatCellValue('1234', 'dongPhi')).toBe('1.234');
    expect(formatCellValue('1234', 'cfCount')).toBe('1.234');
    expect(formatCellValue('50000', 'regFee')).toBe('50.000');
    expect(formatCellValue('12345', 'lsj')).toBe('12.345');
    expect(formatCellValue('12345', 'ylsj')).toBe('12.345');
    expect(formatCellValue('1234', 'soLuong')).toBe('1.234');
    // account neo hậu tố: tài khoản nguyên văn, số tiền tài khoản vẫn là tiền.
    expect(formatCellValue('001234', 'bankAccount')).toBe('001234');
    expect(formatCellValue('1234567', 'accountAmount')).toBe('1.234.567');
    // Mã vẫn nguyên văn sau khi neo 'code'.
    expect(formatCellValue('001234', 'ypCodes')).toBe('001234');
    expect(formatCellValue('001234', 'zhCode')).toBe('001234');
  });
  it('hậu tố pinyin je/sl viết liền + họ *Str được phân cách nghìn (dot-1337, W225 P2)', () => {
    // 8 ca sót ở dot-1306: tiền bcje/jyje/zfje/ZFJE, số lượng pdsl/zssl/slsl/slStr.
    expect(formatCellValue('1234567', 'bcje')).toBe('1.234.567');
    expect(formatCellValue('1234567', 'jyje')).toBe('1.234.567');
    expect(formatCellValue('1234567', 'zfje')).toBe('1.234.567');
    expect(formatCellValue('1234567', 'ZFJE')).toBe('1.234.567');
    expect(formatCellValue('1234', 'pdsl')).toBe('1.234');
    expect(formatCellValue('1234', 'zssl')).toBe('1.234');
    expect(formatCellValue('1234', 'slsl')).toBe('1.234');
    expect(formatCellValue('1234', 'slStr')).toBe('1.234');
    // Khóa hồi quy: không phải tiền/số lượng giữ nguyên văn; CODE chạy trước
    // thắng money/qty (klsj chứa lsj, ypCodeStr là mã), xmListStr không khớp je/sl.
    expect(formatCellValue('001234', 'patientName')).toBe('001234');
    expect(formatCellValue('001234', 'feedback')).toBe('001234');
    expect(formatCellValue('001234', 'county')).toBe('001234');
    expect(formatCellValue('001234', 'klsj')).toBe('001234');
    expect(formatCellValue('001234', 'ypCodeStr')).toBe('001234');
    expect(formatCellValue('001234', 'xmListStr')).toBe('001234');
  });
  it('trạng thái kèm nhãn, boolean, rỗng', () => {
    expect(formatCellValue('1', 'zt')).toBe('1 — Đang dùng');
    expect(formatCellValue(2, 'ghzt')).toBe('2 — Đã hủy');
    expect(formatCellValue(true)).toBe('Có');
    expect(formatCellValue(null)).toBe('—');
    expect(formatCellValue('A Binh', 'xm')).toBe('A Binh');
  });
});

describe('foldSearchText dot-191', () => {
  it('bỏ dấu + đ/Đ', () => {
    expect(foldSearchText('Đăng ký khám Đau đầu')).toBe('dang ky kham dau dau');
    expect(foldSearchText('A Binh')).toBe('a binh');
  });
});

describe('dot-2057 formatCellValue guard object/bool/Infinity/mảng (verify53)', () => {
  it('object/mảng không hiện JSON thô, kể cả mảng mã ["1"] và rỗng', () => {
    expect(formatCellValue({ a: 1 }, 'xm')).toBe('—');
    expect(formatCellValue(['1'], 'zt')).toBe('—');
    expect(formatCellValue([], 'xm')).toBe('—');
    expect(formatCellValue({}, 'xm')).toBe('—');
    expect(formatCellValue(['A', 'B'], 'deptName')).toBe('—');
  });
  it('trắng/Infinity/NaN (số và chuỗi) là thiếu dữ liệu', () => {
    expect(formatCellValue('   ', 'xm')).toBe('—');
    expect(formatCellValue(Infinity, 'ghf')).toBe('—');
    expect(formatCellValue(-Infinity, 'sl')).toBe('—');
    expect(formatCellValue(NaN, 'ghf')).toBe('—');
    expect(formatCellValue('Infinity', 'ghf')).toBe('—');
    expect(formatCellValue(' NaN ', 'xm')).toBe('—');
    expect(formatNumber(Infinity)).toBe('—');
    expect(formatCurrencyVND(NaN)).toBe('—');
  });
  it('bool sai lớp key mã/tiền/số lượng/trạng thái -> —, cột cờ thật giữ Có/Không', () => {
    expect(formatCellValue(true, 'zt')).toBe('—');
    expect(formatCellValue(false, 'isSynch')).toBe('—');
    expect(formatCellValue(true, 'ghf')).toBe('—');
    expect(formatCellValue(true, 'ypdm')).toBe('—');
    expect(formatCellValue(true, 'Gender')).toBe('Có');
    expect(formatCellValue(false, 'IsOpenToOrg')).toBe('Không');
    expect(formatCellValue(true)).toBe('Có');
  });
  it('giá trị thật giữ nguyên: mã đệm, trạng thái/tiền đệm khớp nhãn, Date hợp lệ', () => {
    expect(formatCellValue(' KS01 ', 'ksdm')).toBe(' KS01 ');
    expect(formatCellValue(' 1 ', 'zt')).toBe('1 — Đang dùng');
    expect(formatCellValue(1, 'isSynch')).toBe('1 — Đã đồng bộ');
    expect(formatCellValue(' 10000 ', 'zje')).toBe('10.000');
    expect(formatCellValue(0, 'ghf')).toBe('0');
    expect(formatCellValue('0', 'zt')).toBe('0 — Ngừng dùng');
    expect(formatCellValue(new Date('2026-12-15T12:40:54Z'), 'ghrq')).toBe('15/12/2026 19:40:54');
    expect(formatCellValue(new Date('không-phải-ngày'), 'ghrq')).toBe('—');
  });
});
