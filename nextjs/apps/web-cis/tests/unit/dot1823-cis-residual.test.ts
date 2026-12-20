import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  filterByYzzt,
  yzztLabel,
  type DoctorAdvice,
} from '@/lib/manage-api';
import { normalizeNumericCode } from '@/lib/text-normalize';

/**
 * dot-1823 CIS residual (stacked dot-1816 7bc79e61f): lọc trạng thái
 * Yzzt phía client trong DoctorAdviceSearch còn so String thô, trong
 * khi nhãn yzztLabel và lọc BFF filterByYzzt đã chuẩn hoá
 * normalizeNumericCode từ dot-1743 — Yzzt '04'/'+4'/'4.0' từ JSON
 * cast hiện nhãn Dừng ở "Tất cả trạng thái" nhưng chọn lọc Dừng lại
 * trượt. Nay client dùng chung normalizeNumericCode; boolean/object
 * thành '' không khớp trạng thái nào. Source-lock
 * dot-1548/1597/1619/1631/1690 giữ nguyên văn.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1823 lọc Yzzt client khớp nhãn và BFF', () => {
  it('mã dạng khác: nhãn, lọc BFF và predicate client cùng đọc một mã', () => {
    for (const v of ['04', '+4', '4.0', '4.', ' 04 ']) {
      expect(yzztLabel(v, { Yzlb: 'Dài hạn', Zxsj: null }), v).toBe('Dừng');
      expect(normalizeNumericCode(v), v).toBe('4');
    }
    const advice = [
      { Yzzt: '04' },
      { Yzzt: '+4' },
      { Yzzt: '4.0' },
      { Yzzt: 4 },
      { Yzzt: 3 },
    ] as unknown as DoctorAdvice[];
    expect(filterByYzzt(advice, 4)).toHaveLength(4);
    // Predicate client đúng như DoctorAdviceSearch sau fix.
    expect(
      advice.filter((r) => normalizeNumericCode(r?.Yzzt) === '4'),
    ).toHaveLength(4);
    // Predicate cũ String thô chỉ khớp dòng số 4 thật.
    expect(
      advice.filter(
        (r) => String((r as { Yzzt?: unknown })?.Yzzt ?? '').trim() === '4',
      ),
    ).toHaveLength(1);
  });

  it('sai kiểu fail-closed: boolean/object/thiếu không khớp trạng thái', () => {
    for (const bad of [true, false, {}, [], null, undefined, NaN]) {
      expect(normalizeNumericCode(bad)).toBe('');
      for (const status of ['0', '1', '2', '3', '4']) {
        expect(normalizeNumericCode(bad) === status).toBe(false);
      }
    }
    // Mã lạ/thập phân giữ nguyên văn, không ép vào trạng thái gần nhất.
    expect(normalizeNumericCode('4.5')).toBe('4.5');
    expect(normalizeNumericCode('09')).toBe('9');
  });

  it('DoctorAdviceSearch dùng normalizeNumericCode, hết String thô', () => {
    const comp = src('components/DoctorAdviceSearch.tsx');
    expect(comp).toContain('normalizeNumericCode,');
    expect(comp).toContain(
      "rows.filter((r) => normalizeNumericCode(r?.Yzzt) === status)",
    );
    expect(comp).not.toContain("String(r?.Yzzt ?? '').trim() === status");
    // Nhãn ô trạng thái giữ nguyên đường yzztLabel đã chuẩn hoá.
    expect(comp).toContain('yzztLabel(r.Yzzt, r)');
  });
});
