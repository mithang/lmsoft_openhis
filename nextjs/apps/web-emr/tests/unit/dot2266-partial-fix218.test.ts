import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SysUserPageSchema } from '@/lib/baseapi';

/**
 * dot-2266 partial-fix218 (verify258) — đóng residual web-emr
 * getSysUserPage (baseapi, trang chủ + probe connection-status
 * gọi page 1/rows 1): dot-2263 mới bỏ rows.nullable, total chưa
 * safe-int và rows.length chưa khớp slice.
 * Spec .NET trực tiếp:
 * - HIS.BaseAPI SysUserController.cs:28-31 trả SUCCESS vô điều
 *   kiện BusResult<PageResponseRow<List<SysUserVO>>>.
 * - SysUserDmnService.cs:24,56-78 truyền thẳng
 *   request.offset/limit vào GetJoinOrderbyPageList, return
 *   nguyên trạng (null-check phòng thủ cs:74 trước ForEach).
 * - BaseDmnService.cs:276-285 rows=result, total=totalNumber
 *   của ToPageListAsync(PageIndexOffset(offset,limit), limit,
 *   totalNumber); PageIndexOffset cs:367-374 =
 *   offset>0&&limit>0 ? offset/limit+1 : 1. Nên
 *   rows.length = clamp(total-(pageIndex-1)*limit, 0, limit).
 * - PageResponse.cs:5 total C# int (đếm RefAsync<int>) nên
 *   safe-int >= 0; cs:15 rows T? chỉ khai báo generic.
 * Mẫu lib/users.ts SysUserPageDataSchema + web-or dot-2261.
 * Nay fail-closed: total sai kiểu/âm/lẻ/unsafe hoặc
 * rows.length lệch slice -> BAD_SCHEMA, caller allSettled hiện
 * lỗi tường minh. Rỗng thật []+0, trang vượt cuối, trang cuối
 * partial, field nullable trong dòng giữ nguyên.
 */
const ROW = {
  id: 'u1',
  topOrganizeId: 'o1',
  account: '000000',
  gh: null,
  name: null,
  departmentCode: null,
  departmentName: null,
  locked: null,
  zt: '1',
};
const rowsOf = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ ...ROW, id: `u${i}`, account: `00000${i}` }));

describe('dot-2266 web-emr getSysUserPage total safe-int + slice PageIndexOffset (verify258)', () => {
  it('total sai kiểu/âm/lẻ/unsafe fail-closed kể cả rows rỗng', () => {
    for (const total of [
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      Number.MAX_SAFE_INTEGER + 1,
      '7',
      null,
      undefined,
      true,
      {},
      [],
    ]) {
      expect(
        SysUserPageSchema(0, 1).safeParse({ total, rows: [] }).success,
        String(total),
      ).toBe(false);
    }
    expect(SysUserPageSchema(0, 1).safeParse({ rows: [] }).success).toBe(false);
  });

  it('rows.length lệch slice fail: thiếu dòng, thừa dòng, total<rows, rỗng giả khi còn dòng', () => {
    for (const [offset, limit, payload] of [
      // trang đầu limit 1 (đường gọi thật 1/1) mà rows rỗng khi total>0
      [0, 1, { total: 7, rows: [] }],
      // thừa hơn limit
      [0, 1, { total: 7, rows: rowsOf(2) }],
      [0, 5, { total: 7, rows: rowsOf(6) }],
      // thiếu dòng giữa trang
      [0, 5, { total: 7, rows: rowsOf(4) }],
      [5, 5, { total: 12, rows: rowsOf(4) }],
      // trang cuối partial phải đúng phần dư
      [5, 5, { total: 7, rows: rowsOf(5) }],
      [5, 5, { total: 7, rows: [] }],
      // total nhỏ hơn rows thật
      [0, 5, { total: 2, rows: rowsOf(3) }],
      [0, 5, { total: 0, rows: rowsOf(1) }],
      // trang vượt cuối mà vẫn có dòng
      [10, 5, { total: 7, rows: rowsOf(1) }],
      // offset không chia hết limit: PageIndexOffset floor về
      // pageIndex 2 (start 5) chứ không phải offset 7, nên
      // total 7 phải đủ 2 dòng (không phải 0 như offset trần)
      [7, 5, { total: 7, rows: [] }],
      [7, 5, { total: 12, rows: rowsOf(4) }],
    ] as const) {
      expect(
        SysUserPageSchema(offset, limit).safeParse(payload).success,
        `offset=${offset} limit=${limit} total=${payload.total} rows=${payload.rows.length}`,
      ).toBe(false);
    }
  });

  it('rỗng thật, trang đầy, trang cuối partial, trang vượt cuối giữ nguyên', () => {
    expect(SysUserPageSchema(0, 1).parse({ total: 0, rows: [] })).toEqual({
      total: 0,
      rows: [],
    });
    // đường gọi thật page 1/rows 1
    const first = SysUserPageSchema(0, 1).parse({ total: 7, rows: [ROW] });
    expect(first.total).toBe(7);
    expect(first.rows[0]).toMatchObject({
      account: '000000',
      gh: null,
      name: null,
      departmentCode: null,
      departmentName: null,
      locked: null,
    });
    expect(SysUserPageSchema(0, 5).parse({ total: 7, rows: rowsOf(5) }).rows).toHaveLength(5);
    expect(SysUserPageSchema(5, 5).parse({ total: 7, rows: rowsOf(2) }).rows).toHaveLength(2);
    expect(SysUserPageSchema(5, 5).parse({ total: 10, rows: rowsOf(5) }).rows).toHaveLength(5);
    // trang vượt cuối: [] + total>0 hợp lệ
    expect(SysUserPageSchema(10, 5).parse({ total: 7, rows: [] })).toEqual({
      total: 7,
      rows: [],
    });
    expect(SysUserPageSchema(7, 1).parse({ total: 7, rows: [] })).toEqual({
      total: 7,
      rows: [],
    });
    // offset lẻ: start floor theo PageIndexOffset (7/5 -> start 5)
    expect(SysUserPageSchema(7, 5).parse({ total: 7, rows: rowsOf(2) }).rows).toHaveLength(2);
    expect(SysUserPageSchema(7, 5).parse({ total: 12, rows: rowsOf(5) }).rows).toHaveLength(5);
  });

  it('offset/limit ngoài safe-int fail tường minh, không đoán cửa sổ', () => {
    for (const [offset, limit] of [
      [-1, 1],
      [0, 0],
      [0, -1],
      [0.5, 1],
      [0, 1.5],
      [Number.NaN, 1],
      [0, Number.POSITIVE_INFINITY],
      [Number.MAX_SAFE_INTEGER + 1, 1],
      [0, Number.MAX_SAFE_INTEGER + 1],
    ]) {
      expect(
        SysUserPageSchema(offset, limit).safeParse({ total: 0, rows: [] }).success,
        `offset=${offset} limit=${limit}`,
      ).toBe(false);
    }
  });

  it('rows null/thiếu/dòng rác vẫn fail-closed (khóa dot-2263 giữ nguyên)', () => {
    for (const bad of [
      { total: 0, rows: null },
      { total: 0 },
      { total: 1, rows: [null] },
      { total: 1, rows: [{ id: 'u1', account: '000000' }] },
    ]) {
      expect(SysUserPageSchema(0, 1).safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('source lock: getSysUserPage kiểm đúng cửa sổ req.offset/req.limit đã gửi', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/baseapi.ts'), 'utf8');
    expect(src).toContain(
      "'/api/sysuser/GetSysUserPage', svcEnvelope(req, operator), SysUserPageSchema(req.offset, req.limit)",
    );
    expect(src).toContain('total: z.number().int().nonnegative().refine(Number.isSafeInteger)');
    expect(src).not.toContain('SysUserVORowsSchema.nullable()');
  });
});
