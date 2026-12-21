import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sysUserUpstreamRows, usersPageState } from '@/lib/users-page';

/**
 * dot-2197 partial-fix150 (verify190) — trang người dùng web-cis
 * fail-closed hai tầng theo spec thật:
 * - .NET HIS.BaseAPI SysUserController.GetPagintionUserListAsync
 *   BusResult<PageResponseRow<List<SysUserVO>>> (total int, rows
 *   List object); SysUserDmnService -> GetJoinOrderbyPageList ->
 *   ToPageListAsync(PageIndexOffset(offset,limit)=offset/limit+1,
 *   limit, total) nên rows.length = min(limit, max(0,total-start)),
 *   start=floor(offset/limit)*limit. (dot-2262 sửa kết luận cũ:
 *   rows luôn mảng ToPageListAsync nên rows=null kể cả total=0
 *   là lệch spec, không còn cho qua thành [].)
 * - BFF GET /api/nguoi-dung usersOk(rows,total): không lọc khoa
 *   nguyên trang vendor; lọc khoa slice(offset,offset+limit),
 *   total=filtered.length. Client offset căn limit nên
 *   data.length = min(limit, max(0,total-offset)).
 * Trước: BFF + client lọc lặng dòng rác (objectRows/filter) và
 * safeCount đọc/nâng total hỏng thành tổng/rỗng giả.
 */
const ROWS = [
  { account: '000000', name: 'Quan tri', departmentCode: 'KS01' },
  { account: 'bs01', name: null, departmentCode: null },
];
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-2197 sysUserUpstreamRows (BFF lib/users)', () => {
  it('trang đúng spec giữ nguyên, kể cả field nullable trong dòng', () => {
    expect(sysUserUpstreamRows({ total: 7, rows: ROWS }, 0, 2)).toEqual(ROWS);
    expect(sysUserUpstreamRows({ total: 7, rows: [ROWS[0]] }, 6, 2)).toEqual([ROWS[0]]);
    // offset không căn: PageIndexOffset chia nguyên -> start=4.
    expect(sysUserUpstreamRows({ total: 7, rows: ROWS }, 5, 2)).toEqual(ROWS);
    expect(sysUserUpstreamRows({ total: 1500, rows: ROWS }, 0, 2)).toEqual(ROWS);
  });

  it('rỗng thật []/0 và trang vượt cuối []/total>0 hợp lệ; rows=null/total=0 lệch spec (dot-2262)', () => {
    expect(sysUserUpstreamRows({ total: 0, rows: [] }, 0, 10)).toEqual([]);
    expect(sysUserUpstreamRows({ total: 0, rows: null }, 0, 10)).toBeNull();
    expect(sysUserUpstreamRows({ total: 7, rows: [] }, 10, 10)).toEqual([]);
  });

  it('dòng rác không còn lọc lặng -> null', () => {
    for (const bad of [null, 5, 'x', [{ account: 'a' }], undefined, true]) {
      expect(
        sysUserUpstreamRows({ total: 2, rows: [ROWS[0], bad] }, 0, 2),
      ).toBeNull();
    }
  });

  it('total sai kiểu/âm/thập phân/thiếu -> null, không safeCount giả', () => {
    for (const total of ['7', ' 7 ', '+7', '1 000', 7.5, -1, NaN, Infinity, null, true, {}, undefined]) {
      expect(sysUserUpstreamRows({ total, rows: ROWS }, 0, 2)).toBeNull();
    }
    expect(sysUserUpstreamRows({ rows: ROWS }, 0, 2)).toBeNull();
  });

  it('rows thiếu/không mảng/null kèm total>0/trang ngắn/dài -> null', () => {
    expect(sysUserUpstreamRows({ total: 0 }, 0, 10)).toBeNull();
    expect(sysUserUpstreamRows({ total: 7, rows: null }, 0, 10)).toBeNull();
    expect(sysUserUpstreamRows({ total: 7, rows: {} }, 0, 10)).toBeNull();
    // Trang ngắn: total còn mà rows ít hơn cửa sổ (mất dòng im lặng cũ).
    expect(sysUserUpstreamRows({ total: 7, rows: [ROWS[0]] }, 0, 10)).toBeNull();
    expect(sysUserUpstreamRows({ total: 7, rows: [] }, 0, 10)).toBeNull();
    // Trang dài hơn limit/total: total nhỏ hơn số dòng từng bị nâng giả.
    expect(sysUserUpstreamRows({ total: 1, rows: ROWS }, 0, 10)).toBeNull();
    expect(sysUserUpstreamRows({ total: 7, rows: ROWS }, 0, 1)).toBeNull();
    expect(sysUserUpstreamRows(null, 0, 10)).toBeNull();
    expect(sysUserUpstreamRows({ total: 0, rows: [] }, -1, 10)).toBeNull();
    expect(sysUserUpstreamRows({ total: 0, rows: [] }, 0, 0)).toBeNull();
  });
});

describe('dot-2197 usersPageState (UsersClient)', () => {
  const ok = (data: unknown, total: unknown) => ({ ok: true, data, total });

  it('payload đúng spec giữ nguyên data/total (bảng + gom khoa)', () => {
    expect(usersPageState(ok(ROWS, 2), 0, 5)).toEqual({ data: ROWS, total: 2 });
    expect(usersPageState(ok(ROWS, 7), 5, 5)).toEqual({ data: ROWS, total: 7 });
    expect(usersPageState(ok(ROWS, 202), 200, 100)).toEqual({ data: ROWS, total: 202 });
  });

  it('rỗng thật []/0 và trang vượt cuối []/total>0 hợp lệ', () => {
    expect(usersPageState(ok([], 0), 0, 5)).toEqual({ data: [], total: 0 });
    expect(usersPageState(ok([], 7), 10, 5)).toEqual({ data: [], total: 7 });
  });

  it('dòng rác/total hỏng/trang ngắn-dài/ok sai -> null', () => {
    for (const bad of [null, 5, 'x', [ROWS[0]], undefined, true]) {
      expect(usersPageState(ok([ROWS[0], bad], 2), 0, 5)).toBeNull();
    }
    for (const total of ['7', 7.5, -1, NaN, null, true, undefined]) {
      expect(usersPageState(ok(ROWS, total), 0, 5)).toBeNull();
    }
    expect(usersPageState(ok([ROWS[0]], 7), 0, 5)).toBeNull();
    expect(usersPageState(ok([], 7), 0, 5)).toBeNull();
    expect(usersPageState(ok(ROWS, 1), 0, 5)).toBeNull();
    expect(usersPageState({ ok: false, data: ROWS, total: 7 }, 0, 5)).toBeNull();
    expect(usersPageState({ data: ROWS, total: 7 }, 0, 5)).toBeNull();
    expect(usersPageState(null, 0, 5)).toBeNull();
    // Offset không căn limit là lỗi caller, không đoán cửa sổ.
    expect(usersPageState(ok(ROWS, 7), 3, 5)).toBeNull();
  });

  it('wiring: client/BFF bỏ objectRows+safeCount, qua users-page', () => {
    const client = src('app/nguoi-dung/UsersClient.tsx');
    expect(client).toContain('usersPageState<UserRow>(body, (page - 1) * pageSize, pageSize)');
    expect(client).toContain('usersPageState<UserRow>(body, offset, 100)');
    expect(client).not.toContain('objectRows<');
    expect(client).not.toContain('safeCount(');
    const bff = src('lib/users.ts');
    // dot-2255: BFF chuyển sang SysUserPageDataSchema(offset,limit)
    // (danh tính + slice trong schema), bỏ checkedUpstreamRows.
    expect(bff).toContain('SysUserPageDataSchema(0, DEPT_FILTER_FETCH_LIMIT)');
    expect(bff).toContain('SysUserPageDataSchema(offset, limit)');
    expect(bff).not.toContain('safeCount(');
    expect(bff).not.toContain('.filter(\n      (r) => r !== null');
  });
});
