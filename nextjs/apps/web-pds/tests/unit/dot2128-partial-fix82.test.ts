import { describe, expect, it } from 'vitest';
import { medicineDetailRow } from '@/components/MedicineDetail';

// dot-2128 (partial-fix82): MedicineDetail `json.data` object trần còn
// sót từ verify121. Spec: BFF /api/danh-muc/thuoc/[ypCode] chỉ trả
// data khi findMedicineByCode khớp đúng ypCode đã xin, dòng qua
// MedicineSchema nullableStr/nullableNum trên SysMedicineVVO.
const row = (over: Record<string, unknown> = {}) => ({
  ypId: 980,
  ypCode: '00001904-1',
  ypmc: 'Aspirin',
  py: 'ASPL',
  dlCode: '01',
  jx: '3',
  ypgg: '100mg',
  jl: 100,
  jldw: 'mg',
  bzs: 10,
  bzdw: 'hộp',
  zxdw: 'viên',
  djdw: 'viên',
  ycmc: 'Nhà máy dược',
  lsj: 1200.5,
  pfj: 1000,
  ybdm: 'BH01',
  zfxz: '1',
  zfbl: 0.2,
  zt: '1',
  ybbz: '1',
  yfCode: 'U',
  ...over,
});

describe('dot-2128 medicineDetailRow (web-pds)', () => {
  it('thuốc thật đúng mã giữ nguyên mọi field hiển thị', () => {
    expect(medicineDetailRow(row(), '00001904-1')).toEqual(row());
    // Mã đã xin thừa khoảng trắng (URL) vẫn khớp sau trim hai phía.
    expect(medicineDetailRow(row(), ' 00001904-1 ')?.ypmc).toBe('Aspirin');
  });

  it('data không phải object / rỗng / khác mã / thiếu mã -> null (lỗi tường minh)', () => {
    for (const bad of [null, undefined, 5, 'Aspirin', true, [], [row()], {}]) {
      expect(medicineDetailRow(bad, '00001904-1')).toBeNull();
    }
    for (const badCode of [undefined, null, '', '   ', 1904, true, {}, []]) {
      expect(medicineDetailRow(row({ ypCode: badCode }), '00001904-1')).toBeNull();
    }
    expect(medicineDetailRow(row({ ypCode: '00001904-2' }), '00001904-1')).toBeNull();
    expect(medicineDetailRow(row(), '')).toBeNull();
    expect(medicineDetailRow(row(), '   ')).toBeNull();
  });

  it('field lệch kiểu chuẩn hoá đúng nullableStr/nullableNum BFF, không bịa tên/giá', () => {
    const r = medicineDetailRow(
      row({
        ypmc: { name: 'Aspirin' },
        py: ['ASPL'],
        jx: 3,
        jl: '100',
        bzs: true,
        lsj: '1200.5',
        pfj: Number.POSITIVE_INFINITY,
        zfbl: Number.NaN,
        zt: true,
        ypId: '980',
        ycmc: null,
        ybdm: undefined,
      }),
      '00001904-1',
    );
    expect(r).toMatchObject({
      ypCode: '00001904-1',
      ypmc: null,
      py: null,
      jx: '3',
      jl: null,
      bzs: null,
      lsj: null,
      pfj: null,
      zfbl: null,
      zt: null,
      ypId: null,
      ycmc: null,
    });
    expect(r?.ybdm).toBeUndefined();
  });

  it('giá/lượng thật giữ nguyên kể cả 0 và âm (không suy diễn)', () => {
    const r = medicineDetailRow(row({ lsj: 0, pfj: 0, jl: 0.5, zfbl: 0 }), '00001904-1');
    expect(r).toMatchObject({ lsj: 0, pfj: 0, jl: 0.5, zfbl: 0 });
  });
});
