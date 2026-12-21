import { describe, expect, it } from 'vitest';
import { ChargeItemSchema, HisDoctorSchema, typedRows } from '@/lib/manage-api';

// dot-2273 (partial-fix225, đóng residual field-level dot-2218;
// mẫu web-base-hosp dot-2265/2272 cùng SysChargeItemVO/endpoint
// GetChargeItemPage): VO sfxmId int, sfxmCode/sfxmmc/sfdlCode/py/
// zfxz/mzzybz/sfbz [Required] Nullable:False, dj/zfbl decimal
// [Required], dw [Required] nhưng trắng thật, ybdm/gg/sccj/dllx
// string? nullable. Probe read-only xt_sfxm zt='1' (5854 dòng,
// superset reachable): field req null/trắng = 0, dj=0 thật 339,
// dw trắng 386. HisDoctor không [Required] — giữ nullable cũ.
const good = {
  sfxmId: 1, sfxmCode: '20243326', sfxmmc: 'Phi kham', sfdlCode: '04',
  py: 'PK', dw: 'lan', dj: 0, zfbl: 0, zfxz: '4', mzzybz: '0',
  sfbz: '1', ybdm: null, gg: null, sccj: null, dllx: null,
};

describe('dot-2273 web-or ChargeItem field-level fail-closed (partial-fix225)', () => {
  it('dong dung spec giu nguyen: 0 that, dw trang/null/thieu, nullable null', () => {
    expect(ChargeItemSchema.parse(good)).toMatchObject(good);
    expect(ChargeItemSchema.parse({ ...good, dw: '  ' }).dw).toBe('  ');
    expect(ChargeItemSchema.parse({ ...good, dw: null }).dw).toBeNull();
    const noNullable: Record<string, unknown> = { ...good };
    delete noNullable.dw; delete noNullable.ybdm;
    expect(ChargeItemSchema.parse(noNullable).dw).toBeUndefined();
    expect(typedRows(ChargeItemSchema).parse([])).toEqual([]);
  });

  it('thieu/null/trang/sai kieu o field req fail-closed', () => {
    for (const field of ['sfxmId', 'sfxmCode', 'sfxmmc', 'sfdlCode', 'py', 'dj', 'zfbl', 'zfxz', 'mzzybz', 'sfbz'] as const) {
      const missing: Record<string, unknown> = { ...good };
      delete missing[field];
      expect(ChargeItemSchema.safeParse(missing).success, `thieu ${field}`).toBe(false);
      expect(ChargeItemSchema.safeParse({ ...good, [field]: null }).success, `null ${field}`).toBe(false);
    }
    for (const field of ['sfxmCode', 'sfxmmc', 'sfdlCode', 'py', 'zfxz', 'mzzybz', 'sfbz'] as const) {
      expect(ChargeItemSchema.safeParse({ ...good, [field]: '  ' }).success, `trang ${field}`).toBe(false);
      expect(ChargeItemSchema.safeParse({ ...good, [field]: 42 }).success, `so ${field}`).toBe(false);
    }
    expect(ChargeItemSchema.safeParse({ ...good, sfxmId: 1.5 }).success).toBe(false);
    expect(ChargeItemSchema.safeParse({ ...good, sfxmId: '1' }).success).toBe(false);
    expect(ChargeItemSchema.safeParse({ ...good, dj: '5000' }).success).toBe(false);
    expect(ChargeItemSchema.safeParse({ ...good, dj: NaN }).success).toBe(false);
    expect(ChargeItemSchema.safeParse({ ...good, zfbl: Infinity }).success).toBe(false);
    // zfbl am hop le theo VO (tu tra dinh muc), khong chan dau.
    expect(ChargeItemSchema.parse({ ...good, zfbl: -2300 }).zfbl).toBe(-2300);
  });

  it('nullable sai kieu fail-closed; HisDoctor giu nullable cu', () => {
    for (const field of ['dw', 'ybdm', 'gg', 'sccj', 'dllx'] as const) {
      expect(ChargeItemSchema.safeParse({ ...good, [field]: 42 }).success, field).toBe(false);
      expect(ChargeItemSchema.safeParse({ ...good, [field]: true }).success, field).toBe(false);
    }
    expect(HisDoctorSchema.parse({ RYDM: '000000', RYLXDH: null })).toMatchObject({
      RYDM: '000000', RYLXDH: null,
    });
  });
});
