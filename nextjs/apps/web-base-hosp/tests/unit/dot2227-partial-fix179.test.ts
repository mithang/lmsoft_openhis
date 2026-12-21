import { describe, expect, it } from 'vitest';
import { ChargeCategorySchema, typedRows } from '@/lib/manage-api';

/**
 * dot-2227 partial-fix179 (verify219) — đóng residual field-level
 * optStr/optNum cụm ChargeCategory web-base-hosp (tiền lệ
 * dot-2221 notice, dot-2223 ward-bed, dot-2225 users).
 * Spec .NET đối chiếu trực tiếp:
 * - BaseDataController.GetChargeCategoryAsync (cs:30-43)
 *   BusResult<List<SysChargeCategoryVO>>, service null -> FAIL.
 * - ChargeItemService.GetChargeCategory (cs:17-32) GetByWhere
 *   SysChargeCategoryEntity (OrganizeId=orgId && zt="1") ->
 *   Adapt<List<SysChargeCategoryVO>>.
 * - SysChargeCategoryVO.cs: dlId int PK identity Nullable:False
 *   (cs:15-18); dlCode/dlmc/mzzybz/py [Required] string
 *   Nullable:False (cs:23-27,32-36,47-52,55-79); ParentId int?
 *   Nullable:True (cs:40-43), dllb int? Nullable:True
 *   (cs:99-101).
 * Trước: field [Required]/PK thiếu/null/trắng/sai kiểu nuốt
 * thành null, số ở field string ép thành chuỗi giả, ParentId
 * số thành chuỗi. Nay fail-closed ở schema (getChargeCategories
 * ném -> route nhom-thu-phi 502); ParentId/dllb null/thiếu và
 * [] rỗng thật giữ nguyên.
 */
const row = {
  dlId: 2700,
  dlCode: '104',
  dlmc: 'Phi xet nghiem',
  mzzybz: '0',
  py: 'JYF',
  ParentId: null,
  dllb: 2,
};

describe('dot-2227 web-base-hosp ChargeCategory field-level fail-closed (partial-fix179)', () => {
  it('dòng probe thật giữ nguyên văn; ParentId null hợp lệ', () => {
    expect(ChargeCategorySchema.parse(row)).toEqual(row);
    expect(ChargeCategorySchema.parse({ ...row, ParentId: 12, dllb: null })).toMatchObject({
      ParentId: 12,
      dllb: null,
    });
    const noNullable: Record<string, unknown> = { ...row };
    delete noNullable['ParentId'];
    delete noNullable['dllb'];
    expect(ChargeCategorySchema.parse(noNullable)).toMatchObject({ dlCode: '104' });
  });

  it('dlId PK int: thiếu/null/lẻ/chuỗi/bool/object/mảng/ngoài int32 fail-closed', () => {
    const missing: Record<string, unknown> = { ...row };
    delete missing['dlId'];
    for (const bad of [
      missing,
      { ...row, dlId: null },
      { ...row, dlId: 2.5 },
      { ...row, dlId: '2700' },
      { ...row, dlId: true },
      { ...row, dlId: [2700] },
      { ...row, dlId: { v: 2700 } },
      { ...row, dlId: Infinity },
      { ...row, dlId: NaN },
      { ...row, dlId: 2147483648 },
    ]) {
      expect(ChargeCategorySchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('dlCode/dlmc/mzzybz/py [Required]: thiếu/null/trắng/sai kiểu fail-closed', () => {
    for (const field of ['dlCode', 'dlmc', 'mzzybz', 'py'] as const) {
      const missing: Record<string, unknown> = { ...row };
      delete missing[field];
      for (const bad of [
        missing,
        { ...row, [field]: null },
        { ...row, [field]: '' },
        { ...row, [field]: '   ' },
        { ...row, [field]: 104 },
        { ...row, [field]: true },
        { ...row, [field]: ['104'] },
        { ...row, [field]: { v: 1 } },
      ]) {
        expect(ChargeCategorySchema.safeParse(bad).success, `${field} ${JSON.stringify(bad)}`).toBe(
          false,
        );
      }
    }
    expect(ChargeCategorySchema.safeParse({}).success).toBe(false);
  });

  it('ParentId/dllb int? nullable: null/thiếu giữ, sai kiểu không nuốt/ép giả', () => {
    for (const field of ['ParentId', 'dllb'] as const) {
      for (const badValue of [2.5, '2', true, ['2'], { v: 2 }, Infinity, NaN, 2147483648]) {
        expect(
          ChargeCategorySchema.safeParse({ ...row, [field]: badValue }).success,
          `${field} ${String(badValue)}`,
        ).toBe(false);
      }
    }
  });

  it('rỗng thật [] giữ nguyên, dòng rác trong list fail-closed (dot-2190)', () => {
    expect(typedRows(ChargeCategorySchema).parse([])).toEqual([]);
    expect(typedRows(ChargeCategorySchema).parse([row])).toEqual([row]);
    expect(typedRows(ChargeCategorySchema).safeParse([row, {}]).success).toBe(false);
    expect(typedRows(ChargeCategorySchema).safeParse([null]).success).toBe(false);
  });
});
