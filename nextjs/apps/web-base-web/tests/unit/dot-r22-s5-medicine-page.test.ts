import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MedicinePageSchema, medicinePageSchemaFor } from '@/lib/manage-api';

/**
 * Vòng 22 S5 — typed guards fail-closed cho họ thuốc đọc
 * (MedicinePageSchema + medicinePageSchemaFor trong manage-api.ts).
 *
 * Spec gốc đối chiếu trực tiếp:
 * - PageResponse.cs: `total` là int .NET; PageResponseRow<T> gồm
 *   {total, rows}.
 * - SysMedicineService.cs:48-69 GetMedicinePage gọi
 *   GetPageList(offset, limit, ...) → BaseDmnService.cs:208-212
 *   ToPageListAsync(PageIndexOffset(offset, limit), limit,
 *   totalNumber), trả {rows = trang đã cắt, total = totalNumber}.
 * - BaseDmnService.cs:367-374 PageIndexOffset: offset > 0 và
 *   limit > 0 → floor(offset / limit) + 1, còn lại 1.
 * Nên số dòng mỗi trang bị xác định duy nhất bởi (offset, limit,
 * total). Trước sửa schema chỉ kiểm total nguyên không âm: total
 * 1e21, total < rows.length, rows rỗng khi total = 300 ở trang đầu
 * (rỗng giả), rows dài hơn limit hay thiếu dòng trang giữa đều qua
 * thành danh sách thuốc giả thành công. Nay lệch → BAD_SCHEMA →
 * route /api/danh-muc/thuoc hiện lỗi 502 tiếng Việt rõ ràng.
 * [] + total 0 thật, trang vượt cuối [] + total > 0 và field lạ
 * passthrough giữ nguyên.
 */

const rowsOf = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ ypCode: `000019${String(i).padStart(2, '0')}` }));

describe('vòng 22 S5 — MedicinePageSchema giữ trang thuốc thật', () => {
  it('rỗng thật [] + total 0 qua nguyên vẹn', () => {
    expect(MedicinePageSchema.parse({ rows: [], total: 0 })).toEqual({ rows: [], total: 0 });
    expect(medicinePageSchemaFor(0, 15).parse({ rows: [], total: 0 })).toEqual({
      rows: [],
      total: 0,
    });
  });

  it('trang thật probe dot-62 (total 300, 5 dòng/trang) qua nguyên vẹn', () => {
    const page = medicinePageSchemaFor(0, 5).parse({ rows: rowsOf(5), total: 300 });
    expect(page.total).toBe(300);
    expect(page.rows).toHaveLength(5);
  });

  it('trang cuối đủ phần còn lại và trang vượt cuối [] + total > 0 là thật', () => {
    expect(medicinePageSchemaFor(300, 15).parse({ rows: rowsOf(5), total: 305 }).rows).toHaveLength(5);
    expect(medicinePageSchemaFor(315, 15).parse({ rows: [], total: 305 })).toEqual({
      rows: [],
      total: 305,
    });
    expect(medicinePageSchemaFor(15, 15).parse({ rows: rowsOf(1), total: 16 }).total).toBe(16);
  });

  it('offset không tròn limit theo đúng PageIndexOffset của vendor', () => {
    // offset 20, limit 15 → trang 2 (dòng 15..29), đủ 15 dòng.
    expect(medicinePageSchemaFor(20, 15).parse({ rows: rowsOf(15), total: 300 }).rows).toHaveLength(15);
    expect(medicinePageSchemaFor(20, 15).safeParse({ rows: rowsOf(10), total: 300 }).success).toBe(false);
  });

  it('field lạ vendor thêm vẫn passthrough', () => {
    const parsed = MedicinePageSchema.parse({ rows: [], total: 0, cotLaVendorThem: 'x' });
    expect((parsed as Record<string, unknown>)['cotLaVendorThem']).toBe('x');
  });
});

describe('vòng 22 S5 — payload trang thuốc lệch spec bị chặn fail-closed', () => {
  it('total vượt int32 .NET bị từ chối, không thành tổng giả', () => {
    for (const bad of [2147483648, 1e21, Number.MAX_SAFE_INTEGER]) {
      expect(MedicinePageSchema.safeParse({ rows: [], total: bad }).success).toBe(false);
    }
    expect(MedicinePageSchema.parse({ rows: [], total: 2147483647 }).total).toBe(2147483647);
  });

  it('total nhỏ hơn số dòng trang bị từ chối', () => {
    expect(MedicinePageSchema.safeParse({ rows: rowsOf(3), total: 2 }).success).toBe(false);
    expect(MedicinePageSchema.safeParse({ rows: rowsOf(1), total: 0 }).success).toBe(false);
  });

  it('rỗng giả: rows [] khi total > 0 ở trang đầu/giữa bị từ chối', () => {
    expect(medicinePageSchemaFor(0, 15).safeParse({ rows: [], total: 300 }).success).toBe(false);
    expect(medicinePageSchemaFor(15, 15).safeParse({ rows: [], total: 300 }).success).toBe(false);
  });

  it('thiếu dòng trang giữa và thừa dòng trang cuối bị từ chối', () => {
    expect(medicinePageSchemaFor(0, 15).safeParse({ rows: rowsOf(14), total: 300 }).success).toBe(false);
    expect(medicinePageSchemaFor(300, 15).safeParse({ rows: rowsOf(6), total: 305 }).success).toBe(false);
    expect(medicinePageSchemaFor(315, 15).safeParse({ rows: rowsOf(1), total: 305 }).success).toBe(false);
  });

  it('rows dài hơn limit bị từ chối', () => {
    expect(medicinePageSchemaFor(0, 5).safeParse({ rows: rowsOf(6), total: 300 }).success).toBe(false);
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
      expect(() => medicinePageSchemaFor(offset, limit)).toThrow(
        'Tham số phân trang thuốc không hợp lệ',
      );
    }
  });

  it('khóa nguồn: getMedicinePage dùng schema theo offset/limit đã gửi', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(src).toContain('medicinePageSchemaFor(offset, limit)');
    expect(src).toContain('total: z.number().int().nonnegative().max(2147483647)');
  });
});
