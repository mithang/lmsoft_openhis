import { describe, expect, it } from 'vitest';
import {
  buildChargeItemPageQuery,
  buildMedicinePageQuery,
  ChargeCategorySchema,
  ChargeItemSchema,
  findChargeItemByCode,
  findMedicineByCode,
  manageEnvelope,
  MedicineSchema,
  mzzybzLabel,
  pageOffset,
  parsePageParams,
  toCatalogPage,
} from '@/lib/manage-api';

/**
 * Unit test dot-81 #81 — hàm thuần + schema parse của `manage-api.ts`.
 * Fixture = dòng THẬT đã probe (tmp-dot81-probe/):
 * - Aspirin ypCode 00001904-1, lsj 6.968 (ep01);
 * - Hong hoa 01002022, lsj 0.684 (ep02 keyword "Hong");
 * - charge item 20240613 "门诊手册", dj 1.0, sfdlCode 04 (ep07, trùng 5 dòng do join dllx);
 * - category 104 "Phi xet nghiem" (ep05).
 * KHÔNG gọi mạng — chỉ test hàm thuần + zod parse.
 */

const ASPIRIN = {
  ypId: 822,
  ypCode: '00001904-1',
  ypmc: 'Aspirin Vien bao tan o ruot',
  py: 'asplcrp',
  jl: 30.0,
  jldw: 'mg',
  bzs: 30.0,
  bzdw: 'hop',
  zxdw: 'vien',
  djdw: 'hop',
  lsj: 6.968,
  pfj: 5.36,
  zfbl: 0.0,
  zfxz: '4',
  dlCode: '01',
  jx: '3',
  ycmc: '沈阳奥吉娜药业有限公司',
  ypgg: '100mg*30vien',
  ybdm: 'XB01ACA056A012010501271',
  zt: '1',
  ybbz: '1',
};

// dot-2272: fixture dot-81 (ypId 0, py '') đã stale — dòng thật
// hiện tại probe read-only V_C_xt_yp: ypId 980, py 'hh', đủ
// field [Required] (bzs 1, zfbl 0 thật, dlCode '03', ybbz '1').
const HONG_HOA = {
  ypId: 980,
  ypCode: '01002022',
  ypmc: 'Hong hoa',
  py: 'hh',
  jl: 1.0,
  jldw: 'g',
  bzs: 1,
  bzdw: 'g',
  zxdw: 'g',
  djdw: 'g',
  lsj: 0.684,
  pfj: 0.342,
  zfbl: 0,
  zfxz: '4',
  dlCode: '03',
  jx: '33',
  ycmc: '河北弘汉药业有限公司',
  ypgg: '1g',
  zt: '1',
  ybbz: '1',
};

const CHARGE_20240613 = {
  sfxmId: 2305,
  sfxmCode: '20240613',
  sfxmmc: '门诊手册',
  sfdlCode: '04',
  py: 'MZSC',
  dw: '次',
  dj: 1.0,
  zfbl: 1.0,
  zfxz: '4',
  mzzybz: '0',
  sfbz: '1',
  ybdm: '001101000010000-AAAA000020',
  ybbz: '1',
  dllx: 'Xet nghiem',
};

const CATEGORY_104 = {
  dlId: 2700,
  dlCode: '104',
  dlmc: 'Phi xet nghiem',
  ParentId: null,
  mzzybz: '0',
  py: 'JYF',
  dllb: 2,
};

describe('manage-api schema (fixture thật đã probe)', () => {
  it('MedicineSchema parse Aspirin: ypCode 00001904-1, lsj 6.968, jx 3, ycmc giữ nguyên văn', () => {
    const parsed = MedicineSchema.parse(ASPIRIN);
    expect(parsed.ypCode).toBe('00001904-1');
    expect(parsed.lsj).toBe(6.968);
    expect(parsed.jx).toBe('3');
    expect(parsed.ycmc).toBe('沈阳奥吉娜药业有限公司');
    expect(parsed.ypgg).toBe('100mg*30vien');
  });

  it('MedicineSchema parse Hong hoa: ypCode 01002022, lsj 0.684', () => {
    const parsed = MedicineSchema.parse(HONG_HOA);
    expect(parsed.ypCode).toBe('01002022');
    expect(parsed.ypmc).toBe('Hong hoa');
    expect(parsed.lsj).toBe(0.684);
  });

  it('MedicineSchema chấp nhận field null (vd ycmc null) và field lạ (.passthrough)', () => {
    // dot-2265/2272: đủ field required đã siết, ycmc null vẫn giữ.
    const parsed = MedicineSchema.parse({
      ypId: 0, ypCode: 'X', ypmc: 'Thuoc X', py: 'tx', zxdw: 'vien',
      djdw: 'hop', lsj: 0, bzs: 1, bzdw: 'hop', zt: '1', ybbz: '0',
      dlCode: '01', zfxz: '4', zfbl: 0, ycmc: null, laField: 1,
    });
    expect(parsed.ypCode).toBe('X');
    expect(parsed.ycmc).toBeNull();
  });

  it('ChargeItemSchema parse 20240613: sfxmmc 门诊手册, dj 1.0, sfdlCode 04', () => {
    const parsed = ChargeItemSchema.parse(CHARGE_20240613);
    expect(parsed.sfxmCode).toBe('20240613');
    expect(parsed.sfxmmc).toBe('门诊手册');
    expect(parsed.dj).toBe(1.0);
    expect(parsed.sfdlCode).toBe('04');
    expect(parsed.dllx).toBe('Xet nghiem');
  });

  it('ChargeCategorySchema parse 104: Phi xet nghiem, dllb 2', () => {
    const parsed = ChargeCategorySchema.parse(CATEGORY_104);
    expect(parsed.dlCode).toBe('104');
    expect(parsed.dlmc).toBe('Phi xet nghiem');
    expect(parsed.dllb).toBe(2);
  });
});

describe('manage-api hàm thuần', () => {
  it('manageEnvelope: AppId PDS + OrganizeId + Timestamp yyyy-MM-dd HH:mm:ss + Data', () => {
    const env = manageEnvelope({}, '6d5752a7-234a-403e-aa1c-df8b45d3469f');
    expect(env.AppId).toBe('His.NextJS');
    expect(env.OrganizeId).toBe('6d5752a7-234a-403e-aa1c-df8b45d3469f');
    expect(env.Timestamp).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    expect(env.Data).toEqual({});
  });

  it('pageOffset: trang 1 → 0, trang 2 pageSize 20 → 20', () => {
    expect(pageOffset(1, 20)).toBe(0);
    expect(pageOffset(2, 20)).toBe(20);
    expect(pageOffset(3, 20)).toBe(40);
  });

  it('buildMedicinePageQuery: keyword vào queryParams.keyword, rỗng thì {}', () => {
    expect(buildMedicinePageQuery('Hong hoa', 1, 20)).toEqual({
      offset: 0,
      limit: 20,
      queryParams: { keyword: 'Hong hoa' },
    });
    expect(buildMedicinePageQuery('', 2, 20)).toEqual({ offset: 20, limit: 20, queryParams: {} });
    expect(buildMedicinePageQuery('  ', 1, 20).queryParams).toEqual({});
  });

  it('buildChargeItemPageQuery: keyword + category qua code', () => {
    expect(buildChargeItemPageQuery('', '04', 1, 20)).toEqual({
      offset: 0,
      limit: 20,
      queryParams: { code: '04' },
    });
    expect(buildChargeItemPageQuery('门诊', '', 1, 20).queryParams).toEqual({ keyword: '门诊' });
    expect(buildChargeItemPageQuery('门诊', '04', 1, 20).queryParams).toEqual({
      keyword: '门诊',
      code: '04',
    });
  });

  it('parsePageParams: mặc định page 1/pageSize 20; page=0 hoặc pageSize>100 → throw', () => {
    expect(parsePageParams(new URLSearchParams(''))).toEqual({ page: 1, pageSize: 20 });
    expect(parsePageParams(new URLSearchParams('page=2&pageSize=10'))).toEqual({
      page: 2,
      pageSize: 10,
    });
    expect(() => parsePageParams(new URLSearchParams('page=0'))).toThrow();
    expect(() => parsePageParams(new URLSearchParams('pageSize=101'))).toThrow();
    expect(() => parsePageParams(new URLSearchParams('page=abc'))).toThrow();
  });

  it('toCatalogPage: total 300 pageSize 20 → 15 trang; total 0 → 1 trang', () => {
    expect(toCatalogPage([], 300, 1, 20).totalPages).toBe(15);
    expect(toCatalogPage([], 0, 1, 20)).toEqual({
      rows: [],
      total: 0,
      page: 1,
      pageSize: 20,
      totalPages: 1,
    });
    expect(toCatalogPage([], 23949, 1, 20).totalPages).toBe(1198);
  });

  it('findMedicineByCode: khớp đúng mã, sai mã → null', () => {
    const rows = [MedicineSchema.parse(ASPIRIN), MedicineSchema.parse(HONG_HOA)];
    expect(findMedicineByCode(rows, '01002022')?.ypmc).toBe('Hong hoa');
    expect(findMedicineByCode(rows, '00001904-1')?.lsj).toBe(6.968);
    expect(findMedicineByCode(rows, 'KHONG-CO')).toBeNull();
  });

  it('findChargeItemByCode: 5 dòng trùng 20240613 → item đầu + duplicateCount 5', () => {
    const rows = Array.from({ length: 5 }, (_, i) =>
      ChargeItemSchema.parse({ ...CHARGE_20240613, dllx: `Loai${i}` }),
    );
    const found = findChargeItemByCode(rows, '20240613');
    expect(found?.item.sfxmmc).toBe('门诊手册');
    expect(found?.duplicateCount).toBe(5);
    expect(findChargeItemByCode(rows, 'KHONG-CO')).toBeNull();
  });

  it('mzzybzLabel: 0 chung / 1 ngoại trú / 2 nội trú / null → chưa có dữ liệu', () => {
    expect(mzzybzLabel('0')).toBe('Chung (ngoại + nội trú)');
    expect(mzzybzLabel('1')).toBe('Ngoại trú');
    expect(mzzybzLabel('2')).toBe('Nội trú');
    expect(mzzybzLabel(null)).toBe('Chưa có dữ liệu');
  });
});
