import { describe, expect, it } from 'vitest';
import { flagLabel } from '@/lib/catalog';
import { mrmsEnumLabel } from '@/lib/mrms-enum-format';
import { normalizeGrid, normalizeRole, normalizeSysLog } from '@/lib/sso-admin';

describe('dot-2056 partial-fix18 (web-mrms)', () => {
  it('flagLabel: đệm trim, rác —, mã lạ giữ', () => {
    expect(flagLabel(' 1 ')).toBe('Có');
    expect(flagLabel(['1'])).toBe('—');
    expect(flagLabel({})).toBe('—');
    expect(flagLabel(Number.POSITIVE_INFINITY)).toBe('—');
    expect(flagLabel('   ')).toBe('—');
    expect(flagLabel('2')).toBe('Mã 2');
    expect(flagLabel(true)).toBe('Có');
  });
  it('mrmsEnumLabel: mảng/object/bool/Infinity/trắng ở cột enum -> rỗng; cột lạ null', () => {
    expect(mrmsEnumLabel(['1'], 'zybz')).toBe('');
    expect(mrmsEnumLabel({}, 'xb')).toBe('');
    expect(mrmsEnumLabel(true, 'bazt')).toBe('');
    expect(mrmsEnumLabel(Number.POSITIVE_INFINITY, 'recordstu')).toBe('');
    expect(mrmsEnumLabel('   ', 'zybz')).toBe('');
    expect(mrmsEnumLabel(' 1 ', 'zybz')).toBe('Đang nội trú');
    expect(mrmsEnumLabel({}, 'zyh')).toBeNull();
    expect(mrmsEnumLabel('Xuất viện', 'zybz')).toBeNull();
  });
  it('sso-admin scalar + normalizeGrid kẹp đếm', () => {
    const log = normalizeSysLog({ id: ['1'], account: {}, date: '   ' });
    expect(log.id).toBe('');
    expect(log.account).toBeNull();
    expect(log.date).toBeNull();
    expect(normalizeRole({ px: Number.NaN }).px).toBeNull();
    const grid = normalizeGrid({ rows: [{}, {}], total: -5, page: 0, records: Number.POSITIVE_INFINITY }, (r) => r);
    expect(grid.total).toBe(1);
    expect(grid.page).toBe(1);
    expect(grid.records).toBe(2);
    // dot-2113: lẻ không còn floor thành trang/tổng giả — lùi fallback (mẫu dot-2111).
    expect(normalizeGrid({ rows: [], total: 3.9, page: 2.5, records: 7.2 }, (r) => r)).toMatchObject({ total: 1, page: 1, records: 0 });
  });
});
