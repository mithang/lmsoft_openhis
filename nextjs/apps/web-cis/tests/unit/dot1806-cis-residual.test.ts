import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  drugUsageCode,
  drugUsageRowKey,
  joinedUsageNames,
} from '@/lib/drug-usage-dict';

/**
 * dot-1806 CIS residual (stacked dot-1795 98d3e4625): rows từ điển
 * cách dùng qua JSON cast + objectRows chỉ bảo đảm object, nên
 * yfCode số/object/thiếu làm `r.yfCode.trim()` vỡ cả bảng (khóa
 * dòng + nút Chép mã), trùng yfCode trùng khóa React, và
 * yfNames/yfCodes không phải mảng/phần tử lệch kiểu làm
 * `r.yfNames.map((n) => (n ?? '').trim())` vỡ bảng dạng bào chế.
 * Chuẩn hoá ở biên client như nullableStr BFF dot-1775; mã thật
 * (chuỗi đệm/số) giữ nguyên hành vi chép/khóa cũ.
 * Source-lock dot-1548/1597/1619/1631/1690 giữ nguyên văn.
 */
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1806 mã cách dùng lệch kiểu không vỡ bảng', () => {
  it('drugUsageCode: chuỗi đệm/số hữu hạn là mã, sai kiểu thành rỗng', () => {
    expect(drugUsageCode(' 00001 ')).toBe('00001');
    expect(drugUsageCode(5)).toBe('5');
    expect(drugUsageCode(0)).toBe('0');
    for (const bad of [undefined, null, true, {}, [], ['5'], NaN, Infinity, '   ']) {
      expect(drugUsageCode(bad)).toBe('');
    }
  });

  it('drugUsageRowKey: trùng mã/thiếu mã vẫn duy nhất theo vị trí', () => {
    const rows = [{ yfCode: '5' }, { yfCode: ' 5 ' }, { yfCode: 5 }, {}, { yfCode: {} }];
    const keys = rows.map((r, i) => drugUsageRowKey(r, i));
    expect(keys).toEqual(['5-0', '5-1', '5-2', 'row-3', 'row-4']);
    expect(new Set(keys).size).toBe(keys.length);
    expect(drugUsageRowKey(null, 0)).toBe('row-0');
    expect(drugUsageRowKey(undefined, 2)).toBe('row-2');
  });

  it('joinedUsageNames: tên/mã lệch kiểu lùi mã cùng vị trí hoặc —', () => {
    expect(
      joinedUsageNames({ yfNames: ['Uong', null, '  ', 7, {}], yfCodes: ['5', '402', '601', '9', '10'] }),
    ).toBe('Uong, 402, 601, 7, 10');
    expect(joinedUsageNames({ yfNames: [null, {}], yfCodes: [null, []] })).toBe('—, —');
    expect(joinedUsageNames({ yfNames: 'Uong', yfCodes: '5' })).toBe('—');
    expect(joinedUsageNames({})).toBe('—');
    expect(joinedUsageNames(null)).toBe('—');
    expect(joinedUsageNames(undefined)).toBe('—');
  });

  it('component dùng helper, không còn trim/map trực tiếp trên row cast', () => {
    const code = src('components/DrugUsageDictionary.tsx');
    expect(code).toContain('getRowKey={(r, i) => drugUsageRowKey(r, i)}');
    expect(code).toContain('const code = drugUsageCode(r.yfCode);');
    expect(code).toContain('disabled={!code}');
    expect(code).toContain('void copyYfCode(code)');
    expect(code).toContain('{joinedUsageNames(r)}');
    expect(code).not.toContain('r.yfCode.trim()');
    expect(code).not.toContain('r.yfNames.map');
  });
});
