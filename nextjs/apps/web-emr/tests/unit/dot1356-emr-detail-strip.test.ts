import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  applyEntityEdits, detailEntries, isDeniedAutoColumn, rowKeyValue, scalarEntries,
} from '@/lib/emr-ui-helpers';

/**
 * dot-1356 (residual dot-1344, chồng bb121cc76): DetailList + dt chi tiết
 * (EmrRecordViews dt×2, h3 mục lồng EmrAdminViews145) không hiện trường
 * nhạy cảm/kỹ thuật — dùng chung denylist pickColumns dot-1344.
 * Ranh giới: EntityForm GIỮ nguyên trường nhập/sửa (không strip form).
 */
const root = join(__dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

const DENIED = [
  'OrganizeId', 'TopOrganizeId', 'sfzh', 'zjh', 'cardno', 'lxrdh',
  'CreatorCode', 'LastModifierCode', 'AppId',
  'accessToken', 'userPwd', 'appSecret', 'Password', 'apiKey',
];

describe('dot-1356 — detailEntries strip trường nhạy cảm/kỹ thuật', () => {
  const row = {
    zyh: '1', xm: 'An', cwmc: 'G1', zdmc: 'Chẩn đoán', Id: 'row-1',
    OrganizeId: 'org', TopOrganizeId: 'top', sfzh: '001', zjh: '002',
    cardno: '003', lxrdh: '090', CreatorCode: 'u1', LastModifierCode: 'u2',
    AppId: 'app', accessToken: 't', userPwd: 'p', appSecret: 's',
    nested: { a: 1 }, empty: '', nil: null,
  };

  it('bỏ mọi key denylist/credential, giữ trường nghiệp vụ + Id', () => {
    const keys = detailEntries(row).map(([k]) => k);
    for (const denied of DENIED) expect(keys).not.toContain(denied);
    expect(keys).toEqual(['zyh', 'xm', 'cwmc', 'zdmc', 'Id']);
  });

  it('không phân biệt hoa/thường (SFZH/CardNo/LXRDH/organizeid)', () => {
    const keys = detailEntries({
      SFZH: '1', CardNo: '2', LXRDH: '3', organizeid: '4', APPID: '5', xm: 'An',
    }).map(([k]) => k);
    expect(keys).toEqual(['xm']);
    for (const k of DENIED) expect(isDeniedAutoColumn(k)).toBe(true);
  });

  it('data null/rỗng/toàn trường bị strip -> [] (DetailList tự ẩn)', () => {
    expect(detailEntries(null)).toEqual([]);
    expect(detailEntries(undefined)).toEqual([]);
    expect(detailEntries({})).toEqual([]);
    expect(detailEntries({ sfzh: '001', OrganizeId: 'org' })).toEqual([]);
  });

  it('không đụng dữ liệu gốc: keyValue/thao tác từ row riêng còn nguyên', () => {
    const before = { ...row };
    detailEntries(row);
    expect(row).toEqual(before);
    expect(rowKeyValue(row)).toBe('row-1');
  });
});

describe('dot-1356 — ranh giới EntityForm giữ nguyên trường sửa', () => {
  it('scalarEntries/applyEntityEdits không strip (LXRDH/sfzh vẫn sửa/gửi được)', () => {
    const entity = { XM: 'An', LXRDH: '090', sfzh: '001', OrganizeId: 'org' };
    expect(scalarEntries(entity).map(([k]) => k)).toEqual(['XM', 'LXRDH', 'sfzh', 'OrganizeId']);
    expect(applyEntityEdits(entity, { LXRDH: '091' })).toEqual({ ...entity, LXRDH: '091' });
  });

  it('component: DetailList/dt/h3 dùng denylist, EntityForm không', () => {
    const ui = read('src/components/EmrUi.tsx');
    expect(ui).toContain('const entries = detailEntries(data);');
    // EntityForm vẫn dựng từ scalarEntries, không lọc denylist
    expect(ui).toContain('scalarEntries(initial)');
    expect(ui).not.toMatch(/scalarEntries\(initial\)[^\n]*isDenied/);

    const record = read('src/components/EmrRecordViews.tsx');
    expect(record).toContain('detailEntries(data)');
    expect(record).toContain('!isDeniedAutoColumn(key)');

    const admin = read('src/components/EmrAdminViews145.tsx');
    expect(admin).toContain('!isDeniedAutoColumn(entry[0])');
    // requiredFields trang bìa giữ LXRDH cho form sửa
    expect(read('src/components/EmrRecordViews145.tsx')).toContain("'LXRDH'");
  });

  it('consumer DetailList display-only, không lấy keyValue từ trường hiển thị', () => {
    for (const f of [
      'src/components/EmrAdminViews145.tsx',
      'src/components/EmrRecordViews145.tsx',
      'src/components/PrintDataView.tsx',
    ]) {
      const src = read(f);
      expect(src).toContain('<DetailList');
      // keyValue luôn từ row DataTable riêng (rowKeyValue(r)), không từ DetailList
      expect(src).not.toMatch(/DetailList[^>]*keyValue/);
    }
  });
});
