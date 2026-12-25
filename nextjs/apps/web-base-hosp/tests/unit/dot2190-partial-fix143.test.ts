import { describe, expect, it } from 'vitest';
import { SupplierSchema } from '@/lib/hosp-api';
import {
  ChargeCategorySchema, ChargeItemSchema, HisDiagnoseSchema, HisDoctorSchema,
  MedicineSchema, PageDataSchema, SysOrgSchema, typedRows,
} from '@/lib/manage-api';
import { NoticeGroupSchema, NoticeItemSchema } from '@/lib/notice';

// dot-2190 (verify183 partial-fix143): spec .NET truc tiep:
// - BaseDataController: GetChargeCategory List<SysChargeCategoryVO>,
//   GetMedicinePage/GetChargeItemPage/GetMaterialItemPage
//   PageResponseRow<List<SysMedicineVVO/SysChargeItemVO>>; service
//   null -> FAIL, khong nhanh SUCCESS+null.
// - BaseDmnService.GetPageList/GetJoinPageList luon
//   rows=ToPageListAsync(PageIndexOffset(offset,limit),limit,
//   totalNumber), total=totalNumber (int C#); BFF offset=(page-1)*
//   pageSize (by-code 0/20) -> rows.length xac dinh duy nhat theo
//   (total,page,pageSize).
// - LIS List<HisDiagnose/HisDoctorEntity>, SysOrg List<SysOrgIndexVo>,
//   MsgQueue List<MsgNotice*VO> (Count==0 -> FAIL 40004, BFF map []),
//   Supplier ToList() -> List<Dictionary<string,object>>.
// Dong rac / lech invariant = upstream hong -> fail-closed tuong minh
// (BFF catch -> 502), khong loc lang thanh danh sach thieu dong gia.
// Residual vong sau: users.ts invariant, notice normalize* loc dong
// thieu dinh danh.
// dot-2265/2272: dòng thuốc đủ field required đã siết.
const med = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    ypId: i, ypCode: `A${i}`, ypmc: `Thuoc ${i}`, py: 't', zxdw: 'vien',
    djdw: 'hop', lsj: 0, bzs: 1, bzdw: 'hop', zt: '1', ybbz: '1',
    dlCode: '01', zfxz: '4', zfbl: 0,
  }));

describe('dot-2190 typedRows strict + PageData invariant (web-base-hosp)', () => {
  it('PageData: rong that / trang cuoi le / trang vuot cuoi giu nguyen', () => {
    const page1 = PageDataSchema(MedicineSchema, 1, 20);
    expect(page1.parse({ rows: [], total: 0 })).toMatchObject({ rows: [], total: 0 });
    expect(page1.parse({ rows: med(20), total: 300 }).rows).toHaveLength(20);
    expect(page1.parse({ rows: med(5), total: 5 }).rows).toHaveLength(5);
    // Trang cuoi le: total 300, pageSize 20 -> trang 15 du 20, trang 16 vuot cuoi [].
    expect(PageDataSchema(MedicineSchema, 15, 20).parse({ rows: med(20), total: 300 }).rows)
      .toHaveLength(20);
    expect(PageDataSchema(MedicineSchema, 16, 20).parse({ rows: [], total: 300 }))
      .toMatchObject({ rows: [], total: 300 });
    // Trang cuoi khong tron: total 41, pageSize 20 -> trang 3 dung 1 dong.
    expect(PageDataSchema(ChargeItemSchema, 3, 20)
      .parse({
        rows: [{
          sfxmId: 1, sfxmCode: 'A1', sfxmmc: 'Muc', sfdlCode: '01',
          py: 'm', dj: 0, zfbl: 0, zfxz: '4', mzzybz: '0', sfbz: '1',
        }],
        total: 41,
      }).rows).toHaveLength(1);
    // By-code limit 20 trang 1.
    expect(PageDataSchema(MedicineSchema, 1, 20).parse({ rows: med(1), total: 1 }).rows)
      .toHaveLength(1);
  });

  it('PageData: rows null/thieu, dong rac, total lech invariant fail-closed', () => {
    const page1 = PageDataSchema(MedicineSchema, 1, 20);
    for (const bad of [
      { rows: null, total: 0 },
      { total: 0 },
      { rows: undefined, total: 0 },
      { rows: [...med(1), null], total: 2 },
      { rows: [...med(1), 'x'], total: 2 },
      { rows: med(1), total: 300 }, // thieu dong trang 1
      { rows: med(20), total: 5 }, // thua dong so total
      { rows: [], total: 5 }, // trang 1 co du lieu ma rong
      { rows: med(1), total: 0 },
      { rows: [], total: -1 },
      { rows: [], total: 2.5 },
      { rows: [], total: Number.MAX_SAFE_INTEGER + 1 },
      { rows: [], total: '0' },
      null, undefined, [], 'x',
    ]) {
      expect(page1.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
    // Trang vuot cuoi ma co dong / trang cuoi thieu dong deu lech.
    expect(PageDataSchema(MedicineSchema, 16, 20)
      .safeParse({ rows: med(1), total: 300 }).success).toBe(false);
    expect(PageDataSchema(MedicineSchema, 3, 20)
      .safeParse({ rows: [], total: 41 }).success).toBe(false);
    expect(PageDataSchema(MedicineSchema, 0, 20)
      .safeParse({ rows: [], total: 0 }).success).toBe(false);
  });

  it('consumer list: dong rac fail, rong that giu, notice nullable giu null', () => {
    const lists = [
      typedRows(HisDiagnoseSchema),
      typedRows(SysOrgSchema), typedRows(HisDoctorSchema),
    ];
    // dot-2559: Supplier typed fail-closed (gysId PK + 3 key
    // nullable) — {} khong con la dong NCC hop le.
    expect(typedRows(SupplierSchema).parse([])).toEqual([]);
    expect(
      typedRows(SupplierSchema).parse([
        { gysId: 7, gysCode: 'NCC7', gysmc: 'Nha cung cap', py: 'n' },
      ]),
    ).toEqual([{ gysId: '7', gysCode: 'NCC7', gysmc: 'Nha cung cap', py: 'n' }]);
    expect(typedRows(SupplierSchema).safeParse([{}]).success).toBe(false);
    // dot-2227: ChargeCategory field [Required]/PK fail-closed —
    // [{}] không còn là dòng hợp lệ, [] rỗng thật vẫn giữ.
    expect(typedRows(ChargeCategorySchema).parse([])).toEqual([]);
    expect(typedRows(ChargeCategorySchema).safeParse([{}]).success).toBe(false);
    for (const rows of lists) {
      expect(rows.parse([])).toEqual([]);
      expect(rows.parse([{}])).toHaveLength(1);
      for (const bad of [[{}, null], [5], ['x'], [[{}]], null, undefined, {}]) {
        expect(rows.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
      }
    }
    // dot-2221: 2 schema notice khác output type (field bắt buộc
    // khác nhau) nên không gộp union vào typedRows được nữa.
    for (const rows of [
      typedRows(NoticeGroupSchema).nullable(),
      typedRows(NoticeItemSchema).nullable(),
    ]) {
      expect(rows.parse(null)).toBeNull();
      expect(rows.parse([])).toEqual([]);
      expect(rows.safeParse([{}, null]).success).toBe(false);
    }
  });
});
