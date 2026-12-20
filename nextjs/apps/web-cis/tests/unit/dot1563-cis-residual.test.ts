import { describe, expect, it } from 'vitest';
import { catalogEnvelope, filterByOrg, resolveOrganizeId } from '@/lib/catalog';
import { filterByDepartmentCode, resolveUserOrganizeId } from '@/lib/users';
import { deptOptionsFromRows } from '@/app/nguoi-dung/UsersClient';
import {
  doctorAdviceUrl,
  filterRoundingRows,
  formatRoundingDate,
  patient360Url,
  toRoundingRow,
  wardOptions,
} from '@/lib/rounding-list';
import { groupRelationsByArea, orphanRelations } from '@/lib/ward-bed';
import { distinctDutyCount } from '@/lib/base-catalog';
import { catalogCellText, catalogRowKey } from '@/components/CatalogClient';
import { groupMenuByWorkspace, type MenuNode } from '@/lib/menu';

/**
 * dot-1563 residual chắc chắn (stacked dot-1548): trim/rỗng ở
 * selector-lọc-org còn sót sau dot-1535/1548.
 * 1) Org phiên: organizeId/topOrganizeId trống-chỉ-khoảng-trắng chặn
 *    fallback (catalog/users báo thiếu cơ sở dù phiên có mã còn lại),
 *    mã đệm gửi nguyên văn upstream; filterByOrg so khớp nguyên văn
 *    nên dòng org đệm bị lọc mất, dòng org chỉ-khoảng-trắng bị loại
 *    trong khi dòng org rỗng được giữ.
 * 2) Khoa người dùng: route trim tham số lọc nhưng dòng
 *    departmentCode đệm không trim nên option dropdown sinh từ chính
 *    dòng đó chọn vào ra 0 dòng; ' KS01 '/'ks01' thành 2 option.
 * 3) Đi buồng: wardOptions/filter nguyên văn (' Khu 1 '/'Khu 1' 2
 *    option lọc từng phần, option trắng), link 360/y-lệnh mang param
 *    đệm/trắng, ngày chỉ-khoảng-trắng hiện ô trắng thay vì '—'.
 * 4) Khu bệnh: khu không mã nhận quan hệ bq rỗng ('' === '') và giấu
 *    khỏi orphan; distinctDutyCount đếm ' A '/'A'/'   ' là 3 chức vụ.
 * 5) Bảng danh mục: zt đệm hiện thô không nhãn (trái ztLabel), ô
 *    chỉ-khoảng-trắng trắng, khóa dòng đệm/trắng trùng khóa.
 * 6) Menu: parentId trắng thành mồ côi, cha đệm không khớp con, node
 *    cháu/vòng cha biến mất im lặng (không gốc, không mồ côi).
 * Không bịa cấu hình tên cơ sở, KcApply wrong-portal giữ blocked
 * không chạm, payload/endpoint không đổi ngoài trim mã đã có.
 * Simulation tĩnh logic cũ khác 22/25 case, case chuẩn không đổi.
 */

describe('dot-1563 org phiên catalog/users — blank fallback + trim', () => {
  it('resolveOrganizeId: blank organize lùi top, mã đệm trim, giữ thứ tự organize trước top', () => {
    expect(resolveOrganizeId({ organizeId: '  ', topOrganizeId: ' TOP ' })).toBe('TOP');
    expect(resolveOrganizeId({ organizeId: ' ORG ', topOrganizeId: 'TOP' })).toBe('ORG');
    expect(resolveOrganizeId({ organizeId: '', topOrganizeId: '' })).toBe('');
    expect(resolveOrganizeId({})).toBe('');
  });

  it('resolveUserOrganizeId: blank top lùi organize, mã đệm trim', () => {
    expect(resolveUserOrganizeId({ topOrganizeId: ' ', organizeId: ' ORG ' })).toBe('ORG');
    expect(resolveUserOrganizeId({ topOrganizeId: ' TOP ', organizeId: 'ORG' })).toBe('TOP');
    expect(resolveUserOrganizeId({})).toBe('');
  });

  it('catalogEnvelope: OrganizeId đệm trim, chỉ-khoảng-trắng bỏ field như thiếu', () => {
    expect(catalogEnvelope(' ORG ')['OrganizeId']).toBe('ORG');
    expect('OrganizeId' in catalogEnvelope('   ')).toBe(false);
    expect('OrganizeId' in catalogEnvelope()).toBe(false);
  });

  it('filterByOrg: trim hai phía, org chỉ-khoảng-trắng = thiếu cột (giữ), org khác vẫn loại', () => {
    const rows = [
      { name: 'dem', organizeId: ' ORG ', topOrganizeId: null },
      { name: 'trang', organizeId: '  ', topOrganizeId: ' ' },
      { name: 'khac', organizeId: 'OTHER', topOrganizeId: 'TOP' },
      { name: 'top-dem', organizeId: 'OTHER', topOrganizeId: ' org ' },
    ];
    expect(filterByOrg(rows, ' ORG ').map((r) => r.name)).toEqual(['dem', 'trang', 'top-dem']);
    expect(filterByOrg(rows, '   ')).toHaveLength(4);
    expect(filterByOrg([{ organizeId: 'org' }], 'org')).toHaveLength(1);
  });
});

describe('dot-1563 khoa người dùng — lọc + dropdown trim/dedupe', () => {
  const rows = [
    { account: 'a', departmentCode: ' KS01 ', departmentName: ' Khoa Noi ' },
    { account: 'b', departmentCode: 'ks01', departmentName: 'Khoa Noi' },
    { account: 'c', departmentCode: '  ', departmentName: 'Khong ro' },
    { account: 'd', departmentCode: 'KS04', departmentName: '   ' },
  ];

  it('filterByDepartmentCode: dòng mã đệm khớp lọc đã trim ở route', () => {
    expect(filterByDepartmentCode(rows, 'ks01').map((r) => r.account)).toEqual(['a', 'b']);
    expect(filterByDepartmentCode(rows, ' KS04 ').map((r) => r.account)).toEqual(['d']);
    expect(filterByDepartmentCode(rows, '')).toHaveLength(4);
  });

  it('deptOptionsFromRows: một option/khoa, bỏ mã trắng, tên trắng lùi mã', () => {
    expect(deptOptionsFromRows(rows)).toEqual([
      { code: 'KS01', name: 'Khoa Noi' },
      { code: 'KS04', name: 'KS04' },
    ]);
  });
});

describe('dot-1563 đi buồng — ward/link/ngày trim', () => {
  const mk = (zyh: string, bqmc: string) =>
    toRoundingRow({ zyh, xm: 'A Binh', zybz: '1', bqmc }, 0);
  const rows = [mk('01001', ' Khu 1 '), mk('01002', 'Khu 1'), mk('01003', '  ')];

  it('wardOptions trim/dedupe/bỏ trắng; lọc ward đã trim gồm cả dòng đệm', () => {
    expect(wardOptions(rows)).toEqual(['Khu 1']);
    expect(filterRoundingRows(rows, 'all', 'Khu 1').map((r) => r.zyh)).toEqual([
      '01001',
      '01002',
    ]);
    expect(filterRoundingRows(rows, 'all', '   ')).toHaveLength(3);
  });

  it('link 360/y-lệnh trim param, trắng = thiếu; ngày trắng = —', () => {
    expect(patient360Url({ zyh: ' 01000 ', xm: ' A Binh ' })).toBe(
      '/ho-so-benh-nhan-360?zyh=01000&xm=A+Binh',
    );
    expect(patient360Url({ zyh: ' ', xm: ' ' })).toBe('/ho-so-benh-nhan-360');
    expect(doctorAdviceUrl({ zyh: ' 01000 ' })).toBe(
      '/danh-sach-noi-tru/y-lenh?zyh=01000&yzlx=cq',
    );
    expect(formatRoundingDate('   ')).toBe('—');
    expect(formatRoundingDate(' 2026-12-20 01:02:03 ')).toBe('20/12/2026');
    expect(formatRoundingDate('khong-phai-ngay')).toBe('khong-phai-ngay');
  });
});

describe('dot-1563 khu bệnh/chức vụ — rỗng không ghép/đếm oan', () => {
  it('khu không mã không nhận quan hệ bq rỗng; quan hệ rỗng là orphan hiện rõ', () => {
    const areas = [
      { bqId: 1, bqCode: '  ', bqmc: 'Khu Khong Ma' },
      { bqId: 2, bqCode: 'A1', bqmc: 'Khu 1' },
    ];
    const relations = [
      { ks: 'K1', ksmc: 'Khoa 1', bq: ' ', bqmc: '' },
      { ks: 'K2', ksmc: 'Khoa 2', bq: ' A1 ', bqmc: 'Khu 1' },
    ];
    expect(groupRelationsByArea(areas, relations).map((g) => g.relations.length)).toEqual([
      0, 1,
    ]);
    expect(orphanRelations(areas, relations).map((r) => r.ks)).toEqual(['K1']);
  });

  it('distinctDutyCount: mã đệm dedupe, mã trắng không tính', () => {
    expect(
      distinctDutyCount([{ dutyCode: ' A ' }, { dutyCode: 'A' }, { dutyCode: '  ' }, {}]),
    ).toBe(1);
    expect(distinctDutyCount([])).toBe(0);
  });
});

describe('dot-1563 bảng danh mục — ô/khóa dòng trim', () => {
  it('catalogCellText: zt đệm có nhãn như ztLabel, ô trắng = —, số giữ nguyên', () => {
    expect(catalogCellText(' 1 ', 'text', 'zt')).toBe('1 — Đang dùng');
    expect(catalogCellText(' 0 ', 'text', 'zt')).toBe('0 — Ngừng dùng');
    expect(catalogCellText('   ', 'text', 'name')).toBe('—');
    expect(catalogCellText(' Khoa Noi ', 'text', 'name')).toBe('Khoa Noi');
    expect(catalogCellText(1, 'text', 'zt')).toBe('1 — Đang dùng');
    expect(catalogCellText(null, 'text', 'name')).toBe('—');
  });

  it('catalogRowKey: khóa đệm trim, khóa trắng lùi chỉ số', () => {
    expect(catalogRowKey({ code: ' KS01 ' }, ['code'], 0)).toBe('KS01');
    expect(catalogRowKey({ code: '  ' }, ['code'], 3)).toBe('3');
    expect(catalogRowKey({ a: ' x ', b: '' }, ['a', 'b'], 0)).toBe('x');
    expect(catalogRowKey({ code: 'KS01' }, ['code'], 0)).toBe('KS01');
  });
});

describe('dot-1563 menu — parent trim/cháu/vòng cha không biến mất', () => {
  const node = (id: string, name: string, parentId?: string | null): MenuNode => ({
    id,
    name,
    parentId: parentId ?? null,
  });

  it('parentId trắng là gốc, cha đệm khớp con, cháu hiện dưới gốc', () => {
    const { groups, orphans } = groupMenuByWorkspace([
      node('r', 'Kham ngoai tru', ' '),
      node('c', 'Child', ' r '),
      node('g', 'Grand', 'c'),
    ]);
    expect(orphans).toEqual([]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.roots[0]?.node.name).toBe('Kham ngoai tru');
    expect(groups[0]?.roots[0]?.children.map((n) => n.name)).toEqual(['Child', 'Grand']);
  });

  it('vòng cha + cha thiếu vào orphans hiện rõ, cây 2 cấp chuẩn không đổi', () => {
    const cycle = groupMenuByWorkspace([
      node('x', 'CycleA', 'y'),
      node('y', 'CycleB', 'x'),
      node('o', 'Orphan', 'missing'),
      node('oc', 'OrphanChild', 'o'),
    ]);
    expect(cycle.groups).toEqual([]);
    expect(cycle.orphans.map((n) => n.name)).toEqual([
      'CycleA',
      'CycleB',
      'Orphan',
      'OrphanChild',
    ]);
    const normal = groupMenuByWorkspace([
      node('r', 'Noi tru'),
      node('c1', 'A', 'r'),
      node('c2', 'B', 'r'),
    ]);
    expect(normal.orphans).toEqual([]);
    expect(normal.groups[0]?.roots[0]?.children.map((n) => n.name)).toEqual(['A', 'B']);
  });
});
