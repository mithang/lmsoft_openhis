import { describe, expect, it } from 'vitest';
import {
  BASE_TYPED_PAGED_ACTIONS,
  BasePagedSchema,
  SysMedicineGridPagedSchema,
  SurgeryGridPagedSchema,
  SysDiagnosisGridPagedSchema,
  SysGlobalConfigGridPagedSchema,
  SysTCMSyndromeGridPagedSchema,
  basePagedSchemaForAction,
} from '@/lib/base-api';

/**
 * Vòng 54 S4 — typed fail-closed cho bốn lưới danh mục còn qua
 * BasePagedSchema record lỏng (chứng hậu Đông y, chẩn đoán,
 * phẫu thuật, cấu hình toàn cục), trong khi form 'row' của
 * chính chúng và sáu lưới từ điển cùng vùng Catalog đã typed.
 *
 * Spec gốc HOSP.API BaseController.Catalog + repo:
 * - Chứng hậu/chẩn đoán/phẫu thuật: luôn đối tượng Paged/
 *   EmptyPaged (mảng trần là lệch spec); chứng hậu/chẩn đoán
 *   lọc OrganizeId = '*' hoặc cơ sở nên OrganizeId không
 *   trắng, không lọc zt (zt '0'/null giữ); khóa chính
 *   identity dương. Phẫu thuật id/ssjb int (0 giữ), zt bool.
 * - Cấu hình toàn cục: GetList mảng trần không lọc zt (đối
 *   tượng phân trang là lệch spec), Id chuỗi không trắng.
 * Trước sửa dòng {}/sai kiểu/thiếu trường, trùng khóa chính/
 * mã và mảng thưa có lỗ đều qua thành lưới giả; nay fail để
 * BFF hiện lỗi tường minh. []/0/null thật giữ nguyên.
 */

const audit = {
  CreatorCode: '000000',
  CreateTime: '2026-01-01T00:00:00',
  LastModifyTime: null,
  LastModifierCode: null,
  zt: '1',
  px: 0,
};

const tcmRow = {
  zhId: 1,
  OrganizeId: '*',
  zhCode: 'ZH01',
  zhmc: 'Chứng hậu mẫu',
  py: 'ZH',
  wb: null,
  ...audit,
};
const diagRow = {
  zdId: 2,
  OrganizeId: 'org-1',
  zdCode: 'J06.9',
  zdmc: 'Nhiễm trùng hô hấp trên',
  icd10: 'J06.9',
  icd10fjm: null,
  py: 'NT',
  wb: null,
  ...audit,
  zdlx: null,
  ybnhlx: null,
  gjybdm: null,
  zdCode_yb: null,
  zdmc_yb: null,
  mxb: null,
};
const surgeryRow = {
  id: 0,
  ssm: 'SS01',
  ssmc: 'Phẫu thuật mẫu',
  ssjb: 0,
  sslx: null,
  sslxmc: null,
  pym: 'PT',
  zt: false,
  ssm_yb: null,
  ssmc_yb: null,
};
const configRow = {
  Id: 'cfg-1',
  Name: 'Cấu hình mẫu',
  Code: 'CFG01',
  Value: null,
  Memo: null,
  ...audit,
};

const pagedFamilies = [
  {
    action: 'SysTCMSyndrome_GetGridJson',
    schema: SysTCMSyndromeGridPagedSchema,
    row: tcmRow,
    pk: 'zhId',
    code: 'zhCode',
  },
  {
    action: 'SysDiagnosis_GetGridJson',
    schema: SysDiagnosisGridPagedSchema,
    row: diagRow,
    pk: 'zdId',
    code: 'zdCode',
  },
  {
    action: 'SysDiagnosis_SurgeryGetGridJson',
    schema: SurgeryGridPagedSchema,
    row: surgeryRow,
    pk: 'id',
    code: 'ssm',
  },
];

function paged(rows: unknown[], records = rows.length) {
  return {
    rows,
    total: records === 0 ? 0 : 1,
    page: 1,
    records,
  };
}

describe('vòng 54 S4 lưới danh mục typed fail-closed', () => {
  it('định tuyến schema theo action, action paged khác giữ schema dùng chung', () => {
    for (const family of pagedFamilies) {
      expect(basePagedSchemaForAction(family.action), family.action).toBe(
        family.schema,
      );
      expect(BASE_TYPED_PAGED_ACTIONS, family.action).toContain(
        family.action,
      );
    }
    expect(
      basePagedSchemaForAction('SysGlobalConfig_GetGridJson'),
    ).toBe(SysGlobalConfigGridPagedSchema);
    expect(BASE_TYPED_PAGED_ACTIONS).toContain(
      'SysGlobalConfig_GetGridJson',
    );
    // Vòng 55 S4 typed thêm bốn lưới mảng trần: 11 -> 15.
    expect(BASE_TYPED_PAGED_ACTIONS).toHaveLength(25);
    // Vòng 58 S4 typed hai lưới cuối: 23 -> 25/25, không còn
    // action paged nào giữ schema chung (vòng 77 S4 sửa stale).
    expect(basePagedSchemaForAction('SysMedicine_GetGridJson')).toBe(
      SysMedicineGridPagedSchema,
    );
    // Khóa kế thừa Object.prototype không lọt bảng typed.
    expect(basePagedSchemaForAction('constructor')).toBe(BasePagedSchema);
  });

  it('lưới phân trang: dữ liệu thật giữ nguyên, []/0/null thật và trường lạ passthrough giữ', () => {
    for (const family of pagedFamilies) {
      const parsed = family.schema.parse(
        paged([{ ...family.row, truongLa: 'giữ nguyên' }]),
      ) as { rows: Array<Record<string, unknown>>; records: number };
      expect(parsed.records, family.action).toBe(1);
      expect(parsed.rows[0]?.truongLa, family.action).toBe('giữ nguyên');
      // [] rỗng thật + trang vượt cuối (rows rỗng, records > 0).
      expect(family.schema.parse(paged([])), family.action).toEqual({
        rows: [],
        total: 0,
        page: 1,
        records: 0,
      });
      expect(
        family.schema.parse({ rows: [], total: 3, page: 4, records: 25 }),
        family.action,
      ).toEqual({ rows: [], total: 3, page: 4, records: 25 });
      // Mảng trần là lệch spec cho họ luôn Paged/EmptyPaged.
      expect(
        family.schema.safeParse([family.row]).success,
        family.action,
      ).toBe(false);
    }
    // zt '0'/null, px 0/null, mã/tên null thật giữ nguyên
    // (không lọc zt ở lưới chứng hậu/chẩn đoán).
    const tcm = SysTCMSyndromeGridPagedSchema.parse(
      paged([
        { ...tcmRow, zt: '0', px: null, zhCode: null, zhmc: null },
        { ...tcmRow, zhId: 9, zhCode: '  ', zt: null, px: 0 },
      ]),
    ) as { rows: Array<Record<string, unknown>> };
    expect(tcm.rows[0]?.zt).toBe('0');
    expect(tcm.rows[1]?.zt).toBeNull();
    // Phẫu thuật id 0/ssjb 0/zt false là giá trị thật.
    const surgery = SurgeryGridPagedSchema.parse(paged([surgeryRow])) as {
      rows: Array<Record<string, unknown>>;
    };
    expect(surgery.rows[0]?.id).toBe(0);
    expect(surgery.rows[0]?.ssjb).toBe(0);
    expect(surgery.rows[0]?.zt).toBe(false);
  });

  it('cấu hình toàn cục: mảng trần giữ nguyên, tổng suy ra thật, đối tượng phân trang bị chặn', () => {
    expect(SysGlobalConfigGridPagedSchema.parse([])).toEqual({
      rows: [],
      total: 0,
      page: 1,
      records: 0,
    });
    const parsed = SysGlobalConfigGridPagedSchema.parse([
      { ...configRow, zt: null, px: 0, truongLa: 1 },
      { ...configRow, Id: 'cfg-2', Code: null, zt: '0', px: null },
    ]) as { rows: Array<Record<string, unknown>>; records: number };
    expect(parsed.records).toBe(2);
    expect(parsed.rows[0]?.truongLa).toBe(1);
    expect(parsed.rows[1]?.Code).toBeNull();
    expect(
      SysGlobalConfigGridPagedSchema.safeParse(paged([configRow])).success,
    ).toBe(false);
  });

  it('dòng rác/sai kiểu/thiếu trường fail-closed', () => {
    for (const family of pagedFamilies) {
      for (const badRow of [
        {},
        null,
        'dòng',
        { ...family.row, [family.pk]: String(family.row[family.pk as keyof typeof family.row]) },
        { ...family.row, [family.code]: 123 },
      ]) {
        expect(
          family.schema.safeParse(paged([badRow])).success,
          `${family.action} ${JSON.stringify(badRow)}`,
        ).toBe(false);
      }
      const missing: Record<string, unknown> = { ...family.row };
      delete missing[family.code];
      expect(
        family.schema.safeParse(paged([missing])).success,
        family.action,
      ).toBe(false);
    }
    // Khóa chính identity 0/âm/lẻ và OrganizeId null/trắng
    // không khớp điều kiện lọc gốc.
    for (const bad of [
      { ...tcmRow, zhId: 0 },
      { ...tcmRow, zhId: -1 },
      { ...diagRow, zdId: 1.5 },
      { ...tcmRow, OrganizeId: null },
      { ...diagRow, OrganizeId: '   ' },
      { ...tcmRow, CreateTime: '' },
      { ...diagRow, px: '0' },
      { ...diagRow, zt: 1 },
    ]) {
      const schema =
        'zhId' in bad
          ? SysTCMSyndromeGridPagedSchema
          : SysDiagnosisGridPagedSchema;
      expect(schema.safeParse(paged([bad])).success).toBe(false);
    }
    // Phẫu thuật: ssjb/zt sai kiểu fail, không nén thành 0/false giả.
    for (const bad of [
      { ...surgeryRow, ssjb: null },
      { ...surgeryRow, ssjb: '0' },
      { ...surgeryRow, zt: '1' },
      { ...surgeryRow, zt: 1 },
      { ...surgeryRow, zt: null },
    ]) {
      expect(SurgeryGridPagedSchema.safeParse(paged([bad])).success).toBe(
        false,
      );
    }
    // Cấu hình: Id trắng/số, thiếu trường, CreateTime trắng fail.
    for (const bad of [
      {},
      { ...configRow, Id: '   ' },
      { ...configRow, Id: 1 },
      { ...configRow, Code: 2 },
      { ...configRow, CreateTime: null },
    ]) {
      expect(SysGlobalConfigGridPagedSchema.safeParse([bad]).success).toBe(
        false,
      );
    }
  });

  it('trùng khóa chính/mã và mảng thưa có lỗ fail-closed, mã null/trắng lặp lại vẫn giữ', () => {
    for (const family of pagedFamilies) {
      const dupPk = { ...family.row, [family.code]: 'MA-KHAC' };
      expect(
        family.schema.safeParse(paged([family.row, dupPk])).success,
        family.action,
      ).toBe(false);
      const dupCode = {
        ...family.row,
        [family.pk]:
          typeof family.row[family.pk as keyof typeof family.row] ===
          'number'
            ? (family.row[
                family.pk as keyof typeof family.row
              ] as unknown as number) + 100
            : 'khac',
        [family.code]: ` ${String(
          family.row[family.code as keyof typeof family.row],
        ).toLowerCase()} `,
      };
      expect(
        family.schema.safeParse(paged([family.row, dupCode])).success,
        family.action,
      ).toBe(false);
      const sparse: unknown[] = [family.row];
      sparse.length = 2;
      expect(
        family.schema.safeParse(paged(sparse, 2)).success,
        family.action,
      ).toBe(false);
    }
    // Trùng Id cấu hình khác hoa-thường/khoảng trắng bao và
    // trùng Code đều fail; mảng thưa fail.
    expect(
      SysGlobalConfigGridPagedSchema.safeParse([
        configRow,
        { ...configRow, Id: ' CFG-1 ', Code: 'KHAC' },
      ]).success,
    ).toBe(false);
    expect(
      SysGlobalConfigGridPagedSchema.safeParse([
        configRow,
        { ...configRow, Id: 'cfg-2', Code: ' cfg01 ' },
      ]).success,
    ).toBe(false);
    const sparseConfig: unknown[] = [configRow];
    sparseConfig.length = 2;
    expect(
      SysGlobalConfigGridPagedSchema.safeParse(sparseConfig).success,
    ).toBe(false);
    // Mã null/trắng không phải mã thật nên lặp lại vẫn qua.
    expect(
      SysGlobalConfigGridPagedSchema.safeParse([
        { ...configRow, Code: null },
        { ...configRow, Id: 'cfg-2', Code: '  ' },
      ]).success,
    ).toBe(true);
  });
});
