import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parityTotalOf } from '@/components/MrmsParity';

// dot-2108 (partial-fix63): parity records/total + error guard.
// dot-2176 (partial-fix129): semantics đổi fail-closed theo spec
// ParityPaging/Pagination.cs — records int tổng bản ghi, total là
// số trang (không fallback), records < dòng không Math.max nâng
// giả mà lỗi tường minh. Chi tiết ở dot2176-partial-fix129.test.ts.
const PAGED = '/api/MainRecord/GetGridList';
describe('dot-2108 mrms parity total guard (partial-fix63)', () => {
  it('records nguyên hợp lệ giữ nguyên, rỗng thật 0', () => {
    expect(parityTotalOf({ rows: [{}, {}], records: 300, total: 15, page: 1 }, [{}, {}], PAGED)).toBe(300);
    expect(parityTotalOf({ rows: [], records: 0, total: 0, page: 1 }, [], PAGED)).toBe(0);
    expect(parityTotalOf({ rows: [{}], records: 1, total: 1, page: 1 }, [{}], PAGED)).toBe(1);
  });
  it('records hỏng/thiếu/chuỗi/nhỏ hơn dòng -> lỗi, không thử total/lùi dòng', () => {
    expect(() => parityTotalOf({ rows: [{}], records: '42' }, [{}], PAGED)).toThrow('tổng số dòng');
    expect(() => parityTotalOf({ rows: [{}, {}, {}], records: 2 }, [{}, {}, {}], PAGED)).toThrow('tổng số dòng');
    expect(() => parityTotalOf({ rows: [{}], records: 'abc', total: 9 }, [{}], PAGED)).toThrow('tổng số dòng');
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 2.5, 1e21, '9'.repeat(400), {}, undefined]) {
      expect(() => parityTotalOf({ rows: [{}], records: bad, total: bad }, [{}], PAGED)).toThrow('tổng số dòng');
    }
    expect(() => parityTotalOf(null, [{}, {}], PAGED)).toThrow('dòng dữ liệu');
    // Mảng trần hợp lệ (endpoint list) tổng = số dòng; dòng rác bị
    // lọc lặng làm raw dài hơn rows -> lỗi.
    expect(parityTotalOf([{ a: 1 }], [{ a: 1 }], '/api/MrFee/GetFeeOne')).toBe(1);
    expect(() => parityTotalOf([{ a: 1 }, null], [{ a: 1 }], '/api/MrFee/GetFeeOne')).toThrow('dòng dữ liệu');
  });
  it('callParity/UserDetail error guard, không còn ||/?? trần', () => {
    const parity = readFileSync(join(process.cwd(), 'src/components/MrmsParity.tsx'), 'utf8');
    expect(parity).not.toContain('json?.error ||');
    const detail = readFileSync(
      join(process.cwd(), 'src/app/he-thong/nguoi-dung/[account]/UserDetailClient.tsx'), 'utf8');
    expect(detail).not.toContain('body?.error ??');
  });
});
