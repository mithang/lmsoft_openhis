import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { usersPageState } from '@/app/he-thong/nguoi-dung/UsersClient';

// dot-2104 (partial-fix59): main load Users/Staff còn sót mẫu
// base-web dot-2054/sett bffCount — dòng không-object crash render,
// total/count Infinity/âm/lẻ/1e21 phân trang + tổng giả.
// dot-2170 (partial-fix123): usersPageState chuyển fail-closed như
// ssoAdminGridState dot-2165/usersPageState dot-2168/2169 — dòng
// rác/total hỏng/total < dòng thật là null (lỗi tường minh), không
// lọc/fallback/Math.max nữa; staffPageState (emr) giữ mẫu dot-2104
// (residual riêng, ngoài cụm này).
describe('dot-2104 usersPageState (web-mrms)', () => {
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

  it('error object không thành [object Object] (source lock)', () => {
    const src = readFileSync(join(process.cwd(), 'src/app/he-thong/nguoi-dung/UsersClient.tsx'), 'utf8');
    expect(src).toContain("typeof body?.error === 'string' && body.error.trim()");
    expect(src).not.toContain('body?.error ??');
  });
});
