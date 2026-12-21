import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { usersPageState } from '@/app/to-chuc/nguoi-dung/UsersClient';
import { staffPageState } from '@/app/to-chuc/nhan-vien/StaffClient';

// dot-2104 (partial-fix59): main load Users/Staff còn sót mẫu
// base-web dot-2054/sett bffCount — dòng không-object crash render,
// total/count Infinity/âm/lẻ/1e21 phân trang + tổng giả.
describe('dot-2104 usersPageState (web-base-hosp)', () => {
  it('lọc dòng không-object, total thật > trang giữ nguyên', () => {
    const st = usersPageState(
      [{ account: 'a' }, null, 5, 'x', [{ account: 'b' }], { account: 'b' }],
      25,
    );
    expect(st.rows).toHaveLength(2);
    expect(st.total).toBe(25);
    expect(usersPageState([{ account: 'a' }], 0).total).toBe(1);
  });

  it('total Infinity/NaN/âm/lẻ/chuỗi/1e21 lùi số dòng thật', () => {
    const rows = [{ account: 'a' }, { account: 'b' }];
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -5, 2.5, '25', 1e21, null]) {
      expect(usersPageState(rows, bad).total).toBe(2);
    }
    expect(usersPageState(null, 25)).toEqual({ rows: [], total: 25 });
  });

  it('staff: total=dòng thật, distinct/upstream ngoài cận BFF lùi', () => {
    const rows = [{ code: 'A' }, null, 'x', [{ code: 'B' }], { code: 'B' }];
    expect(staffPageState(rows, 2, 14)).toMatchObject({
      total: 2, distinctPeople: 2, upstreamTotal: 14,
    });
    expect(staffPageState(rows, 2, 14).rows).toHaveLength(2);
    for (const bad of [Number.POSITIVE_INFINITY, Number.NaN, -1, 1.5, '2', 99]) {
      expect(staffPageState(rows, bad, 14).distinctPeople).toBe(0);
    }
    for (const bad of [Number.POSITIVE_INFINITY, -5, 2.5, '14', 1]) {
      expect(staffPageState(rows, 1, bad).upstreamTotal).toBe(2);
    }
    expect(staffPageState(null, 1, 1)).toEqual({
      rows: [], total: 0, distinctPeople: 0, upstreamTotal: 1,
    });
  });

  it('error object không thành [object Object] (source lock)', () => {
    const src = readFileSync(join(process.cwd(), 'src/app/to-chuc/nguoi-dung/UsersClient.tsx'), 'utf8');
    expect(src).toContain("typeof body?.error === 'string' && body.error.trim()");
    expect(src).not.toContain('body?.error ??');
  });
});
