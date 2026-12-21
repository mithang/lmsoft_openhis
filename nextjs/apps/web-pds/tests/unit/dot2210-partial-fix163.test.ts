import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { usersPageState } from '@/lib/users-page';

/**
 * dot-2210 partial-fix163 (verify203) — trang người dùng web-pds
 * fail-closed hai tầng theo spec thật:
 * - .NET HIS.BaseAPI SysUserController.GetPagintionUserListAsync
 *   BusResult<PageResponseRow<List<SysUserVO>>> (total int, rows
 *   List object); SysUserDmnService -> GetJoinOrderbyPageList ->
 *   ToPageListAsync(PageIndexOffset(offset,limit)=offset/limit+1,
 *   limit, total) nên rows.length = min(limit, max(0,total-start)),
 *   start=floor(offset/limit)*limit. (dot-2210: rows=null chỉ
 *   hợp lệ total=0; dot-2260 siết rows null fail mọi total và
 *   chuyển kiểm BFF vào SysUserPageDataSchema lib/users.ts —
 *   describe sysUserUpstreamRows cũ gỡ, khóa ở
 *   dot2260-partial-fix212.test.ts.)
 * - BFF GET /api/nguoi-dung usersOk(rows,total): không lọc khoa
 *   nguyên trang vendor; lọc khoa slice(offset,offset+limit),
 *   total=filtered.length. Client offset căn limit nên
 *   data.length = min(limit, max(0,total-offset)).
 * Trước: BFF `page.rows ?? []` nuốt null/thiếu + không kiểm cửa
 * sổ; client objectRows lọc lặng dòng rác, safeCount lùi total
 * hỏng thành tổng/rỗng giả.
 */
const ROWS = [
  { account: '000000', name: 'Quan tri', departmentCode: 'KS01' },
  { account: 'bs01', name: null, departmentCode: null },
];
const src = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-2210 usersPageState (UsersClient)', () => {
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
    const client = src('app/he-thong/UsersClient.tsx');
    expect(client).toContain('usersPageState<UserRow>(body, (page - 1) * pageSize, pageSize)');
    expect(client).toContain('usersPageState<UserRow>(body, offset, 100)');
    expect(client).not.toContain('objectRows');
    expect(client).not.toContain('safeCount(');
    const bff = src('lib/users.ts');
    // dot-2260: kiểm BFF ở SysUserPageDataSchema(offset,limit).
    expect(bff).toContain('SysUserPageDataSchema(0, DEPT_FILTER_FETCH_LIMIT)');
    expect(bff).toContain('SysUserPageDataSchema(offset, limit)');
    expect(bff).not.toContain('safeCount(');
    expect(bff).not.toContain('page.rows ?? []');
    expect(bff).not.toContain('.filter(\n      (r) => r !== null');
  });
});
