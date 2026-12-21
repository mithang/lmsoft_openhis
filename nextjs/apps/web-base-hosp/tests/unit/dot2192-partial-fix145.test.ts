import { describe, expect, it } from 'vitest';
import { SysUserPageDataSchema, toPublicUser } from '@/lib/users';

// dot-2192 (verify185 partial-fix145): spec .NET truc tiep
// - HIS.BaseAPI SysUserController.GetPagintionUserListAsync:
//   BusResult<PageResponseRow<List<SysUserVO>>> SUCCESS vo dieu kien.
// - SysUserDmnService.GetPagintionUserList ->
//   BaseDmnService.GetJoinOrderbyPageList luon rows=
//   ToPageListAsync(PageIndexOffset(offset,limit),limit,totalNumber),
//   total=totalNumber (int C#, PageResponse.cs).
// - PageIndexOffset: offset>0&&limit>0 -> offset/limit+1 (chia
//   nguyen), nguoc lai 1 -> slice bo qua (pageIndex-1)*limit, khong
//   phai offset khi offset khong tron limit.
// Rows null/thieu, dong rac, total hong, lech slice = upstream hong
// -> fail-closed (route catch -> 502), khong `?? []` thanh rong gia.
// Rong that 0/[] va trang vuot cuoi []/total>0 giu nguyen.
const rows = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ account: `u${i}`, id: `id${i}` }));

describe('dot-2192 SysUserPageDataSchema invariant (web-base-hosp users.ts)', () => {
  it('dung spec: rong that, trang day/le, trang vuot cuoi, dept-fetch 0/1000', () => {
    expect(SysUserPageDataSchema(0, 20).parse({ rows: [], total: 0 }))
      .toMatchObject({ rows: [], total: 0 });
    expect(SysUserPageDataSchema(0, 20).parse({ rows: rows(7), total: 7 }).rows)
      .toHaveLength(7);
    expect(SysUserPageDataSchema(0, 20).parse({ rows: rows(20), total: 45 }).rows)
      .toHaveLength(20);
    expect(SysUserPageDataSchema(40, 20).parse({ rows: rows(5), total: 45 }).rows)
      .toHaveLength(5);
    // Trang vuot cuoi hop le.
    expect(SysUserPageDataSchema(60, 20).parse({ rows: [], total: 45 }))
      .toMatchObject({ rows: [], total: 45 });
    // Nhanh loc khoa: offset 0 limit 1000, total lon hon limit thi day 1000.
    expect(SysUserPageDataSchema(0, 1000).parse({ rows: rows(7), total: 7 }).rows)
      .toHaveLength(7);
    expect(SysUserPageDataSchema(0, 1000).parse({ rows: rows(1000), total: 1500 }).rows)
      .toHaveLength(1000);
    // Chi tiet user: offset 0 limit 10.
    expect(SysUserPageDataSchema(0, 10).parse({ rows: rows(1), total: 1 }).rows)
      .toHaveLength(1);
  });

  it('offset khong tron limit theo PageIndexOffset chia nguyen', () => {
    // offset 5/limit 20 -> pageIndex 1 -> slice tu dau, du 20 dong.
    expect(SysUserPageDataSchema(5, 20).parse({ rows: rows(20), total: 45 }).rows)
      .toHaveLength(20);
    expect(SysUserPageDataSchema(5, 20).safeParse({ rows: rows(15), total: 45 }).success)
      .toBe(false);
    // offset 25/limit 20 -> pageIndex 2 -> bo 20, con 20 dong.
    expect(SysUserPageDataSchema(25, 20).parse({ rows: rows(20), total: 45 }).rows)
      .toHaveLength(20);
    // offset 45/limit 20 -> pageIndex 3 -> bo 40, con 5 dong.
    expect(SysUserPageDataSchema(45, 20).parse({ rows: rows(5), total: 45 }).rows)
      .toHaveLength(5);
    expect(SysUserPageDataSchema(45, 20).safeParse({ rows: [], total: 45 }).success)
      .toBe(false);
  });

  it('rows null/thieu, dong rac, total hong, lech slice fail-closed', () => {
    const page = SysUserPageDataSchema(0, 20);
    for (const bad of [
      { rows: null, total: 0 },
      { total: 0 },
      { rows: undefined, total: 7 },
      { rows: null, total: 7 }, // tung thanh rong gia kem total 7
      { rows: [...rows(1), null], total: 2 },
      { rows: [...rows(1), 'x'], total: 2 },
      { rows: [5], total: 1 },
      { rows: [[{ account: 'a' }]], total: 1 },
      { rows: rows(1), total: 45 }, // thieu dong trang 1
      { rows: rows(20), total: 7 }, // thua dong so total
      { rows: [], total: 7 }, // trang 1 co du lieu ma rong
      { rows: rows(1), total: 0 },
      { rows: [], total: -1 },
      { rows: [], total: 2.5 },
      { rows: [], total: Number.MAX_SAFE_INTEGER + 1 },
      { rows: [], total: Number.POSITIVE_INFINITY },
      { rows: [], total: '0' },
      null, undefined, [], 'x',
    ]) {
      expect(page.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    // Trang vuot cuoi ma co dong / trang cuoi thieu dong deu lech.
    expect(SysUserPageDataSchema(60, 20).safeParse({ rows: rows(1), total: 45 }).success)
      .toBe(false);
    expect(SysUserPageDataSchema(40, 20).safeParse({ rows: [], total: 45 }).success)
      .toBe(false);
    // Tham so phan trang hong fail-closed.
    for (const [offset, limit] of [[-1, 20], [0, 0], [0.5, 20], [0, 2.5]] as const) {
      expect(SysUserPageDataSchema(offset, limit)
        .safeParse({ rows: [], total: 0 }).success).toBe(false);
    }
  });

  it('dong object giu nguyen qua toPublicUser, mat khau van bi loai', () => {
    // dot-2225: dong qua toPublicUser phai du field [Required].
    const parsed = SysUserPageDataSchema(0, 20).parse({
      rows: [{
        account: '000000', id: 'user-1', topOrganizeId: 'org-1', zt: '1',
        userPassword: 'x', userSecretkey: 'y',
      }],
      total: 1,
    });
    const pub = toPublicUser(parsed.rows[0]) as Record<string, unknown>;
    expect(pub.account).toBe('000000');
    expect(pub).not.toHaveProperty('userPassword');
    expect(pub).not.toHaveProperty('userSecretkey');
  });
});
