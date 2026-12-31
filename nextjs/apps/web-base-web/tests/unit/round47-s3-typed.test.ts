import { describe, expect, it } from 'vitest';
import {
  BasePagedSchema,
  BaseRowsSchema,
  SysMedicineUsageGridPagedSchema,
  baseAnySchemaForAction,
  baseRowsSchemaForAction,
  parseBaseEnvelope,
} from '@/lib/base-api';

/**
 * Vòng 47 S3 — invariant envelope phân trang dùng chung
 * (BasePagedSchema/BaseRowsSchema trong base-api.ts).
 *
 * Spec gốc đối chiếu trực tiếp:
 * - BaseController.Page(): page >= 1, số dòng mỗi trang
 *   (pagination.rows) bị kẹp 1..500; Paged()/EmptyPaged() là
 *   nguồn duy nhất của nhánh object {rows,total,page,records}.
 * - Pagination (Lib.Base): page/records/total đều int? nên
 *   không vượt 2147483647; total = ceil(records / rows-trang)
 *   khi records > 0 và = 0 khi records = 0, nên với rows-trang
 *   1..500 luôn có ceil(records/500) <= total <= records và
 *   một trang object không bao giờ quá 500 dòng.
 * - Nhánh mảng trần là IList toàn bộ danh sách (records = total
 *   = rows.length suy ra), không bị trần 500 của một trang.
 *
 * Trước vòng này guard dùng chung chỉ kiểm records >= số dòng
 * và records = 0 <=> total = 0, còn pagedRows dùng Array.every
 * nên bỏ qua lỗ mảng thưa: [dòng, <lỗ>] qua thành danh sách
 * length đếm cả lỗ (tổng giả), total vượt records / nhỏ hơn
 * ceil(records/500), trang object 501 dòng và metadata vượt
 * int32 vẫn qua BFF như phân trang thật (vòng 40 S2 mới chặn
 * total > records + quá 500 dòng riêng cho lưới cách dùng
 * thuốc). Nay lệch spec fail-closed; []/0 thật, trang vượt
 * cuối rows rỗng và mảng trần dài giữ nguyên.
 */

const sparseAfter = (row: unknown): unknown[] => {
  const rows: unknown[] = [row];
  rows.length = 2;
  return rows;
};

describe('vòng 47 S3 mảng thưa fail-closed ở guard dùng chung', () => {
  it('lỗ mảng thưa fail ở rows, paged object, mảng trần và envelope', () => {
    const sparse = sparseAfter({ a: 1 });
    expect(BaseRowsSchema.safeParse(sparse).success).toBe(false);
    expect(
      BasePagedSchema.safeParse({ rows: sparse, total: 1, page: 1, records: 2 })
        .success,
    ).toBe(false);
    expect(BasePagedSchema.safeParse(sparse).success).toBe(false);
    const holesOnly: unknown[] = [];
    holesOnly.length = 2;
    expect(BaseRowsSchema.safeParse(holesOnly).success).toBe(false);
    // Action rows/any còn dùng schema chung cũng không lọt lỗ.
    expect(
      baseRowsSchemaForAction('SysMedicine_GetAllYfbm').safeParse(sparse)
        .success,
    ).toBe(false);
    expect(
      baseAnySchemaForAction('SysMedicine_GetYbName').safeParse(sparse)
        .success,
    ).toBe(false);
    expect(() =>
      parseBaseEnvelope(
        { code: 10000, data: { rows: sparse, total: 1, page: 1, records: 2 } },
        BasePagedSchema,
      ),
    ).toThrow('Dữ liệu trả về không đúng định dạng');
  });

  it('[] thật và dòng object thật giữ nguyên', () => {
    expect(BaseRowsSchema.parse([])).toEqual([]);
    expect(BaseRowsSchema.parse([{ a: 1 }, { b: 2 }])).toEqual([
      { a: 1 },
      { b: 2 },
    ]);
    expect(
      parseBaseEnvelope(
        { code: 10000, data: { rows: [{ a: 1 }], total: 1, page: 1, records: 1 } },
        BasePagedSchema,
      ),
    ).toEqual({ rows: [{ a: 1 }], total: 1, page: 1, records: 1 });
  });
});

describe('vòng 47 S3 invariant total/records/trang của Paged()', () => {
  it('total vượt records hoặc dưới ceil(records/500) đều fail', () => {
    for (const bad of [
      { rows: [{ a: 1 }], total: 2, page: 1, records: 1 },
      { rows: [{ a: 1 }], total: 1, page: 1, records: 501 },
      { rows: [{ a: 1 }], total: 2, page: 1, records: 1001 },
      { rows: [], total: 4294967, page: 1, records: 2147483647 },
    ]) {
      expect(BasePagedSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(
        false,
      );
    }
  });

  it('trang object quá 500 dòng fail, mảng trần dài vẫn là danh sách thật', () => {
    const rows501 = Array.from({ length: 501 }, (_, i) => ({ a: i + 1 }));
    expect(
      BasePagedSchema.safeParse({ rows: rows501, total: 2, page: 1, records: 501 })
        .success,
    ).toBe(false);
    const bare = BasePagedSchema.parse(rows501);
    expect(bare).toMatchObject({ total: 501, page: 1, records: 501 });
    expect(bare.rows).toHaveLength(501);
  });

  it('metadata vượt trần int32 của Pagination gốc đều fail', () => {
    for (const bad of [
      { rows: [{ a: 1 }], total: 1, page: 1, records: 2147483648 },
      { rows: [{ a: 1 }], total: 2147483648, page: 1, records: 2147483647 },
      { rows: [], total: 3, page: 2147483648, records: 41 },
    ]) {
      expect(BasePagedSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(
        false,
      );
    }
  });

  it('biên thật giữ nguyên: 500 dòng/trang, trang vượt cuối, rỗng 0/0, int32 max', () => {
    const rows500 = Array.from({ length: 500 }, (_, i) => ({ a: i + 1 }));
    expect(
      BasePagedSchema.parse({ rows: rows500, total: 2, page: 1, records: 1000 })
        .rows,
    ).toHaveLength(500);
    // rows-trang = 1: total = records là biên trên thật.
    expect(
      BasePagedSchema.parse({ rows: [{ a: 1 }], total: 1000, page: 1000, records: 1000 }),
    ).toMatchObject({ total: 1000, page: 1000, records: 1000 });
    // Trang vượt cuối rows rỗng và EmptyPaged 0/0 là thật.
    expect(
      BasePagedSchema.parse({ rows: [], total: 3, page: 9, records: 41 }),
    ).toEqual({ rows: [], total: 3, page: 9, records: 41 });
    expect(
      BasePagedSchema.parse({ rows: [], total: 0, page: 9, records: 0 }),
    ).toEqual({ rows: [], total: 0, page: 9, records: 0 });
    // records int32 max với total đúng ceil(records/500) vẫn qua.
    // Vòng 76 S4: page cũ 2147483647 > total mà vẫn có dòng là
    // phân trang không thể thật (trang vượt cuối luôn rỗng) nên
    // fixture đặt page = total, giữ nguyên ý biên int32.
    expect(
      BasePagedSchema.parse({
        rows: [{ a: 1 }],
        total: 4294968,
        page: 4294968,
        records: 2147483647,
      }),
    ).toMatchObject({ total: 4294968, records: 2147483647 });
  });

  it('factory dùng chung áp cả cho lưới cách dùng thuốc vòng 40', () => {
    const gridRow = {
      yfId: 10,
      yfCode: '00001',
      yfmc: 'Sắc trước',
      py: 'XJ',
      yplx: '2',
      CreatorCode: 'root',
      CreateTime: '2019-04-18T20:40:16.623',
      LastModifyTime: null,
      LastModifierCode: null,
      zt: '1',
      px: 1,
    };
    expect(
      SysMedicineUsageGridPagedSchema.safeParse({
        rows: [gridRow],
        total: 2,
        page: 1,
        records: 1001,
      }).success,
    ).toBe(false);
    expect(
      SysMedicineUsageGridPagedSchema.parse({
        rows: [gridRow],
        total: 3,
        page: 1,
        records: 1001,
      }).records,
    ).toBe(1001);
  });
});
