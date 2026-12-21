import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ChargeItemSchema, PageDataSchema, typedRows } from '@/lib/manage-api';

// dot-2298 (partial-fix250, dong residual field-level dot-2249/2293;
// mau web-mrms dot-2297 + web-or dot-2273 + web-base-hosp
// dot-2265/2272 cung VO/endpoint GetChargeItemPage). Spec .NET doi
// chieu truc tiep:
// - SysChargeItemVO (NewtouchHIS.Base.Domain/ValueObjects/
//   Dictionary/SysChargeItemVO.cs:15 sfxmId int; cs:22-24 sfxmCode,
//   cs:31-33 sfxmmc, cs:40-42 sfdlCode, cs:73-75 py, cs:82-84 dw,
//   cs:117-119 zfxz, cs:126-128 mzzybz, cs:153-155 sfbz [Required]
//   string Nullable:False; cs:91-93 dj, cs:108-110 zfbl decimal
//   [Required] (zfbl am hop le cs:104, 0 that); cs:162-163 ybdm,
//   cs:216-217 gg, cs:289-290 sccj string? Nullable:True; cs:356
//   dllx string? (LEFT JOIN c.Name trong ChargeItemService.
//   GetChargeItemPage cs:74/98-101/146/149, where zt="1" +
//   sfdlCode!="18" + join category loai TCM/WM/cl).
// - Probe read-only superset reachable (NewtouchHIS_Base.dbo.
//   xt_sfxm zt='1' moi OrganizeId, 5854 dong, 2026-12-21
//   dot-2272/2273): sfxmId/dj/zfbl null = 0 (dj=0 that 339 dong);
//   sfxmCode/sfxmmc/sfdlCode/py/zfxz/mzzybz/sfbz null/trang = 0;
//   chi dw trang that 386/5854 -> dw giu strict-typed nullable.
// Truoc sua moi field optStr/optNum nullable/optional: dong {} va
// sai kieu (ep chuoi/nuot null) van qua thanh dong thieu ma/ten/
// gia gia 200. Nay fail-closed o schema -> route BFF
// /api/danh-muc/phi 502 tuong minh; dong dung spec, dw trang,
// dj=0, [] rong that + invariant rows/total dot-2293 giu nguyen.
// .strip() allowlist dot-1764 giu nguyen (khac web-mrms passthrough).
describe('dot-2298 web-sett ChargeItem field-level fail-closed (partial-fix250)', () => {
  const good = {
    sfxmId: 2305, sfxmCode: '20240613', sfxmmc: 'Phi kham',
    sfdlCode: '04', py: 'PK', dw: 'lan', dj: 1000, zfbl: 0,
    zfxz: '0', mzzybz: '0', sfbz: '1',
    ybdm: null, gg: null, sccj: null, dllx: null,
  };
  const reqFields = [
    'sfxmId', 'sfxmCode', 'sfxmmc', 'sfdlCode', 'py',
    'dj', 'zfbl', 'zfxz', 'mzzybz', 'sfbz',
  ] as const;

  it('dong dung spec qua nguyen van: dj=0, zfbl am, dw trang/null/thieu, nullable null/thieu, strip field la', () => {
    expect(ChargeItemSchema.parse(good)).toMatchObject(good);
    expect(ChargeItemSchema.parse({ ...good, dj: 0, zfbl: -2300 })).toMatchObject({
      dj: 0, zfbl: -2300,
    });
    // dw trang that 386/5854 + nullable that: giu nguyen, khong fail.
    expect(ChargeItemSchema.parse({ ...good, dw: '  ' }).dw).toBe('  ');
    expect(ChargeItemSchema.parse({ ...good, dw: null }).dw).toBeNull();
    const noNullable = {
      sfxmId: good.sfxmId, sfxmCode: good.sfxmCode, sfxmmc: good.sfxmmc,
      sfdlCode: good.sfdlCode, py: good.py, dj: good.dj, zfbl: good.zfbl,
      zfxz: good.zfxz, mzzybz: good.mzzybz, sfbz: good.sfbz,
    };
    expect(ChargeItemSchema.parse(noNullable)).toMatchObject({ sfxmCode: '20240613' });
    // .strip() dot-1764: field la khong lot ve browser.
    const stripped = ChargeItemSchema.parse({
      ...good, futureSensitiveField: 'KHONG_DUOC_LO',
    }) as Record<string, unknown>;
    expect(stripped['futureSensitiveField']).toBeUndefined();
    // [] rong that + trang vuot cuoi giu nguyen (PageDataSchema dot-2293).
    expect(typedRows(ChargeItemSchema).parse([])).toEqual([]);
    expect(PageDataSchema(ChargeItemSchema, 1, 20).parse({ rows: [], total: 0 }).rows).toEqual([]);
    expect(PageDataSchema(ChargeItemSchema, 9999, 20).parse({ rows: [], total: 23949 }).total)
      .toBe(23949);
  });

  it('dong {}/thieu/null/trang field bat buoc -> fail-closed', () => {
    expect(ChargeItemSchema.safeParse({}).success).toBe(false);
    expect(typedRows(ChargeItemSchema).safeParse([{}]).success).toBe(false);
    expect(PageDataSchema(ChargeItemSchema, 1, 20)
      .safeParse({ rows: [{}], total: 1 }).success).toBe(false);
    for (const f of reqFields) {
      const missing: Record<string, unknown> = { ...good };
      delete missing[f];
      expect(ChargeItemSchema.safeParse(missing).success, `thieu ${f}`).toBe(false);
      expect(ChargeItemSchema.safeParse({ ...good, [f]: null }).success, `null ${f}`).toBe(false);
    }
    for (const f of ['sfxmCode', 'sfxmmc', 'sfdlCode', 'py', 'zfxz', 'mzzybz', 'sfbz']) {
      expect(ChargeItemSchema.safeParse({ ...good, [f]: '  ' }).success, `trang ${f}`).toBe(false);
      expect(ChargeItemSchema.safeParse({ ...good, [f]: '' }).success, `rong ${f}`).toBe(false);
    }
  });

  it('sai kieu moi field -> fail-closed (khong ep chuoi/nuot null nhu optStr/optNum cu)', () => {
    const bad: Record<string, unknown[]> = {
      sfxmId: ['2305', 1.5, true, NaN, Infinity, 2147483648, {}, []],
      sfxmCode: [20240613, true, {}, []],
      sfxmmc: [5, false, {}, []],
      sfdlCode: [4, true, {}, []],
      py: [5, true, {}, []],
      dj: ['1000', true, NaN, Infinity, {}, []],
      zfbl: ['0.5', false, NaN, -Infinity, {}, []],
      zfxz: [0, true, {}, []],
      mzzybz: [0, false, {}, []],
      sfbz: [1, true, {}, []],
      // Nullable that van strict-typed: sai kieu fail, khong nuot null.
      dw: [5, true, {}, []],
      ybdm: [5, true, {}, []],
      gg: [5, false, {}, []],
      sccj: [5, true, {}, []],
      dllx: [5, false, {}, []],
    };
    for (const [f, values] of Object.entries(bad)) {
      for (const v of values) {
        expect(ChargeItemSchema.safeParse({ ...good, [f]: v }).success, `${f}=${String(v)}`)
          .toBe(false);
      }
    }
  });

  it('source-lock: req guard + strictNullableStr + strip, optStr/optNum da loai', () => {
    const manage = readFileSync(join(process.cwd(), 'src/lib/manage-api.ts'), 'utf8');
    expect(manage).toContain('sfxmId: reqInt,');
    expect(manage).toContain('sfxmCode: reqStr,');
    expect(manage).toContain('dj: reqNum,');
    expect(manage).toContain('dw: strictNullableStr,');
    expect(manage).toContain('dllx: strictNullableStr,');
    expect(manage).toContain('  .strip();');
    expect(manage).not.toContain('const optStr');
    expect(manage).not.toContain('const optNum');
    expect(manage).not.toContain(': optStr,');
    expect(manage).not.toContain(': optNum,');
  });
});
