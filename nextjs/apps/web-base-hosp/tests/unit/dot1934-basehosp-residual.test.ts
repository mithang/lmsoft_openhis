// dot-1934: BaseHosp residual dot-1932 (stacked c788ef1b9, base
// V2.2 544f734ca; verify dot-1924 PASS, verify dot-1932 chua co
// luc viet test nay - kiem lai truoc commit, FAIL/CONDITIONAL co
// dieu kien code/test thi fix-forward trong round nay).
// (a) knownSelectCellLabel/knownFlagCellLabel khop exact gia tri
// dem: ma dong ' 1 ' rot nhan cot select tinh hien ma tho, co
// ' 0 ' rot nhan va AllowEdit ' 0 ' lam gate sua khong chan du
// cot la Khong, OrganizeId ' * '/trang suy sai thanh Co, zt
// ' 1 ' lam Locked thanh Vo hieu. Trim hai phia, ma trang khong
// khop option/dong trang, khong gop hoa/thuong, payload khong doi
// (submit form von trim field khong-phai-password).
// (b) Bang quan he khu-theo-khoa map relations nguyen van: dong
// trung/dem thanh dong trung gia, ma trang hien o trong va dem
// dong gom dong gia. dedupeWardDeptRelations trim ma/ten, bo
// dong thieu ma khoa/khu, dedupe cap ma da trim giu dong dau,
// ten trang -> null hien —, khong gop hoa/thuong; dem/empty/map
// theo relationRows.
// 7 trang loai tru parent + ReportUrl/role gate1480/hc parity/zxks/
// AuthToken nguyen; exact yp65/sfxm43 dot-2536, hc ['zt'], Ma van src=0,
// placeholder50/hide3 giu. Khong noi khoa cu (test dot-1546/1557/
// 1566/1587/1803/1814/1821/1861 dung ma sach, khong doi ky vong).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  allowEditBlocksEdit,
  knownFlagCellLabel,
  knownSelectCellLabel,
} from '../../src/components/BaseCrudClient';
import { dedupeWardDeptRelations } from '../../src/lib/ward-bed';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';

const unitDir = dirname(fileURLToPath(import.meta.url));
const appRoot = join(unitDir, '../..');
const read = (p: string) => readFileSync(join(appRoot, p), 'utf8');
const names = (src: string) => [...src.matchAll(/\{\s*name: '([^']+)'/g)].map((m) => m[1]);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const MZ = [
  { value: '0', label: 'Chung' },
  { value: '1', label: 'Ngoại trú' },
  { value: '2', label: 'Nội trú' },
];

describe('dot-1934 knownSelectCellLabel dem trang', () => {
  it('trim gia tri dong + option, ma trang khong khop, hoa-thuong tach', () => {
    expect(knownSelectCellLabel('mzzybz', ' 1 ', MZ)).toBe('Ngoại trú');
    expect(knownSelectCellLabel('mzzybz', '1', [{ value: ' 1 ', label: 'Đệm option' }])).toBe(
      'Đệm option',
    );
    expect(knownSelectCellLabel('mzzybz', '   ', MZ)).toBeUndefined();
    expect(knownSelectCellLabel('mzzybz', ' ', [{ value: ' ', label: 'Trắng giả' }])).toBeUndefined();
    expect(knownSelectCellLabel('mzzybz', ' 9 ', MZ)).toBeUndefined();
    expect(knownSelectCellLabel('mzzybz', 1, MZ)).toBe('Ngoại trú');
    expect(
      knownSelectCellLabel('Target', ' open ', [{ value: 'open', label: 'Trang bật lên' }]),
    ).toBe('Trang bật lên');
    expect(
      knownSelectCellLabel('Target', 'OPEN', [{ value: 'open', label: 'Trang bật lên' }]),
    ).toBeUndefined();
    expect(
      knownSelectCellLabel('Gender', ' true ', [{ value: 'true', label: 'Nam' }]),
    ).toBe('Nam');
    // dot-1601 ma 0 legacy dem van ra nhan goc, khong them option 0.
    expect(
      knownSelectCellLabel('CollectionMethod', ' 0 ', [{ value: '1', label: 'Số lần dịch vụ' }]),
    ).toBe('Thời lượng');
    // Ngoai allowlist van undefined du dem dung ma.
    expect(knownSelectCellLabel('ReportType', ' 1 ', [{ value: '1', label: 'X' }])).toBeUndefined();
  });
});

describe('dot-1934 knownFlagCellLabel dem trang', () => {
  it('co dem ra nhan, trang/la khong thanh co, hoa-thuong tach', () => {
    expect(knownFlagCellLabel('ynwbz', ' 1 ')).toBe('Trong viện');
    expect(knownFlagCellLabel('ynwbz', ' 0 ')).toBe('Ngoài viện');
    expect(knownFlagCellLabel('fybz', ' false ')).toBe('Không cho phép phát thuốc');
    expect(knownFlagCellLabel('ynwbz', '   ')).toBeUndefined();
    expect(knownFlagCellLabel('ynwbz', ' TRUE ')).toBeUndefined();
    expect(knownFlagCellLabel('ynwbz', ' 2 ')).toBeUndefined();
    expect(knownFlagCellLabel('Locked', ' 0 ', { zt: ' 1 ' })).toBe('Bình thường');
    expect(knownFlagCellLabel('Locked', null, { zt: ' 1 ' })).toBe('Bình thường');
    expect(knownFlagCellLabel('Locked', ' 1 ', { zt: '1' })).toBe('Vô hiệu');
    expect(knownFlagCellLabel('Locked', ' x ', { zt: '1' })).toBeUndefined();
  });

  it('AllowEdit dem: cot Khong thi gate chan sua, OrganizeId dem suy dung', () => {
    expect(knownFlagCellLabel('AllowEdit', ' 0 ', {})).toBe('Không');
    expect(allowEditBlocksEdit({ AllowEdit: ' 0 ' })).toBe(true);
    expect(allowEditBlocksEdit({ AllowEdit: ' 1 ' })).toBe(false);
    expect(knownFlagCellLabel('AllowEdit', undefined, { OrganizeId: ' * ' })).toBe('Không');
    expect(knownFlagCellLabel('AllowEdit', undefined, { OrganizeId: '   ' })).toBe('Không');
    expect(knownFlagCellLabel('AllowEdit', undefined, { OrganizeId: ' org1 ' })).toBe('Có');
    expect(allowEditBlocksEdit({ OrganizeId: ' * ' })).toBe(true);
  });

  it('listTypeName trang la rong, OrganizeId trang khong thanh Co', () => {
    expect(knownFlagCellLabel('listTypeName', '')).toBe('Thuốc thang Đông y');
    expect(knownFlagCellLabel('listTypeName', '   ')).toBe('Thuốc thang Đông y');
    expect(knownFlagCellLabel('listTypeName', null)).toBeUndefined();
    expect(knownFlagCellLabel('listTypeName', ' Thuốc thang ')).toBeUndefined();
    expect(knownFlagCellLabel('OrganizeId', '   ')).toBeUndefined();
    expect(knownFlagCellLabel('OrganizeId', ' org1 ')).toBe('Có');
    expect(knownFlagCellLabel('checkstate', ' 2 ')).toBe('Đã gán');
  });
});

describe('dot-1934 relations khu-theo-khoa', () => {
  it('trim/dedupe/bo thieu ma, ten trang null, hoa-thuong tach, giu dong dau', () => {
    expect(
      dedupeWardDeptRelations([
        { ks: ' KS01 ', ksmc: ' Khoa Nội ', bq: ' BQ1 ', bqmc: ' Khu 1 ' },
        { ks: 'KS01', ksmc: 'Trùng đệm', bq: 'BQ1', bqmc: 'Trùng' },
        { ks: '   ', ksmc: 'Thiếu khoa', bq: 'BQ1', bqmc: 'Khu 1' },
        { ks: 'KS02', ksmc: 'Thiếu khu', bq: '  ', bqmc: 'Trắng' },
        { ks: null, ksmc: null, bq: null, bqmc: null },
        { ks: 'ks01', ksmc: 'Thường', bq: 'BQ1', bqmc: 'Khu 1' },
        { ks: 'KS01', ksmc: '   ', bq: 'BQ2', bqmc: null },
      ]),
    ).toEqual([
      { ks: 'KS01', ksmc: 'Khoa Nội', bq: 'BQ1', bqmc: 'Khu 1' },
      { ks: 'ks01', ksmc: 'Thường', bq: 'BQ1', bqmc: 'Khu 1' },
      { ks: 'KS01', ksmc: null, bq: 'BQ2', bqmc: null },
    ]);
    const ward = read('src/components/WardBedClient.tsx');
    expect(ward).toContain('dedupeWardDeptRelations(relations)');
    expect(ward).toContain('{relationRows.length} dòng');
    expect(ward).toContain('relationRows.length === 0');
    expect(ward).toContain('relationRows.map((r) => (');
    expect(ward).not.toContain('relations.map(');
    expect(ward).not.toContain('{relations.length} dòng');
  });
});

describe('dot-1934 giu khoa cu', () => {
  it('exact yp65/sfxm43 dot-2536 + hc searchFields zt + placeholder50/hide3 + Ma van src=0', () => {
    const yp = read('src/app/he-thong/thu-vien-chung/page.tsx');
    expect(names(yp)).toHaveLength(65);
    expect(commonLibraryTabConfigs.sfxm.fields).toHaveLength(43); // dot-2536 sfxm cot/form-only theo goc (36+7)
    expect(commonLibraryTabConfigs.hc.searchFields?.map((f) => f.name)).toEqual(['zt']);
    const srcFiles = walk(join(appRoot, 'src')).filter((p) => /\.(ts|tsx)$/.test(p));
    const all = srcFiles.map((p) => readFileSync(p, 'utf8')).join('\n');
    expect(all).not.toContain('Mã vần');
    // dot-2564 review89 X-35: 49->50, dot-2560 Staff gan keywordPlaceholder
    // dung txt_keyword goc Staff/Index:34 (Ho ten/Ma nhan vien/Dien thoai).
    expect([...all.matchAll(/keywordPlaceholder:/g)]).toHaveLength(50);
    // dot-2559 heavy gate: hideKeyword con 3 trang (don-thuoc-dien-tu/du-an/ung-dung).
    expect([...all.matchAll(/hideKeyword: true/g)]).toHaveLength(3);
    for (const excluded of [
      'src/app/he-thong/bao-cao/page.tsx',
      'src/app/he-thong/tu-van/page.tsx',
      'src/app/thanh-toan/co-so-bao-hiem-y-te/page.tsx',
      'src/app/to-chuc/nguoi-dung/page.tsx',
      'src/app/to-chuc/to-hop/page.tsx',
    ]) {
      const page = read(excluded);
      expect(page, excluded).not.toContain('keywordPlaceholder');
      expect(page, excluded).not.toContain('hideKeyword');
    }
    // dot-2564: nhan-vien khong con loai tru, khoa placeholder goc Staff.
    expect(read('src/app/to-chuc/nhan-vien/page.tsx')).toContain(
      "keywordPlaceholder: 'Họ tên/Mã nhân viên/Điện thoại'",
    );
  });
});
