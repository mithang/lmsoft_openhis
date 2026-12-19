import { describe, expect, it } from 'vitest';
import { dynamicColumnKeys, isDeniedDynamicColumn } from '@/lib/dynamic-columns';
import { dynamicColumns } from '@/lib/in-hos-summary';
import { columnsOf } from '@/lib/itemized-statement';
import { genericRowsToSection } from '@/lib/csv-export';

/**
 * dot-1338 (preferred-scan §5): OrderQuery `select * from order_info` và
 * PatientLisReport `select * Lis_Report_*` trả cả OrganizeId/CardNo/cột kỹ
 * thuật; bảng động + CSV phải lọc denylist không phân biệt hoa/thường,
 * giữ cột nghiệp vụ của SQL tường minh.
 */
describe('dot-1338 Sett denylist cột động', () => {
  it('order_info select *: bỏ OrganizeId/CardNo/Id/patid/dzId/CreatorCode, giữ nghiệp vụ', () => {
    const row = {
      Id: 'guid',
      OrderNo: 'DD1',
      CardNo: 'KH001',
      OrderType: 1,
      OrderAmt: 150000,
      OrderStu: 0,
      VisitNo: 'MZ1',
      OrganizeId: 'org-1',
      patid: 42,
      dzId: 'dz-1',
      CreatorCode: 'app',
      CreateTime: '2026-12-20T00:00:00',
      zt: '1',
    };
    const expected = ['OrderNo', 'OrderType', 'OrderAmt', 'OrderStu', 'VisitNo', 'CreateTime', 'zt'];
    expect(dynamicColumnKeys([row])).toEqual(expected);
    expect(columnsOf([row])).toEqual(expected);
    expect(dynamicColumns([row])).toEqual(expected);
  });

  it('không phân biệt hoa/thường: ORGANIZEID/cardno/SFZH/Zjh đều bị lọc', () => {
    expect(
      dynamicColumnKeys([{ ORGANIZEID: 'o', cardno: 'k', SFZH: 's', Zjh: 'z', sqdh: 'SQ1', xh: 1 }]),
    ).toEqual(['sqdh', 'xh']);
    for (const k of ['OrganizeId', 'TopOrganizeId', 'CardNo', 'sfzh', 'HealthCardNo', 'JKKH', 'UserPwd', 'accessToken']) {
      expect(isDeniedDynamicColumn(k), k).toBe(true);
    }
  });

  it('SQL tường minh giữ nguyên: unpaid dlCode/dlmc/je, chi tiết đơn mz/zy', () => {
    expect(dynamicColumnKeys([{ dlCode: '01', dlmc: 'Thuốc', je: 50000 }])).toEqual(['dlCode', 'dlmc', 'je']);
    expect(
      dynamicColumnKeys([
        { OrderNo: 'DD1', mzh: 'MZ1', cfh: 'CF1', cfje: 100, cfmc: 'x', cflx: 1, ksmc: 'Khoa', ysmc: 'BS', brxz: 'BHYT', sfxmmc: 'y', sfxm: 'z', cfxmmx: 'w' },
      ]),
    ).toEqual(['OrderNo', 'mzh', 'cfh', 'cfje', 'cfmc', 'cflx', 'ksmc', 'ysmc', 'brxz', 'sfxmmc', 'sfxm', 'cfxmmx']);
    expect(dynamicColumnKeys([{ OrderNo: 'DD2', zyh: '01000', dlcode: '02', dlmc: 'Giường', je: 200 }])).toEqual([
      'OrderNo',
      'zyh',
      'dlcode',
      'dlmc',
      'je',
    ]);
  });

  it('CSV genericRowsToSection không xuất OrganizeId/CardNo/sfzh (kể cả giá trị)', () => {
    const section = genericRowsToSection('Đơn hàng', [
      { OrderNo: 'DD1', CardNo: 'KH001', OrganizeId: 'org-1', sfzh: '001', OrderAmt: 150000 },
    ]);
    expect(section.rows).toEqual([['DD1', 150000]]);
    expect(JSON.stringify(section)).not.toContain('KH001');
    expect(JSON.stringify(section)).not.toContain('org-1');
  });

  it('hợp key nhiều dòng vẫn giữ thứ tự xuất hiện sau lọc; 0 dòng -> 0 cột', () => {
    expect(dynamicColumnKeys([{ zyh: '1', OrganizeId: 'o' }, { zyh: '1', je: 5 }])).toEqual(['zyh', 'je']);
    expect(dynamicColumnKeys([])).toEqual([]);
  });
});
