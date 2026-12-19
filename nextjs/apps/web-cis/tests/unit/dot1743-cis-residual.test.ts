import { describe, expect, it } from 'vitest';
import { ztLabel, lockText } from '@/app/nguoi-dung/UsersClient';
import { sexLabel, zybzLabel } from '@/components/InpatientInfoSearch';
import { hasUserInfoPayload } from '@/lib/baseapi';
import { parseAge, parseRyrqCalendarDate } from '@/lib/drg-group';
import {
  filterDrugUsage,
  joinFormulationUsage,
  parseYplxFilter,
  yplxLabel,
} from '@/lib/drug-usage-dict';
import {
  filterByYzzt,
  ghztLabel,
  PacsDeptSchema,
  yzztLabel,
  type DoctorAdvice,
} from '@/lib/manage-api';
import {
  formatRoundingDate,
  roundingStatus,
  roundingStatusText,
} from '@/lib/rounding-list';
import {
  hasConflictingQueryValue,
  normalizeNumericCode,
} from '@/lib/text-normalize';
import type { DrugUsage } from '@his-next/shared-types';

/**
 * dot-1743 residual (stacked dot-1732): Sex DRG đã chuẩn hoá mã enum
 * nguyên '01'/'+1'/'1.0'/'1.' (dot-1713/1732) nhưng các mã enum khác
 * còn so nguyên văn — yplx/ghzt/yzzt/zybz/sex/zt/locked/yjbz cùng
 * giá trị thành "không rõ", lọc trượt, bệnh nhân đã ra viện hiện
 * đang nằm. Nay normalizeNumericCode dùng chung; mã định danh có
 * số 0 đầu thật (yfCode '008') không bị chuẩn hoá. Kèm residual
 * verify dot-1727 §5 ('+0'/'-0', ngoặc đơn) + Age '25.0' + ngày
 * rounding 1 chữ số/slash.
 */
describe('dot-1743 mã enum số nguyên dạng khác', () => {
  it('normalizeNumericCode chỉ chuẩn hoá dạng nguyên thập phân', () => {
    expect(normalizeNumericCode('01')).toBe('1');
    expect(normalizeNumericCode('+1')).toBe('1');
    expect(normalizeNumericCode('1.0')).toBe('1');
    expect(normalizeNumericCode('1.')).toBe('1');
    expect(normalizeNumericCode('-0')).toBe('0');
    expect(normalizeNumericCode(' 02 ')).toBe('2');
    expect(normalizeNumericCode('1.5')).toBe('1.5');
    expect(normalizeNumericCode('abc')).toBe('abc');
    expect(normalizeNumericCode(true)).toBe('');
    expect(normalizeNumericCode(null)).toBe('');
  });

  it('yplx: parse/nhãn/lọc/chủ đạo cùng một mã', () => {
    for (const v of ['01', '+1', '1.0', '1.', ' 01 ']) {
      expect(parseYplxFilter(v), v).toBe('1');
      expect(yplxLabel(v), v).toBe('Thuốc tây');
    }
    expect(yplxLabel('02')).toBe('Thuốc đông y');
    expect(yplxLabel('03')).toBe('Chưa rõ loại');
    const rows: DrugUsage[] = [
      { yfId: 'a', yfCode: '008', yfmc: 'A', py: '', px: 1, yplx: '01', zt: '1' },
      { yfId: 'b', yfCode: '6', yfmc: 'B', py: '', px: 1, yplx: '2', zt: '1' },
    ];
    expect(filterDrugUsage(rows, '', '1')).toHaveLength(1);
    const [joined] = joinFormulationUsage(
      [{ jxCode: '1', yfCode: '008,6', zt: '1' }],
      rows,
    );
    // yfCode '008' giữ nguyên văn (mã định danh), yplx chuẩn hoá.
    expect(joined?.yfCodes).toEqual(['008', '6']);
    expect(joined?.yplxValues).toEqual(['1', '2']);
  });

  it('ghzt/yzzt: nhãn + lọc đọc được dạng khác, mã lạ giữ nguyên văn', () => {
    expect(ghztLabel('01')).toBe('Đã quyết toán');
    expect(ghztLabel('+2')).toBe('Đã trả');
    expect(ghztLabel('0.0')).toBe('Chờ quyết toán');
    expect(ghztLabel('09')).toBe('Không rõ (09)');
    expect(yzztLabel('+3', { Yzlb: 'Dài hạn', Zxsj: null })).toBe('Duyệt');
    expect(yzztLabel('04', { Yzlb: 'Dài hạn', Zxsj: null })).toBe('Dừng');
    expect(yzztLabel('3.0')).toBe('Đã lệnh dừng/hủy');
    const advice = [
      { Yzzt: '04' },
      { Yzzt: 3 },
      { Yzzt: '+4' },
    ] as unknown as DoctorAdvice[];
    expect(filterByYzzt(advice, 4)).toHaveLength(2);
  });

  it('zybz/sex/zt/locked/yjbz: không hiện sai trạng thái', () => {
    expect(roundingStatus({ zybz: '03' } as never)).toBe('discharged');
    expect(roundingStatus({ zybz: '+3' } as never)).toBe('discharged');
    expect(roundingStatus({ zybz: '01' } as never)).toBe('in');
    expect(roundingStatusText({ zybz: '3.0' } as never)).toBe(
      'Đã ra viện (mã 3)',
    );
    expect(sexLabel('01')).toBe('Nam');
    expect(sexLabel('+2')).toBe('Nữ');
    expect(zybzLabel('03')).toBe('Đã xuất viện (mã 3)');
    expect(ztLabel('01')).toBe('Đang dùng');
    expect(ztLabel('00')).toBe('Ngừng dùng');
    expect(lockText('01')).toBe('Đã khóa');
    expect(lockText('0.0')).toBe('Không khóa');
    expect(PacsDeptSchema.parse({ yjbz: ' 1 ' }).yjbz).toBe(true);
    expect(PacsDeptSchema.parse({ yjbz: '01' }).yjbz).toBe(true);
    expect(PacsDeptSchema.parse({ yjbz: '00' }).yjbz).toBe(false);
    expect(PacsDeptSchema.parse({ yjbz: '2' }).yjbz).toBeNull();
  });
});

describe('dot-1743 GetUserInfo/Age/ngày rounding', () => {
  it("'+0'/'-0'/ngoặc đơn không phải danh tính, mã thật giữ nguyên", () => {
    expect(hasUserInfoPayload('+0')).toBe(false);
    expect(hasUserInfoPayload('-0')).toBe(false);
    expect(hasUserInfoPayload("'null'")).toBe(false);
    expect(hasUserInfoPayload("'true'")).toBe(false);
    expect(hasUserInfoPayload("'0'")).toBe(false);
    expect(hasUserInfoPayload({ a: '+0' })).toBe(false);
    expect(hasUserInfoPayload('000000')).toBe(true);
    expect(hasUserInfoPayload("'000000'")).toBe(true);
    expect(hasUserInfoPayload({ userId: '000000' })).toBe(true);
    // Verify dot-1732 §5: successFlag/chuỗi trạng thái trần khác.
    expect(hasUserInfoPayload({ successFlag: 1 })).toBe(false);
    expect(hasUserInfoPayload('done')).toBe(false);
    expect(hasUserInfoPayload('valid')).toBe(false);
    expect(hasUserInfoPayload('authenticated')).toBe(false);
  });

  it('hasConflictingQueryValue mảng rỗng không mâu thuẫn (verify dot-1732 §5)', () => {
    expect(hasConflictingQueryValue([])).toBe(false);
    expect(hasConflictingQueryValue(['001', '002'])).toBe(true);
  });

  it('Ryrq offset validate + a.m./tab/offset chỉ giờ (verify dot-1732 §5)', () => {
    expect(parseRyrqCalendarDate('2024-10-16 08:30+99:99')).toBeNull();
    expect(parseRyrqCalendarDate('2024-10-16 08:30+07')).toEqual({
      year: 2024,
      month: 10,
      day: 16,
    });
    expect(parseRyrqCalendarDate('10/16/2024 8:30 a.m.')).toEqual({
      year: 2024,
      month: 10,
      day: 16,
    });
    expect(parseRyrqCalendarDate('2024-10-16\t08:30')).toEqual({
      year: 2024,
      month: 10,
      day: 16,
    });
    expect(parseRyrqCalendarDate('2024-10-16  08:30')).toEqual({
      year: 2024,
      month: 10,
      day: 16,
    });
  });

  it("Age '25.0 tuoi' là 25, '25.5' vẫn null", () => {
    expect(parseAge('25.0 tuoi')).toBe(25);
    expect(parseAge('25. tuoi')).toBe(25);
    expect(parseAge('25 tuoi')).toBe(25);
    expect(parseAge('25.5 tuoi')).toBeNull();
  });

  it('ngày rounding 1 chữ số/slash YMD hiện dd/mm/yyyy, hỏng giữ nguyên', () => {
    expect(formatRoundingDate('2024-10-6')).toBe('06/10/2024');
    expect(formatRoundingDate('2024/10/16 08:30:00')).toBe('16/10/2024');
    expect(formatRoundingDate('2024-10-16 08:30:00')).toBe('16/10/2024');
    expect(formatRoundingDate('2024-02-30')).toBe('2024-02-30');
    expect(formatRoundingDate('2024-10-16 25:99')).toBe('2024-10-16 25:99');
  });
});
