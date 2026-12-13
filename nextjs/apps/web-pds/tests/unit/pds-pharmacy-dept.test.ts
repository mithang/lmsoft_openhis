import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { formatMzzybz, PharmacyDeptSchema } from '@/lib/pds-api';

/**
 * Unit dot-105 #107: bộ phận nhà thuốc theo thuốc — parse response thật +
 * nhãn cờ ngoại trú/nội trú. Fixture = dòng THẬT đã probe live PDS.API 5337
 * ngày 2026-12-13 (hidden_files/dot-105-probe/yp822.json, ypId 822 Aspirin):
 * 3 dược 00000019/00000020/00000021, đều mzzybz=3, zt=1, org demo.
 * Tính năng này đã có từ dot-73 (#82, mở lại #39 đợt 4); dot-105 xác minh
 * lại + bổ sung nhãn mzzybz theo form vendor (không build lại từ đầu).
 */
const REAL_YP822: unknown[] = [
  {
    yfbmId: 9,
    yfbmmc: 'Nha thuoc Tay y',
    yfbmCode: '00000019',
    OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    mzzybz: '3',
    yjbmjb: 2,
    ksCode: '01',
    zt: '1',
  },
  {
    yfbmId: 10,
    yfbmmc: 'Kho thuoc Tay y',
    yfbmCode: '00000020',
    OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    mzzybz: '3',
    yjbmjb: 1,
    ksCode: 'KS21',
    zt: '1',
  },
  {
    yfbmId: 11,
    yfbmmc: 'Kho thuoc Y hoc co truyen',
    yfbmCode: '00000021',
    OrganizeId: '6d5752a7-234a-403e-aa1c-df8b45d3469f',
    mzzybz: '3',
    yjbmjb: 1,
    ksCode: '04',
    zt: '1',
  },
];

describe('PharmacyDeptSchema (dot-105 #107, probe yp822 thật)', () => {
  it('parse đúng 3 dược của Aspirin (ypId 822), giữ nguyên mã/tên/cấp/khoa', () => {
    const rows = z.array(PharmacyDeptSchema).parse(REAL_YP822);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({
      yfbmId: 9,
      yfbmmc: 'Nha thuoc Tay y',
      yfbmCode: '00000019',
      mzzybz: '3',
      yjbmjb: 2,
      ksCode: '01',
      zt: '1',
    });
    expect(rows.map((r) => r.yfbmCode)).toEqual(['00000019', '00000020', '00000021']);
  });

  it('ypId không tồn tại (999999) trả mảng rỗng — parse được, không phải lỗi', () => {
    expect(z.array(PharmacyDeptSchema).parse([])).toEqual([]);
  });

  it('field null từ API vẫn parse được (chuẩn hóa ở tầng hiển thị)', () => {
    const rows = z.array(PharmacyDeptSchema).parse([{ yfbmId: null, yfbmmc: null, yfbmCode: null, mzzybz: null, yjbmjb: null, ksCode: null, zt: null }]);
    expect(rows).toHaveLength(1);
    expect(rows[0].yfbmmc).toBeNull();
  });
});

describe('formatMzzybz (dot-105 #107, theo form vendor PharmacyDepartment/Form.cshtml)', () => {
  it('map đúng 4 giá trị vendor 0/1/2/3', () => {
    expect(formatMzzybz('0')).toBe('Không phát thuốc');
    expect(formatMzzybz('1')).toBe('Thuốc ngoại trú');
    expect(formatMzzybz('2')).toBe('Thuốc nội trú');
    expect(formatMzzybz('3')).toBe('Dùng chung ngoại trú/nội trú');
  });

  it('3 dược demo của Aspirin đều hiển thị "Dùng chung ngoại trú/nội trú"', () => {
    const rows = z.array(PharmacyDeptSchema).parse(REAL_YP822);
    expect(rows.map((r) => formatMzzybz(r.mzzybz))).toEqual([
      'Dùng chung ngoại trú/nội trú',
      'Dùng chung ngoại trú/nội trú',
      'Dùng chung ngoại trú/nội trú',
    ]);
  });

  it('giá trị lạ trả nguyên, null/rỗng trả "—" (không bịa nhãn)', () => {
    expect(formatMzzybz('9')).toBe('9');
    expect(formatMzzybz(null)).toBe('—');
    expect(formatMzzybz('')).toBe('—');
  });
});
