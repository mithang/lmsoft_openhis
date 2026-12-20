import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sexLabel, zybzLabel } from '@/components/InpatientInfoSearch';
import { ztLabel } from '@/app/nguoi-dung/UsersClient';
import { yplxLabel } from '@/lib/drug-usage-dict';
import { ghztLabel } from '@/lib/manage-api';
import { roundingStatus, roundingStatusText } from '@/lib/rounding-list';
import {
  areaOptionLabel,
  filterRelationsByArea,
  groupRelationsByArea,
  orphanRelations,
} from '@/lib/ward-bed';

/**
 * dot-1535: residual nhãn enum/format rỗng/selector — mã cột char đệm
 * khoảng trắng (' 1 ', ' 3 ') từng hiện thô/sai nhánh (rounding cùng
 * field zybz không trim như zybzLabel), mã chỉ-khoảng-trắng hiện hậu tố
 * rỗng ('Đang nằm (mã )', 'Trạng thái  ', 'Loại '), selector khu bệnh
 * tên/mã trống hiện ' ()'/value đệm không khớp quan hệ. Nay trim ở
 * tầng nhãn/so khớp hiển thị, payload/endpoint không đổi.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('dot-1535 nhãn enum trim mã đệm + trống', () => {
  it('sex/zybz: đệm đúng nhãn, chỉ khoảng trắng = —', () => {
    expect(sexLabel(' 1 ')).toBe('Nam');
    expect(sexLabel(' 2')).toBe('Nữ');
    expect(sexLabel('   ')).toBe('—');
    expect(sexLabel(' 9 ')).toBe('Không rõ');
    expect(zybzLabel(' 3 ')).toBe('Đã xuất viện (mã 3)');
    expect(zybzLabel('   ')).toBe('—');
    expect(zybzLabel(' 1 ')).toBe('Đang nằm (mã 1)');
  });

  it('rounding cùng field zybz nhất quán zybzLabel', () => {
    const row = { zybz: ' 3 ' } as never;
    expect(roundingStatus(row)).toBe('discharged');
    expect(roundingStatusText(row)).toBe('Đã ra viện (mã 3)');
    expect(roundingStatusText({ zybz: '  ' } as never)).toBe('Đang nằm');
    expect(roundingStatusText({ zybz: ' 1 ' } as never)).toBe('Đang nằm (mã 1)');
    expect(roundingStatus({ zybz: 3 } as never)).toBe('discharged');
  });

  it('yplx/ghzt/zt: đệm đúng nhãn, trống không hậu tố thô', () => {
    expect(yplxLabel(' 1 ')).toBe('Thuốc tây');
    expect(yplxLabel(' 2 ')).toBe('Thuốc đông y');
    expect(yplxLabel('  ')).toBe('Chưa rõ loại');
    expect(ghztLabel(' 1 ')).toBe('Đã quyết toán');
    expect(ghztLabel('  ')).toBe('Không rõ');
    expect(ghztLabel(' 9 ')).toBe('Không rõ (9)');
    expect(ztLabel(' 1 ')).toBe('Đang dùng');
    expect(ztLabel(' 0 ')).toBe('Ngừng dùng');
    expect(ztLabel('  ')).toBe('');
    expect(ztLabel(null)).toBe('');
    expect(ztLabel(' 9 ')).toBe('Trạng thái 9');
  });

  it('trang chủ + chi tiết người dùng dùng nhãn đã trim, không còn template thô', () => {
    const page = read('app/page.tsx');
    expect(page).not.toContain('`Loại ${r.yplx');
    expect(page).not.toContain('`Hiệu lực ${r.zt');
    const detail = read('app/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(detail).toContain('ztLabel(row.zt)');
    expect(detail).not.toContain('`Trạng thái ${row.zt}`');
  });
});

describe('dot-1535 selector khu bệnh', () => {
  const areas = [
    { bqId: 1, bqCode: ' 00000012 ', bqmc: ' Khu Nội ' },
    { bqId: 2, bqCode: '00000014', bqmc: '   ' },
    { bqId: 3, bqCode: '  ', bqmc: 'Khu Không Mã' },
    { bqId: 4, bqCode: null, bqmc: null },
  ];
  const relations = [
    { ks: 'KS01', ksmc: 'Khoa Nội', bq: '00000012', bqmc: 'Khu Nội' },
    { ks: 'KS03', ksmc: 'Khoa Ngoại', bq: ' 00000014 ', bqmc: '' },
  ];

  it('nhãn option: tên trống lùi mã, mã trống chỉ tên, cả hai trống —', () => {
    expect(areas.map(areaOptionLabel)).toEqual([
      'Khu Nội (00000012)',
      '00000014',
      'Khu Không Mã',
      '—',
    ]);
  });

  it('so khớp mã đệm hai phía: nhóm/orphan/lọc không thành khu lạ', () => {
    expect(groupRelationsByArea(areas, relations).map((g) => g.relations.length)).toEqual([
      1, 1, 0, 0,
    ]);
    expect(orphanRelations(areas, relations)).toEqual([]);
    expect(filterRelationsByArea(relations, ' 00000012 ').map((r) => r.ks)).toEqual(['KS01']);
    expect(filterRelationsByArea(relations, '   ')).toHaveLength(2);
  });

  it('client: value đã trim, option không mã disabled', () => {
    const client = read('components/WardBedClient.tsx');
    // dot-1958: option qua areaOptionsFromAreas (dedupe mã đệm) —
    // value/label/disabled lấy từ option đã chuẩn hoá, nhãn vẫn do
    // areaOptionLabel sinh trong lib (khóa ở test trên + dot1958).
    expect(client).toContain('areaOptionsFromAreas(areas).map((o, oi)');
    expect(client).toContain('value={o.code} disabled={o.disabled}');
    expect(client).toContain('{o.label}');
  });
});
