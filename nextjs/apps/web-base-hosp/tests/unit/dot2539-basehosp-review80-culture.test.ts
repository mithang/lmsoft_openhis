import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

// dot-2539 (review80 slice3, X-11 culture vi-VN): parity gốc
// DecimalModelBinder/DecimalParseHelper (dot-decimal trước, vi-VN
// comma-decimal + '.' phân cách nghìn sau) và ngày dd/MM/yyyy
// (Program.cs vi-VN + ViDateTimeJsonConverter dd/MM trước ISO/US).
// Fail-closed: chuỗi mơ hồ/không tồn tại bị chặn, không đoán US,
// không hiện/gửi ngày 30/02 hay số tiền parse sai lặng lẽ.
vi.mock('@his-next/i18n', () => ({
  fieldLabel: (k: string) => k,
  formatCellValue: (v: unknown) => String(v ?? ''),
  friendlyErrorMessage: (e: unknown, fallback: string) => fallback,
  formatNumber: (v: number) => String(v),
}));

import {
  dateInputValue,
  fieldSubmitValue,
  antibioticKssEntity,
  antibioticRangeError,
  type BaseField,
} from '@/components/BaseCrudClient';
import {
  baseNumberFieldErrorKind,
  parseViDecimalText,
} from '@/lib/decimal-precision';
import { formatViDateDisplay, parseViDateToIso } from '@/lib/culture';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '../../src');
const crudSrc = readFileSync(join(appDir, 'components/BaseCrudClient.tsx'), 'utf8');
const dot160Src = readFileSync(join(appDir, 'components/BaseDot160Tools.tsx'), 'utf8');
const bhytSrc = readFileSync(
  join(appDir, 'app/du-lieu-co-ban/thuoc/MedicineBhytClient.tsx'),
  'utf8',
);
const roleSrc = readFileSync(join(appDir, 'app/to-chuc/vai-tro/RoleClient.tsx'), 'utf8');

describe('dot-2539 parseViDecimalText — DecimalParseHelper parity', () => {
  it('dot-decimal thắng trước: 1234.56 và 1.234 giữ nghĩa thập phân, không thành nghìn', () => {
    expect(parseViDecimalText('1234.56')).toBe('1234.56');
    expect(parseViDecimalText('1.234')).toBe('1.234');
    expect(parseViDecimalText('36.5')).toBe('36.5');
    expect(parseViDecimalText('1234')).toBe('1234');
    expect(parseViDecimalText('.5')).toBe('0.5');
    expect(parseViDecimalText('+5.')).toBe('5');
    expect(parseViDecimalText('-2,5')).toBe('-2.5');
  });

  it('vi-VN comma-decimal + nhóm nghìn đúng chuẩn -> canonical dot', () => {
    expect(parseViDecimalText('1234,56')).toBe('1234.56');
    expect(parseViDecimalText('1.234,56')).toBe('1234.56');
    expect(parseViDecimalText('1.234.567,89')).toBe('1234567.89');
    expect(parseViDecimalText(' 37,5 ')).toBe('37.5');
    expect(parseViDecimalText(',5')).toBe('0.5');
    expect(parseViDecimalText('5,')).toBe('5');
    // Nhóm nghìn nhiều dấu chấm không comma: stage2 vi-VN của gốc nhận.
    expect(parseViDecimalText('1.234.567')).toBe('1234567');
  });

  it('fail-closed: US grouped, nhóm sai, rác, hex, exponent-comma -> null', () => {
    for (const bad of [
      '1,234.56', '12.34,56', '1.234,56.7', '1,,5', '1..5', '1 234,56',
      '0x10', 'Infinity', 'NaN', '1,5e3', '', ' ', '.', ',', '+', '12a',
    ]) {
      expect(parseViDecimalText(bad), bad).toBeNull();
    }
  });
});

describe('dot-2539 guard + submit số tiền/giá nhận comma, chặn sai', () => {
  const price: BaseField = { name: 'dj', label: 'Đơn giá', type: 'number', step: 'any' };
  const qty: BaseField = { name: 'px', label: 'Thứ tự', type: 'number', step: '1' };

  it('baseNumberFieldErrorKind: comma hợp lệ qua, precision/âm/int vẫn chặn', () => {
    expect(baseNumberFieldErrorKind('any', '1.234,56')).toBeNull();
    expect(baseNumberFieldErrorKind('any', '37,5')).toBeNull();
    expect(baseNumberFieldErrorKind('1', '1.234')).toBe('integer'); // dot-first: 1.234 không phải 1234
    expect(baseNumberFieldErrorKind('any', '-1,5')).toBe('nonnegative');
    expect(baseNumberFieldErrorKind('any', '123456789,123456789')).toBe('precision');
    expect(baseNumberFieldErrorKind('any', '1,234.56')).toBe('nonnegative');
  });

  it('fieldSubmitValue gửi Number canonical, không NaN với comma', () => {
    expect(fieldSubmitValue(price, '1.234,56')).toEqual({ include: true, value: 1234.56 });
    expect(fieldSubmitValue(price, '1234.56')).toEqual({ include: true, value: 1234.56 });
    expect(fieldSubmitValue(qty, '5')).toEqual({ include: true, value: 5 });
  });

  it('kháng sinh liều comma vào entity + so khoảng đúng nghĩa vi-VN', () => {
    expect(antibioticKssEntity({ jlfwks: '0,5', jlfwjs: '1,5' })).toMatchObject({
      jlfwBegin: 0.5,
      jlfwEnd: 1.5,
    });
    expect(
      antibioticRangeError({ isKss: '1', jlfwks: '1,5', jlfwjs: '0,5' }),
    ).toContain('liều tối thiểu');
    expect(antibioticRangeError({ isKss: '1', jlfwks: '0,5', jlfwjs: '1,5' })).toBeNull();
  });

  it('caller thật dùng helper: YBBL canonical chuỗi gửi, pfj preview comma', () => {
    expect(dot160Src).toContain('parseViDecimalText(identityText(r[f.name]))');
    expect(bhytSrc).toContain('parseViDecimalText(pfj)');
  });
});

describe('dot-2539 ngày dd/MM/yyyy <-> yyyy-MM-dd fail-closed', () => {
  it('ISO preload + dd/MM/yyyy gốc đều về yyyy-MM-dd cho input date', () => {
    expect(dateInputValue('1990-01-02T00:00:00')).toBe('1990-01-02');
    expect(dateInputValue('1990-01-02 00:00:00')).toBe('1990-01-02');
    expect(dateInputValue('02/01/1990')).toBe('1990-01-02'); // dd/MM, không phải MM/dd
    expect(dateInputValue('2/1/1990')).toBe('1990-01-02');
    expect(dateInputValue('29/02/2024')).toBe('2024-02-29');
    expect(parseViDateToIso('31/12/2026 23:59:58')).toBe('2026-12-31');
  });

  it('ngày không tồn tại / mơ hồ US / rác -> rỗng, không đoán', () => {
    for (const bad of [
      '2026-02-30', '30/02/2026', '29/02/2025', '2026-13-01', '01/13/2026',
      '1990-01-02junk', '02-01-1990', '1990/01/02', '0000-01-01',
      '2026-01-02T25:00:00', '', 'abc',
    ]) {
      expect(dateInputValue(bad), bad).toBe('');
    }
    expect(dateInputValue(null)).toBe('');
    expect(dateInputValue({ a: 1 })).toBe('');
  });

  it('hiển thị dd/MM/yyyy chỉ từ ngày thật; submit chặn date state hỏng', () => {
    expect(formatViDateDisplay('2026-01-02 03:04:05')).toBe('02/01/2026');
    expect(formatViDateDisplay('02/01/2026')).toBe('02/01/2026');
    expect(formatViDateDisplay('2026-02-30')).toBe('—');
    expect(formatViDateDisplay('')).toBe('—');
    expect(roleSrc).toContain('auditDateDisplay'); // dot-2678: Role qua lib/audit-display (vẫn culture fail-closed)
    expect(crudSrc).toContain("f.type === 'date' && v !== '' && dateInputValue(v) !== v");
  });
});
