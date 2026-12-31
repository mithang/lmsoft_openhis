import { describe, expect, it } from 'vitest';
import {
  WardStaffSelectRowsSchema,
  SysMedicineClassificationSelectRowsSchema,
  SysMedicineFormulationSelectRowsSchema,
  SysMedicineUnitSelectRowsSchema,
  baseRowsSchemaForAction,
} from '@/lib/base-api';

/**
 * Vòng 42 S3 — typed fail-closed cho họ selector
 * GetListSelectJson của đơn vị thuốc (SysMedicineUnit), phân
 * loại thuốc (SysMedicineClassification) và dạng bào chế
 * (SysMedicineFormulation), họ chưa làm ở vòng 38-41 (vòng 39:
 * trang hạng mục thu phí GetChargeItemPage; vòng 40: cách
 * dùng thuốc DrugUsage; vòng 41: nút cây Node()).
 *
 * Spec gốc đối chiếu trực tiếp HOSP.API
 * BaseController.Catalog: ba action kind 'rows' trả
 * IList<entity> từ repo GetValidList(keyword) — select * lọc
 * zt = '1' (xt_ypdw/xt_ypfl/xt_ypjx). Entity: khóa chính int
 * identity dương, mã/tên/trường phụ string, CreatorCode/
 * LastModifierCode string, CreateTime DateTime non-nullable,
 * LastModifyTime DateTime?, px int?; Newtonsoft không bỏ null
 * nên mọi trường luôn có mặt. Trước sửa ba action qua
 * BaseRowsSchema record lỏng nên dòng {}/sai kiểu/thiếu
 * trường, khóa chính 0/âm/chuỗi, zt '0'/null và trùng mã
 * chọn đều qua thành selector thiếu/rỗng giả. Nay lệch spec
 * fail để BFF hiện lỗi tường minh; [] thật, px 0/null,
 * mã/tên null/trắng thật và trường lạ passthrough giữ nguyên.
 */

const audit = {
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 0,
};

const unitRow = { ypdwId: 1, ypdwCode: 'VIEN', ypdwmc: 'Viên', ...audit };
const classificationRow = {
  ypflId: 2,
  ypflCode: 'KS',
  ypflmc: 'Kháng sinh',
  py: 'KS',
  bz: null,
  ...audit,
};
const formulationRow = {
  jxId: 3,
  jxCode: 'NK',
  jxmc: 'Nang cứng',
  py: 'NC',
  ...audit,
};

const families = [
  {
    action: 'SysMedicineUnit_GetListSelectJson',
    schema: SysMedicineUnitSelectRowsSchema,
    row: unitRow,
    pk: 'ypdwId',
    code: 'ypdwCode',
    name: 'ypdwmc',
  },
  {
    action: 'SysMedicineClassification_GetListSelectJson',
    schema: SysMedicineClassificationSelectRowsSchema,
    row: classificationRow,
    pk: 'ypflId',
    code: 'ypflCode',
    name: 'ypflmc',
  },
  {
    action: 'SysMedicineFormulation_GetListSelectJson',
    schema: SysMedicineFormulationSelectRowsSchema,
    row: formulationRow,
    pk: 'jxId',
    code: 'jxCode',
    name: 'jxmc',
  },
] as const;

describe('vòng 42 S3 selector thuốc GetListSelectJson typed fail-closed', () => {
  it('định tuyến schema theo action, action rows khác giữ nguyên', () => {
    for (const family of families) {
      expect(baseRowsSchemaForAction(family.action), family.action).toBe(
        family.schema,
      );
    }
    // Vòng 59 S4b: Duty_GetDutyList đã typed riêng nên khóa
    // action rows còn dùng chung chuyển sang Ward_Selectzccx.
    // Vòng 60 S4 typed Ward_Selectzccx (23/23 rows), vòng 77
    // S4 sửa stale: không còn action rows giữ schema chung.
    expect(baseRowsSchemaForAction('Ward_Selectzccx')).toBe(
      WardStaffSelectRowsSchema,
    );
  });

  it('dòng thật, [] rỗng, px 0/null, mã/tên null và trường lạ giữ nguyên', () => {
    for (const family of families) {
      expect(family.schema.parse([]), family.action).toEqual([]);
      const rows = family.schema.parse([
        family.row,
        {
          ...family.row,
          [family.pk]: 99,
          [family.code]: null,
          [family.name]: null,
          px: null,
          truongLa: 'giữ nguyên',
        },
        {
          ...family.row,
          [family.pk]: 100,
          [family.code]: '   ',
          [family.name]: '   ',
          // Cột char đệm khoảng trắng quanh zt '1' vẫn là dòng hiệu lực thật.
          zt: ' 1 ',
        },
      ]) as Record<string, unknown>[];
      expect(rows, family.action).toHaveLength(3);
      expect(rows[0]?.px, family.action).toBe(0);
      expect(rows[1]?.px, family.action).toBeNull();
      expect(rows[1]?.[family.code], family.action).toBeNull();
      expect(rows[1], family.action).toMatchObject({
        truongLa: 'giữ nguyên',
      });
    }
  });

  it('từ chối payload lệch spec entity/lọc zt = 1 của gốc', () => {
    for (const family of families) {
      const without = (key: string) =>
        Object.fromEntries(
          Object.entries(family.row).filter(([k]) => k !== key),
        );
      const bad: unknown[] = [
        null,
        {},
        'VIEN',
        [null],
        [[]],
        [{}],
        // Khóa chính identity phải nguyên dương trong trần int32.
        [{ ...family.row, [family.pk]: 0 }],
        [{ ...family.row, [family.pk]: -1 }],
        [{ ...family.row, [family.pk]: 1.5 }],
        [{ ...family.row, [family.pk]: '1' }],
        [{ ...family.row, [family.pk]: 2147483648 }],
        [{ ...family.row, [family.pk]: Number.NaN }],
        // Mã/tên sai kiểu không thành nhãn chọn giả.
        [{ ...family.row, [family.code]: 1 }],
        [{ ...family.row, [family.name]: true }],
        // GetValidList lọc zt = '1': dòng vô hiệu/thiếu trạng thái là lệch spec.
        [{ ...family.row, zt: '0' }],
        [{ ...family.row, zt: null }],
        [{ ...family.row, zt: 1 }],
        [{ ...family.row, zt: '' }],
        [without('zt')],
        // Thiếu trường entity (Newtonsoft không bỏ null) là lệch spec.
        [without(family.pk)],
        [without(family.code)],
        [without('CreateTime')],
        [{ ...family.row, CreateTime: null }],
        [{ ...family.row, CreateTime: '   ' }],
        [{ ...family.row, LastModifyTime: 0 }],
        [{ ...family.row, px: '0' }],
        [{ ...family.row, px: 0.5 }],
        // Trùng khóa chính hoặc trùng mã chọn (kể cả khác
        // khoảng trắng bao/hoa-thường theo SQL Server).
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
      for (const payload of bad) {
        expect(
          family.schema.safeParse(payload).success,
          `${family.action} ${JSON.stringify(payload)}`,
        ).toBe(false);
      }
      // Mảng thưa có lỗ không thành danh sách thiếu lặng.
      const sparse: unknown[] = [];
      sparse.length = 1;
      expect(family.schema.safeParse(sparse).success, family.action).toBe(
        false,
      );
    }
  });

  it('trường phụ riêng từng họ: py/bz sai kiểu hoặc thiếu đều fail', () => {
    expect(
      SysMedicineClassificationSelectRowsSchema.safeParse([
        { ...classificationRow, py: 1 },
      ]).success,
    ).toBe(false);
    expect(
      SysMedicineClassificationSelectRowsSchema.safeParse([
        Object.fromEntries(
          Object.entries(classificationRow).filter(([k]) => k !== 'bz'),
        ),
      ]).success,
    ).toBe(false);
    expect(
      SysMedicineFormulationSelectRowsSchema.safeParse([
        { ...formulationRow, py: false },
      ]).success,
    ).toBe(false);
    // Đơn vị thuốc không có py trong entity: py lạ chỉ là trường lạ passthrough.
    expect(
      SysMedicineUnitSelectRowsSchema.parse([{ ...unitRow, py: 'V' }]),
    ).toHaveLength(1);
  });
});
