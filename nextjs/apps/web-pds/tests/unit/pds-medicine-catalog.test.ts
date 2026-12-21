import { describe, expect, it } from 'vitest';
import {
  MedicineSchema,
  buildMedicinePageQuery,
  findMedicineByCode,
  parsePageParams,
  type Medicine,
} from '@/lib/pds-api';
import {
  filterMedicines,
  filterMedicinesByJx,
  jxCodeOf,
  jxCounts,
  matchesMedicineKeyword,
} from '@/lib/medicine-jx-filter';

/**
 * Unit dot-115 #127: danh mục thuốc PDS (GetMedicinePage 8016).
 * Fixture = dòng THẬT probe-gate 2026-12-14: Aspirin 00001904-1 (ypId 822,
 * jx '3', lsj 6.968, ypgg '100mg*30vien'), Etamsylate 00001907 (jx '26');
 * total 300; keyword 'Aspirin' → 1; keyword/mã giả → 0.
 */

const aspirin: Medicine = {
  ypId: 822,
  ypCode: '00001904-1',
  ypmc: 'Aspirin Vien bao tan o ruot',
  py: 'asplcrp',
  ypgg: '100mg*30vien',
  zxdw: 'vien',
  djdw: 'hop',
  lsj: 6.968,
  pfj: 5.36,
  jx: '3',
  jl: 30,
  jldw: 'mg',
  bzs: 30,
  bzdw: 'hop',
  ybdm: 'XB01ACA056A012010501271',
  zt: '1',
  ybbz: '1',
  dlCode: '01',
  zfxz: '1',
  zfbl: 0,
};
const etamsylate: Medicine = {
  ypId: 826, ypCode: '00001907', ypmc: 'Etamsylate Dung dich tiem', jx: '26',
  py: 'x', zxdw: 'vien', lsj: 1, djdw: 'hop', bzs: 1, bzdw: 'hop', zt: '1', ybbz: '1', dlCode: '01', zfxz: '1', zfbl: 0,
};
const noJx: Medicine = {
  ypId: 9999, ypCode: '00009999', ypmc: 'Thuoc khong ma jx', jx: null,
  py: 'x', zxdw: 'vien', lsj: 1, djdw: 'hop', bzs: 1, bzdw: 'hop', zt: '1', ybbz: '1', dlCode: '01', zfxz: '1', zfbl: 0,
};

describe('parsePageParams', () => {
  it('mặc định page 1 pageSize 20', () => {
    expect(parsePageParams(new URLSearchParams(''))).toEqual({ page: 1, pageSize: 20 });
  });
  it('đọc page/pageSize hợp lệ', () => {
    expect(parsePageParams(new URLSearchParams('page=3&pageSize=100'))).toEqual({ page: 3, pageSize: 100 });
  });
  it.each(['page=0', 'page=-1', 'page=1.5', 'page=abc', 'pageSize=0', 'pageSize=101', 'pageSize=abc'])(
    'tham số sai %s → throw (BFF 400)',
    (qs) => {
      expect(() => parsePageParams(new URLSearchParams(qs))).toThrow();
    },
  );
});

describe('buildMedicinePageQuery', () => {
  it('keyword rỗng → queryParams rỗng, offset theo trang', () => {
    expect(buildMedicinePageQuery('', 1, 20)).toEqual({ offset: 0, limit: 20, queryParams: {} });
    expect(buildMedicinePageQuery('  ', 3, 20)).toEqual({ offset: 40, limit: 20, queryParams: {} });
  });
  it('keyword có nội dung → trim và đưa vào queryParams.keyword', () => {
    expect(buildMedicinePageQuery(' Aspirin ', 2, 100)).toEqual({
      offset: 100,
      limit: 100,
      queryParams: { keyword: 'Aspirin' },
    });
  });
});

describe('findMedicineByCode', () => {
  it('tìm đúng mã thật', () => {
    expect(findMedicineByCode([aspirin, etamsylate], '00001904-1')).toBe(aspirin);
  });
  it('mã giả / danh sách rỗng → null (BFF 404)', () => {
    expect(findMedicineByCode([aspirin], '99999999-9')).toBeNull();
    expect(findMedicineByCode([], '00001904-1')).toBeNull();
  });
});

describe('MedicineSchema', () => {
  it('parse dòng thật probe (field bổ sung dot-115)', () => {
    const parsed = MedicineSchema.parse(aspirin);
    expect(parsed.jx).toBe('3');
    expect(parsed.pfj).toBe(5.36);
    expect(parsed.dlCode).toBe('01');
  });
  it('field nullable null vẫn parse, field bắt buộc null fail dot-2302', () => {
    // dot-2302: ycmc/jx nullable thật (probe) giữ null; lsj
    // [Required] null/thiếu là lệch spec -> fail-closed.
    const parsed = MedicineSchema.parse({ ...aspirin, ycmc: null, jx: null });
    expect(parsed.ypCode).toBe('00001904-1');
    expect(parsed.jx).toBeNull();
    expect(MedicineSchema.safeParse({ ...aspirin, lsj: null }).success).toBe(false);
  });
  it('sai kiểu field bắt buộc fail-closed dot-2302 (trước nuốt null dot-2075)', () => {
    expect(MedicineSchema.safeParse({ ...aspirin, lsj: 'sau' }).success).toBe(false);
  });
});

describe('medicine-jx-filter', () => {
  const rows = [aspirin, etamsylate, { ...aspirin, ypId: 900, ypCode: '00002000', ypmc: 'Thuoc jx3 khac' }, noJx];

  it('jxCodeOf chuẩn hóa null/rỗng/space', () => {
    expect(jxCodeOf(aspirin)).toBe('3');
    expect(jxCodeOf(noJx)).toBeNull();
    expect(jxCodeOf({ jx: '  ' })).toBeNull();
    expect(jxCodeOf({})).toBeNull();
  });

  it('jxCounts đếm thật, sắp xếp số tăng dần, bỏ dòng không mã', () => {
    expect(jxCounts(rows)).toEqual([
      { jx: '3', count: 2 },
      { jx: '26', count: 1 },
    ]);
    expect(jxCounts([])).toEqual([]);
  });

  it('filterMedicinesByJx: rỗng = tất cả, mã thật lọc đúng, mã giả rỗng', () => {
    expect(filterMedicinesByJx(rows, '')).toHaveLength(4);
    expect(filterMedicinesByJx(rows, '3')).toHaveLength(2);
    expect(filterMedicinesByJx(rows, '999')).toEqual([]);
  });

  it('matchesMedicineKeyword đúng ngữ nghĩa vendor (ypCode == hoặc ypmc.Contains)', () => {
    expect(matchesMedicineKeyword(aspirin, '')).toBe(true);
    expect(matchesMedicineKeyword(aspirin, '00001904-1')).toBe(true);
    expect(matchesMedicineKeyword(aspirin, 'aspirin')).toBe(true);
    expect(matchesMedicineKeyword(aspirin, '00001904')).toBe(false); // ypCode phải khớp đúng, không Contains
    expect(matchesMedicineKeyword(aspirin, 'ZZZZKHONGCO123')).toBe(false);
    expect(matchesMedicineKeyword({ ypCode: null, ypmc: null }, 'x')).toBe(false);
  });

  it('filterMedicines kết hợp jx + keyword', () => {
    expect(filterMedicines(rows, { jx: '3', keyword: 'Aspirin' })).toEqual([aspirin]);
    expect(filterMedicines(rows, { jx: '26', keyword: 'Aspirin' })).toEqual([]);
    expect(filterMedicines(rows, {})).toHaveLength(4);
  });
});
