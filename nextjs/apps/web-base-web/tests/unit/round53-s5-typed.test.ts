import { describe, expect, it } from 'vitest';
import {
  BASE_TYPED_PAGED_ACTIONS,
  BasePagedSchema,
  SysMedicineGridPagedSchema,
  SysMedicineClassificationGridPagedSchema,
  SysMedicineFormulationGridPagedSchema,
  SysMedicineStorageIOModeGridPagedSchema,
  SysMedicineUnitGridPagedSchema,
  SysNationGridPagedSchema,
  SysNationalityGridPagedSchema,
  basePagedSchemaForAction,
} from '@/lib/base-api';

/**
 * Vòng 53 S5 — typed fail-closed cho sáu lưới từ điển khóa
 * chính int còn qua BasePagedSchema record lỏng (dân tộc,
 * quốc tịch, đơn vị thuốc, phương thức nhập/xuất thuốc, phân
 * loại thuốc, dạng bào chế), trong khi form 'row' của chính
 * chúng, selector GetListSelectJson vòng 42 và lưới cách dùng
 * thuốc vòng 40 đã typed.
 *
 * Spec gốc HOSP.API BaseController.Catalog + repo:
 * - Dân tộc/quốc tịch/đơn vị thuốc/phương thức nhập/xuất:
 *   GetList trả mảng trần, không lọc zt (zt '0'/null giữ).
 * - Phân loại thuốc/dạng bào chế: Paged(GetPagintionList)
 *   lọc zt = '1' (mảng trần/zt khác '1' là lệch spec).
 * Trước sửa dòng {}/sai kiểu/thiếu trường, khóa chính
 * 0/âm/chuỗi, trùng khóa chính/mã và mảng thưa có lỗ đều qua
 * thành lưới giả; nay fail để BFF hiện lỗi tường minh.
 */

const audit = {
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 0,
};

const bareFamilies = [
  {
    action: 'SysNation_GetGridJson',
    schema: SysNationGridPagedSchema,
    row: { mzId: 1, mzCode: 'KINH', mzmc: 'Kinh', py: 'K', ...audit },
    pk: 'mzId',
    code: 'mzCode',
    name: 'mzmc',
    extra: 'py',
  },
  {
    action: 'SysNationality_GetGridJson',
    schema: SysNationalityGridPagedSchema,
    row: { gjId: 2, gjCode: 'VN', gjmc: 'Việt Nam', py: 'VN', ...audit },
    pk: 'gjId',
    code: 'gjCode',
    name: 'gjmc',
    extra: 'py',
  },
  {
    action: 'SysMedicineUnit_GetGridJson',
    schema: SysMedicineUnitGridPagedSchema,
    row: { ypdwId: 3, ypdwCode: 'VIEN', ypdwmc: 'Viên', ...audit },
    pk: 'ypdwId',
    code: 'ypdwCode',
    name: 'ypdwmc',
    extra: null,
  },
  {
    action: 'SysMedicineStorageIOMode_GetGridJson',
    schema: SysMedicineStorageIOModeGridPagedSchema,
    row: {
      crkfsId: 4,
      crkfsCode: 'NK',
      crkfsmc: 'Nhập kho',
      crkbz: '0',
      ...audit,
    },
    pk: 'crkfsId',
    code: 'crkfsCode',
    name: 'crkfsmc',
    extra: 'crkbz',
  },
] as const;

const pagedFamilies = [
  {
    action: 'SysMedicineClassification_GetGridJson',
    schema: SysMedicineClassificationGridPagedSchema,
    row: {
      ypflId: 5,
      ypflCode: 'KS',
      ypflmc: 'Kháng sinh',
      py: 'KS',
      bz: null,
      ...audit,
    },
    pk: 'ypflId',
    code: 'ypflCode',
    name: 'ypflmc',
    extra: 'bz',
  },
  {
    action: 'SysMedicineFormulation_GetGridJson',
    schema: SysMedicineFormulationGridPagedSchema,
    row: { jxId: 6, jxCode: 'NK', jxmc: 'Nang cứng', py: 'NC', ...audit },
    pk: 'jxId',
    code: 'jxCode',
    name: 'jxmc',
    extra: 'py',
  },
] as const;

const families = [...bareFamilies, ...pagedFamilies];

function badRows(family: (typeof families)[number]): unknown[] {
  const without = (key: string) =>
    Object.fromEntries(
      Object.entries(family.row).filter(([k]) => k !== key),
    );
  return [
    null,
    {},
    'x',
    [null],
    [[]],
    [{}],
    // Khóa chính identity nguyên dương trong trần int32.
    [{ ...family.row, [family.pk]: 0 }],
    [{ ...family.row, [family.pk]: -1 }],
    [{ ...family.row, [family.pk]: 1.5 }],
    [{ ...family.row, [family.pk]: '1' }],
    [{ ...family.row, [family.pk]: 2147483648 }],
    [{ ...family.row, [family.pk]: Number.NaN }],
    // Mã/tên/trường phụ sai kiểu, thiếu trường entity.
    [{ ...family.row, [family.code]: 1 }],
    [{ ...family.row, [family.name]: true }],
    ...(family.extra
      ? [[{ ...family.row, [family.extra]: 1 }], [without(family.extra)]]
      : []),
    [without(family.pk)],
    [without(family.code)],
    [without('CreateTime')],
    [{ ...family.row, CreateTime: null }],
    [{ ...family.row, CreateTime: '   ' }],
    [{ ...family.row, LastModifyTime: 0 }],
    [{ ...family.row, px: '0' }],
    [{ ...family.row, px: 0.5 }],
    // Trùng khóa chính/mã (kể cả khoảng trắng bao/hoa-thường).
    [family.row, family.row],
    [
      family.row,
      {
        ...family.row,
        [family.pk]: 101,
        [family.code]: ` ${String(
          (family.row as Record<string, unknown>)[family.code],
        ).toLowerCase()} `,
      },
    ],
  ];
}

describe('vòng 53 S5 lưới từ điển khóa chính int typed fail-closed', () => {
  it('định tuyến schema theo action, action paged khác giữ schema dùng chung', () => {
    for (const family of families) {
      expect(basePagedSchemaForAction(family.action), family.action).toBe(
        family.schema,
      );
      expect(BASE_TYPED_PAGED_ACTIONS, family.action).toContain(
        family.action,
      );
    }
    expect(BASE_TYPED_PAGED_ACTIONS).toContain(
      'SysMedicineUsage_GetGridJson',
    );
    // Vòng 54 S4 typed thêm bốn lưới danh mục, vòng 55 S4 thêm
    // bốn lưới mảng trần (ứng dụng/chức vụ/hai lưới phục hồi):
    // 7 -> 11 -> 15.
    expect(BASE_TYPED_PAGED_ACTIONS).toHaveLength(25);
    // Vòng 58 S4 typed hai lưới cuối: 23 -> 25/25, không còn
    // action paged nào giữ schema chung (vòng 77 S4 sửa stale).
    expect(basePagedSchemaForAction('SysMedicine_GetGridJson')).toBe(
      SysMedicineGridPagedSchema,
    );
    // Khóa kế thừa Object.prototype không lọt bảng typed.
    expect(basePagedSchemaForAction('constructor')).toBe(BasePagedSchema);
  });

  it('lưới mảng trần: dữ liệu thật giữ nguyên, tổng/trang suy ra thật, zt 0/null giữ', () => {
    for (const family of bareFamilies) {
      expect(family.schema.parse([]), family.action).toEqual({
        rows: [],
        total: 0,
        page: 1,
        records: 0,
      });
      const parsed = family.schema.parse([
        family.row,
        {
          ...family.row,
          [family.pk]: 99,
          [family.code]: null,
          [family.name]: null,
          zt: '0',
          px: null,
          truongLa: 'giữ nguyên',
        },
        {
          ...family.row,
          [family.pk]: 100,
          [family.code]: '   ',
          [family.name]: '   ',
          zt: null,
        },
      ]) as { rows: Record<string, unknown>[]; total: number; page: number; records: number };
      expect(parsed, family.action).toMatchObject({
        total: 3,
        page: 1,
        records: 3,
      });
      expect(parsed.rows[0]?.px, family.action).toBe(0);
      expect(parsed.rows[1]?.zt, family.action).toBe('0');
      expect(parsed.rows[1], family.action).toMatchObject({
        truongLa: 'giữ nguyên',
      });
      expect(parsed.rows[2]?.zt, family.action).toBeNull();
      // Đối tượng phân trang là lệch spec của GetList mảng trần.
      expect(
        family.schema.safeParse({
          rows: [family.row],
          total: 1,
          page: 1,
          records: 1,
        }).success,
        family.action,
      ).toBe(false);
    }
  });

  it('lưới Paged zt=1: trang thật giữ nguyên, mảng trần và zt khác 1 bị chặn', () => {
    for (const family of pagedFamilies) {
      expect(
        family.schema.parse({ rows: [], total: 0, page: 1, records: 0 }),
        family.action,
      ).toEqual({ rows: [], total: 0, page: 1, records: 0 });
      const parsed = family.schema.parse({
        rows: [
          family.row,
          {
            ...family.row,
            [family.pk]: 99,
            [family.code]: null,
            [family.name]: null,
            // Cột char đệm khoảng trắng quanh zt '1' vẫn hiệu lực thật.
            zt: ' 1 ',
            px: null,
            truongLa: 'giữ nguyên',
          },
        ],
        total: 3,
        page: 2,
        records: 43,
      }) as { rows: Record<string, unknown>[] };
      expect(parsed.rows, family.action).toHaveLength(2);
      expect(parsed.rows[1], family.action).toMatchObject({
        truongLa: 'giữ nguyên',
      });
      // Mảng trần là lệch spec của Paged() gốc.
      expect(
        family.schema.safeParse([family.row]).success,
        family.action,
      ).toBe(false);
      for (const zt of ['0', null, 1, '']) {
        expect(
          family.schema.safeParse({
            rows: [{ ...family.row, zt }],
            total: 1,
            page: 1,
            records: 1,
          }).success,
          `${family.action} zt=${String(zt)}`,
        ).toBe(false);
      }
    }
  });

  it('từ chối dòng lệch spec ở cả sáu lưới, kể cả mảng thưa có lỗ', () => {
    for (const family of families) {
      const wrap = (rows: unknown) =>
        bareFamilies.some((f) => f.action === family.action)
          ? rows
          : { rows, total: 1, page: 1, records: 2 };
      for (const bad of badRows(family)) {
        expect(
          family.schema.safeParse(wrap(bad)).success,
          `${family.action} ${JSON.stringify(bad)}`,
        ).toBe(false);
      }
      const sparse: unknown[] = [];
      sparse.length = 1;
      expect(
        family.schema.safeParse(wrap(sparse)).success,
        family.action,
      ).toBe(false);
    }
  });
});
