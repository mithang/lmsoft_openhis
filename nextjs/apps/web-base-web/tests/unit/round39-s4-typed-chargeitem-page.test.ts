import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ChargeItemPageSchema,
  ChargeItemRowsSchema,
  chargeItemPageSchemaFor,
} from '@/lib/manage-api';

/**
 * Vòng 39 S4 — typed guard fail-closed họ hạng mục thu phí đọc
 * (GetChargeItemPage, route GET /api/danh-muc/hang-muc-thu-phi +
 * chi tiết [sfxmCode] qua getChargeItemByCode limit 5), họ trang
 * Manage còn lỏng duy nhất sau vòng 22 S5 (thuốc đã chốt
 * medicinePageSchemaFor, hạng mục vẫn schema trần).
 *
 * Spec gốc đối chiếu trực tiếp:
 * - PageResponse.cs: total là int .NET; BaseDataController.cs
 *   GetChargeItemPageAsync limit == 0 → FAIL, còn lại SUCCESS
 *   BusResult<PageResponseRow<List<SysChargeItemVO>>>.
 * - ChargeItemService.cs GetChargeItemPage gọi GetJoinPageList(
 *   offset, limit, ...) → BaseDmnService.cs ToPageListAsync(
 *   PageIndexOffset(offset, limit), limit, totalNumber) trả
 *   {rows = trang đã cắt, total = totalNumber} trên cùng truy vấn
 *   join; PageIndexOffset: offset > 0 và limit > 0 →
 *   floor(offset / limit) + 1, còn lại 1.
 * Nên số dòng trang bị xác định duy nhất bởi (offset, limit,
 * total). Trước sửa total 1e21/2^31, total < rows.length, mảng
 * thưa có lỗ, rows [] khi total > 0 ở trang đầu (rỗng giả), thiếu
 * dòng trang giữa/thừa dòng trang cuối đều qua thành trang/tổng
 * giả 200. Nay lệch → BAD_SCHEMA → route hiện lỗi 502 tiếng Việt
 * có dấu. Không chốt trùng sfxmId/sfxmCode vì LEFT JOIN
 * SysCategoryTypes/SysItemsDetail có thể nhân dòng hợp lệ.
 * [] + total 0 thật, trang vượt cuối [] + total > 0, field dòng
 * null/0 và field lạ passthrough giữ nguyên.
 */

const rowsOf = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    sfxmId: i + 1,
    sfxmCode: `HM${String(i).padStart(4, '0')}`,
    sfxmmc: `Hạng mục ${i}`,
    dj: 0,
    zfbl: null,
  }));

describe('vòng 39 S4 — ChargeItemPageSchema giữ trang hạng mục thật', () => {
  it('rỗng thật [] + total 0 qua nguyên vẹn ở cả hai tầng schema', () => {
    expect(ChargeItemPageSchema.parse({ rows: [], total: 0 })).toEqual({
      rows: [],
      total: 0,
    });
    expect(chargeItemPageSchemaFor(0, 15).parse({ rows: [], total: 0 })).toEqual({
      rows: [],
      total: 0,
    });
    expect(ChargeItemRowsSchema.parse([])).toEqual([]);
  });

  it('trang thật probe dot-62 (total 23949, 5 dòng/trang) + dj 0/zfbl null giữ nguyên', () => {
    const page = chargeItemPageSchemaFor(0, 5).parse({ rows: rowsOf(5), total: 23949 });
    expect(page.total).toBe(23949);
    expect(page.rows).toHaveLength(5);
    expect(page.rows[0]?.dj).toBe(0);
    expect(page.rows[0]?.zfbl).toBeNull();
  });

  it('trang cuối đủ phần còn lại và trang vượt cuối [] + total > 0 là thật', () => {
    expect(
      chargeItemPageSchemaFor(23940, 15).parse({ rows: rowsOf(9), total: 23949 }).rows,
    ).toHaveLength(9);
    expect(chargeItemPageSchemaFor(23955, 15).parse({ rows: [], total: 23949 })).toEqual({
      rows: [],
      total: 23949,
    });
    // Schema trần không biết offset: [] + total > 0 vẫn qua (trang vượt cuối).
    expect(ChargeItemPageSchema.parse({ rows: [], total: 23949 }).total).toBe(23949);
  });

  it('offset không tròn limit theo đúng PageIndexOffset của vendor', () => {
    // offset 20, limit 15 → trang 2 (dòng 15..29), đủ 15 dòng.
    expect(
      chargeItemPageSchemaFor(20, 15).parse({ rows: rowsOf(15), total: 23949 }).rows,
    ).toHaveLength(15);
    expect(
      chargeItemPageSchemaFor(20, 15).safeParse({ rows: rowsOf(10), total: 23949 }).success,
    ).toBe(false);
  });

  it('dòng trùng sfxmId/sfxmCode do LEFT JOIN nhân dòng không bị chặn', () => {
    const dup = rowsOf(1)[0];
    const page = chargeItemPageSchemaFor(0, 5).parse({ rows: [dup, dup], total: 2 });
    expect(page.rows).toHaveLength(2);
  });

  it('field lạ vendor thêm vẫn passthrough', () => {
    const parsed = ChargeItemPageSchema.parse({ rows: [], total: 0, cotLaVendorThem: 'x' });
    expect((parsed as Record<string, unknown>)['cotLaVendorThem']).toBe('x');
  });
});

describe('vòng 39 S4 — payload trang hạng mục lệch spec bị chặn fail-closed', () => {
  it('total vượt int32 .NET bị từ chối, biên int32 giữ nguyên', () => {
    for (const bad of [2147483648, 1e21, Number.MAX_SAFE_INTEGER]) {
      expect(ChargeItemPageSchema.safeParse({ rows: [], total: bad }).success).toBe(false);
    }
    expect(ChargeItemPageSchema.parse({ rows: [], total: 2147483647 }).total).toBe(
      2147483647,
    );
  });

  it('total nhỏ hơn số dòng trang bị từ chối', () => {
    expect(ChargeItemPageSchema.safeParse({ rows: rowsOf(3), total: 2 }).success).toBe(false);
    expect(ChargeItemPageSchema.safeParse({ rows: rowsOf(1), total: 0 }).success).toBe(false);
  });

  it('mảng thưa có lỗ bị chặn, không bỏ lặng thành thiếu hạng mục', () => {
    const sparseTail: unknown[] = rowsOf(1);
    sparseTail.length = 2;
    expect(ChargeItemPageSchema.safeParse({ rows: sparseTail, total: 2 }).success).toBe(false);
    const sparseMid: unknown[] = [];
    sparseMid[1] = rowsOf(1)[0];
    expect(ChargeItemRowsSchema.safeParse(sparseMid).success).toBe(false);
    const sparseOnly: unknown[] = [];
    sparseOnly.length = 3;
    expect(ChargeItemRowsSchema.safeParse(sparseOnly).success).toBe(false);
  });

  it('rỗng giả: rows [] khi total > 0 ở trang đầu/giữa bị từ chối', () => {
    expect(chargeItemPageSchemaFor(0, 15).safeParse({ rows: [], total: 23949 }).success).toBe(
      false,
    );
    expect(chargeItemPageSchemaFor(15, 15).safeParse({ rows: [], total: 23949 }).success).toBe(
      false,
    );
  });

  it('thiếu dòng trang giữa, thừa dòng trang cuối/vượt cuối bị từ chối', () => {
    expect(
      chargeItemPageSchemaFor(0, 15).safeParse({ rows: rowsOf(14), total: 23949 }).success,
    ).toBe(false);
    expect(
      chargeItemPageSchemaFor(23940, 15).safeParse({ rows: rowsOf(10), total: 23949 }).success,
    ).toBe(false);
    expect(
      chargeItemPageSchemaFor(23955, 15).safeParse({ rows: rowsOf(1), total: 23949 }).success,
    ).toBe(false);
  });

  it('rows dài hơn limit (đường chi tiết limit 5) bị từ chối', () => {
    expect(chargeItemPageSchemaFor(0, 5).safeParse({ rows: rowsOf(6), total: 23949 }).success).toBe(
      false,
    );
  });

  it('dòng rác / rows null-thiếu / total lẻ-âm vẫn bị chặn', () => {
    expect(ChargeItemPageSchema.safeParse({ rows: [null], total: 1 }).success).toBe(false);
    expect(ChargeItemPageSchema.safeParse({ rows: null, total: 0 }).success).toBe(false);
    expect(ChargeItemPageSchema.safeParse({ total: 0 }).success).toBe(false);
    expect(ChargeItemPageSchema.safeParse({ rows: [], total: 1.5 }).success).toBe(false);
    expect(ChargeItemPageSchema.safeParse({ rows: [], total: -1 }).success).toBe(false);
  });

  it('offset/limit hỏng chặn ngay, không gửi vendor thành trang 1 giả', () => {
    for (const [offset, limit] of [
      [-1, 15],
      [1.5, 15],
      [NaN, 15],
      [Infinity, 15],
      [0, 0],
      [0, -5],
      [0, 2.5],
      [0, NaN],
    ] as const) {
      expect(() => chargeItemPageSchemaFor(offset, limit)).toThrow(
        'Tham số phân trang hạng mục thu phí không hợp lệ',
      );
    }
  });

  it('khóa nguồn: getChargeItemPage dùng schema theo offset/limit đã gửi', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(src).toContain('chargeItemPageSchemaFor(offset, limit)');
    expect(src).toContain('GetChargeItemPage');
  });
});
