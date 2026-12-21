import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { usersPageState } from '@/app/to-chuc/nguoi-dung/UsersClient';
import { staffPageState } from '@/app/to-chuc/nhan-vien/StaffClient';

// dot-2104 (partial-fix59): main load Users/Staff còn sót mẫu
// base-web dot-2054/sett bffCount — dòng không-object crash render,
// total/count Infinity/âm/lẻ/1e21 phân trang + tổng giả.
// dot-2169 (partial-fix122): usersPageState chuyển fail-closed như
// web-or dot-2168 — dòng rác/total hỏng/total < dòng thật là null
// (lỗi tường minh), không lọc/fallback/Math.max nữa;
// dot-2171 (partial-fix124): staffPageState cũng fail-closed
// (xem dot2171-partial-fix124.test.ts).
describe('dot-2104 usersPageState (web-base-hosp)', () => {
  it('dòng không-object -> null, total thật > trang giữ nguyên', () => {
    expect(usersPageState(
      [{ account: 'a' }, null, 5, 'x', [{ account: 'b' }], { account: 'b' }],
      25,
    )).toBeNull();
    const st = usersPageState([{ account: 'a' }, { account: 'b' }], 25);
    expect(st?.rows).toHaveLength(2);
    expect(st?.total).toBe(25);
    expect(usersPageState([{ account: 'a' }], 0)).toBeNull();
    expect(usersPageState([], 0)).toEqual({ rows: [], total: 0 });
    expect(usersPageState([], 25)).toEqual({ rows: [], total: 25 });
  });

  it('total Infinity/NaN/âm/lẻ/chuỗi/1e21 -> null, không lùi số dòng', () => {
    const rows = [{ account: 'a' }, { account: 'b' }];
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -5, 2.5, '25', 1e21, null]) {
      expect(usersPageState(rows, bad)).toBeNull();
    }
    expect(usersPageState(null, 25)).toBeNull();
  });

  it('staff: đúng spec giữ nguyên, dòng rác/count ngoài cận BFF -> null', () => {
    const rows = [{ code: 'A' }, { code: 'B' }];
    expect(staffPageState(rows, 2, 2, 14)).toEqual({
      rows, total: 2, distinctPeople: 2, upstreamTotal: 14,
    });
    expect(staffPageState([{ code: 'A' }, null, 'x', [{ code: 'B' }]], 4, 2, 14)).toBeNull();
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 1.5, '2', 99]) {
      expect(staffPageState(rows, 2, bad, 14)).toBeNull();
    }
    for (const bad of [Number.POSITIVE_INFINITY, -5, 2.5, '14', 1]) {
      expect(staffPageState(rows, 2, 1, bad)).toBeNull();
    }
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 1.5, '2', 1, 3]) {
      expect(staffPageState(rows, bad, 2, 14)).toBeNull();
    }
    expect(staffPageState(null, 0, 0, 0)).toBeNull();
    expect(staffPageState([], 0, 0, 0)).toEqual({
      rows: [], total: 0, distinctPeople: 0, upstreamTotal: 0,
    });
    expect(staffPageState([], 0, 0, 14)).toEqual({
      rows: [], total: 0, distinctPeople: 0, upstreamTotal: 14,
    });
  });

  it('error object không thành [object Object] (source lock)', () => {
    const src = readFileSync(join(process.cwd(), 'src/app/to-chuc/nguoi-dung/UsersClient.tsx'), 'utf8');
    expect(src).toContain("typeof body?.error === 'string' && body.error.trim()");
    expect(src).not.toContain('body?.error ??');
  });
});
