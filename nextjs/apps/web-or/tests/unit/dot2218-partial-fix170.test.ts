import { describe, expect, it } from 'vitest';
import {
  ChargeItemSchema,
  HisDoctorSchema,
  toCatalogPage,
  typedRows,
} from '@/lib/manage-api';

// dot-2218 (partial-fix170, residual verify208/209): đảo lọc lặng
// dot-2119 ở typedRows (manage-api, ngoài BaseAPI đã đóng dot-2216).
// Spec .NET trực tiếp WebAPI.Manage:
// - LISController.HisDoctorQuery: BusResult<List<HisDoctorEntity>>
//   (LisHisDoctorDmnService = FindAll, null -> FAIL); entity mọi
//   field string, RYLXDH null thật ở probe dot-125.
// - BaseDataController.GetChargeItemPageAsync:
//   BusResult<PageResponseRow<List<SysChargeItemVO>>>;
//   PageResponseRow.rows là T? (null hợp lệ), total int;
//   SysChargeItemVO sfxmCode/sfxmmc/sfdlCode/py/dw/zfxz/mzzybz/
//   sfbz [Required], dj/zfbl decimal, sfxmId int,
//   ybdm/gg/sccj/dllx string? nullable.
// Dòng entity/VO không bao giờ là null/số/chuỗi/mảng/bool — lẫn
// dòng rác là lệch spec, phải fail-closed (BFF 502 sẵn có) thay
// danh sách thiếu dòng giả thành công. Không siết tầng field
// [Required] vòng này: guard nullableStr/optNum cũ giữ nguyên.
describe('dot-2218 web-or manage-api typedRows fail-closed (partial-fix170)', () => {
  it('HisDoctor: dong rac lan dong that fail-closed, nullable RYLXDH giu null', () => {
    const good = { RYDM: '000000', RYXM: 'Quan tri', RYGW: '1', RYLXDH: null };
    expect(typedRows(HisDoctorSchema).parse([good])).toEqual([
      expect.objectContaining({ RYDM: '000000', RYLXDH: null }),
    ]);
    for (const badRow of [null, 5, 'x', [1], true]) {
      expect(
        typedRows(HisDoctorSchema).safeParse([good, badRow]).success,
        String(badRow),
      ).toBe(false);
      expect(
        typedRows(HisDoctorSchema).safeParse([badRow, good]).success,
        String(badRow),
      ).toBe(false);
    }
  });

  it('ChargeItem page rows: dong rac fail-closed, rows null/undefined + nullable giu nguyen', () => {
    const pageRows = typedRows(ChargeItemSchema).nullable().optional();
    const good = {
      sfxmId: 1, sfxmCode: 'A1', sfxmmc: 'Phi', sfdlCode: '01',
      py: 'P', dw: 'lan', dj: 1000, zfbl: 0, zfxz: '0', mzzybz: '0',
      sfbz: '1', ybdm: null, gg: null, sccj: null, dllx: null,
    };
    expect(pageRows.parse([good])).toEqual([
      expect.objectContaining({ sfxmCode: 'A1', dj: 1000, ybdm: null, dllx: null }),
    ]);
    // PageResponseRow.rows là T? — null/thiếu giữ nguyên như cũ.
    expect(pageRows.parse(null)).toBeNull();
    expect(pageRows.parse(undefined)).toBeUndefined();
    for (const badRow of [null, 5, 'x', [1], true]) {
      expect(pageRows.safeParse([good, badRow]).success, String(badRow)).toBe(false);
    }
  });

  it('rong that [] giu rong (ke trang vuot cuoi), khong phai mang fail-closed', () => {
    expect(typedRows(HisDoctorSchema).parse([])).toEqual([]);
    expect(typedRows(ChargeItemSchema).parse([])).toEqual([]);
    // Trang vượt cuối: rows=[] nhưng total thật giữ nguyên.
    expect(toCatalogPage([], 23949, 9999, 20)).toMatchObject({
      rows: [], total: 23949, page: 9999,
    });
    expect(toCatalogPage([], 0, 1, 20)).toMatchObject({ rows: [], total: 0, totalPages: 1 });
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(typedRows(HisDoctorSchema).safeParse(bad).success, String(bad)).toBe(false);
    }
  });
});
