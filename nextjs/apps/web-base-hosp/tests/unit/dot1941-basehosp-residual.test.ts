// dot-1941: BaseHosp residual dot-1934 (stacked 9a9fb32f2, base
// V2.2 544f734ca) + FIX-FORWARD BAT BUOC verify dot-1932
// CONDITIONAL 2 dieu kien (von giao dot-1934 nhung dot-1934 da
// commit truoc khi verify xuat hien):
// (1) authorityTreeFromRows: la parentId '   '/'' trim thanh ''
// bien thanh nhom rong, selected mat, csv '' -> PListOrClear xoa
// het uy quyen. Nhom chi khi parentId goc == null; la parentId
// trang/rong vao "Quyen khac" giu selected, csv co id la.
// (2) Dedupe hop nhat checkstate: duty [{D1,0},{' D1 ',1}] ->
// selected [] (truoc dot-1932 co D1), authority la trung dem
// tuong tu; giu dong dau options/leaves, selected/checked OR moi
// dong trung, test ca thu tu nguoc.
// Residual rieng: nhan ten dem trang con o liveOptions/duty/
// authority/dropdown-options/CatalogClient cellText (trang dem
// khong thanh —)/UsersClient ten khoa dem lam sort sai + ten
// khoa/to chuc/zt dem; race load UsersClient/StaffClient khong
// seq (phan hoi cham ghi de ket qua moi) -> seqRef nhu noi khac.
// Payload khong doi (chi nhan hien thi + selected dung goc).
// 7 trang loai tru parent + ReportUrl/role gate1480/hc parity/
// zxks/AuthToken nguyen; exact yp65/sfxm43 dot-2536, hc ['zt'], Ma van
// src=0, placeholder50/hide3 giu. Khong noi khoa cu.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  allowEditBlocksEdit,
  authorityListCsv,
  authorityTreeFromRows,
  dutyListSubmitValue,
  dutySelectionFromRows,
  knownFlagCellLabel,
  liveOptionsFromRows,
} from '../../src/components/BaseCrudClient';
import { cellText } from '../../src/components/CatalogClient';
import { dedupeDropdownOptions } from '../../src/lib/dropdown-options';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';
import { deptOptionsFromRows } from '../../src/app/to-chuc/nguoi-dung/UsersClient';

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

describe('dot-1941 fix-forward verify dot-1932 dieu kien 1: la parentId trang/rong', () => {
  it("parentId '   ' va '' la la Quyen khac giu selected, khong thanh nhom", () => {
    for (const parentId of ['   ', '']) {
      const { groups, selected } = authorityTreeFromRows([
        { id: 'qx-orphan', text: 'Mồ côi', value: 'X', parentId, checkstate: 1 },
      ]);
      expect(groups.map((g) => [g.id, g.text, g.leaves.map((l) => l.id)])).toEqual([
        ['', 'Quyền khác', ['qx-orphan']],
      ]);
      expect(selected).toEqual(['qx-orphan']);
      expect(authorityListCsv(groups, selected)).toBe('qx-orphan');
    }
    // Nhom that parentId null/undefined van la nhom; la trang di
    // cung cay khong pha csv nhom that.
    const { groups, selected } = authorityTreeFromRows([
      { id: '1', text: 'Thuốc đặc biệt', parentId: null, checkstate: 0 },
      { id: 'qx-a', text: 'Thuốc A', value: 'A', parentId: '1', checkstate: 1 },
      { id: 'qx-b', text: 'Thuốc B', value: 'B', parentId: '  ', checkstate: 1 },
      { id: 'qx-c', text: 'Thuốc C', value: 'C', parentId: '', checkstate: 0 },
    ]);
    expect(groups.map((g) => [g.id, g.leaves.map((l) => l.id)])).toEqual([
      ['1', ['qx-a']],
      ['', ['qx-b', 'qx-c']],
    ]);
    expect(selected).toEqual(['qx-a', 'qx-b']);
    expect(authorityListCsv(groups, selected)).toBe('1,qx-a,qx-b');
  });
});

describe('dot-1941 fix-forward verify dot-1932 dieu kien 2: dedupe OR checkstate', () => {
  it('duty: ca hai thu tu trung dem deu giu selected, option dong dau', () => {
    const reverse = dutySelectionFromRows([
      { id: 'D1', text: 'Bác sĩ', checkstate: 0 },
      { id: ' D1 ', text: 'Trùng đệm', checkstate: 1 },
    ]);
    expect(reverse).toEqual({ options: [{ id: 'D1', text: 'Bác sĩ' }], selected: ['D1'] });
    expect(dutyListSubmitValue(true, reverse.selected)).toBe('D1');
    const forward = dutySelectionFromRows([
      { id: ' D1 ', text: 'Bác sĩ', checkstate: 1 },
      { id: 'D1', text: 'Trùng đệm', checkstate: 0 },
    ]);
    expect(forward).toEqual({ options: [{ id: 'D1', text: 'Bác sĩ' }], selected: ['D1'] });
    // Trung ca hai chua chon van khong chon; hoa/thuong tach rieng.
    expect(
      dutySelectionFromRows([
        { id: 'D1', text: 'A', checkstate: 0 },
        { id: ' D1 ', text: 'B', checkstate: 0 },
        { id: 'd1', text: 'C', checkstate: 1 },
      ]).selected,
    ).toEqual(['d1']);
  });

  it('authority: ca hai thu tu la trung dem deu giu selected/csv', () => {
    for (const rows of [
      [
        { id: 'qx-a', text: 'Thuốc A', value: 'A', parentId: '1', checkstate: 0 },
        { id: ' qx-a ', text: 'Trùng đệm', value: 'A2', parentId: '1', checkstate: 1 },
      ],
      [
        { id: ' qx-a ', text: 'Thuốc A', value: 'A', parentId: '1', checkstate: 1 },
        { id: 'qx-a', text: 'Trùng đệm', value: 'A2', parentId: '1', checkstate: 0 },
      ],
    ]) {
      const { groups, selected } = authorityTreeFromRows([
        { id: '1', text: 'Thuốc đặc biệt', parentId: null, checkstate: 0 },
        ...rows,
      ]);
      expect(groups[0].leaves).toEqual([{ id: 'qx-a', text: 'Thuốc A', value: 'A' }]);
      expect(selected).toEqual(['qx-a']);
      expect(authorityListCsv(groups, selected)).toBe('1,qx-a');
    }
  });
});

describe('dot-1941 nhan ten dem trang', () => {
  it('liveOptions/duty/authority/dropdown trim nhan, value khong doi', () => {
    expect(liveOptionsFromRows([{ id: ' BA1 ', text: '  Bệnh án 1  ' }])).toEqual([
      { value: 'BA1', label: 'Bệnh án 1' },
    ]);
    expect(dutySelectionFromRows([{ id: 'D1', text: '  Bác sĩ  ', checkstate: 1 }])).toEqual({
      options: [{ id: 'D1', text: 'Bác sĩ' }],
      selected: ['D1'],
    });
    const { groups } = authorityTreeFromRows([
      { id: '1', text: '  Thuốc đặc biệt  ', parentId: null },
      { id: 'qx-a', text: '  Thuốc A  ', value: 'A', parentId: '1', checkstate: 1 },
    ]);
    expect(groups[0].text).toBe('Thuốc đặc biệt');
    expect(groups[0].leaves[0].text).toBe('Thuốc A');
    expect(dedupeDropdownOptions([{ value: ' 04 ', label: '  Phí khám  ' }])).toEqual([
      { value: '04', label: 'Phí khám' },
    ]);
    const charge = read('src/components/ChargeItemSearch.tsx');
    // dot-2140: needle cu c.dlmc?.trim() da bi dot-2106 thay bang
    // typeof guard (dlmc so/object crash .trim/hien tho) — khoa ban that.
    expect(charge).toContain("const name = typeof c.dlmc === 'string' ? c.dlmc.trim() : '';");
    expect(charge).toContain('label: name ? `${code} — ${name}` : code');
    expect(charge).not.toContain("label: `${(c.dlCode ?? '').trim()} — ${c.dlmc ?? ''}`");
    const ward = read('src/components/WardBedClient.tsx');
    expect(ward).toContain('a.bqmc.trim()');
  });

  it('CatalogClient cellText: trang dem thanh —, ten dem trim, keys trim/bo trang', () => {
    expect(cellText('   ', 'text')).toBe('—');
    expect(cellText('  Tên thuốc  ', 'text')).toBe('Tên thuốc');
    expect(cellText(null, 'text')).toBe('—');
    expect(cellText(0, 'text')).toBe('0');
    expect(cellText({ ' a ': 1, '  ': 2, b: 3 }, 'keys')).toBe('a, b');
    expect(cellText({ '  ': 1 }, 'keys')).toBe('—');
  });

  it('UsersClient/StaffClient: ten khoa dem trim truoc sort, zt dem, race seqRef', () => {
    const users = read('src/app/to-chuc/nguoi-dung/UsersClient.tsx');
    // dot-2051: needle cu row.departmentName.trim() da bi dot-2032
    // thay bang deptOptionsFromRows (trim ten truoc sort) — khoa
    // hanh vi: ten dem trim, sort theo ten da trim (dem trang dau
    // khong day 'B khoa' len truoc 'A khoa').
    expect(
      deptOptionsFromRows([
        { departmentCode: 'KS02', departmentName: '  B khoa  ' },
        { departmentCode: 'KS01', departmentName: 'A khoa' },
      ]),
    ).toEqual([
      { code: 'KS01', name: 'A khoa' },
      { code: 'KS02', name: 'B khoa' },
    ]);
    expect(users).not.toContain('row.departmentName?.trim() ? row.departmentName : code');
    expect(users).toContain('r.departmentName?.trim()');
    expect(users).toContain('r.organizeName?.trim()');
    expect(users).toContain("r.zt.trim() === '1'");
    expect(users).toContain('const seqRef = useRef(0);');
    expect(users).toContain('if (seq !== seqRef.current) return;');
    const staff = read('src/app/to-chuc/nhan-vien/StaffClient.tsx');
    expect(staff).toContain('const seqRef = useRef(0);');
    expect(staff).toContain('if (seq !== seqRef.current) return;');
  });
});

describe('dot-1941 residual verify dot-1934 (khong chan, don kem)', () => {
  it('AllowEdit trang/rong suy tu OrganizeId, gate chan khi org */trang', () => {
    expect(knownFlagCellLabel('AllowEdit', '   ', { OrganizeId: '*' })).toBe('Không');
    expect(knownFlagCellLabel('AllowEdit', '', { OrganizeId: ' * ' })).toBe('Không');
    expect(allowEditBlocksEdit({ AllowEdit: '   ', OrganizeId: '*' })).toBe(true);
    expect(knownFlagCellLabel('AllowEdit', '   ', { OrganizeId: 'org1' })).toBe('Có');
    expect(knownFlagCellLabel('AllowEdit', '   ', {})).toBeUndefined();
    expect(allowEditBlocksEdit({ AllowEdit: '   ' })).toBe(false);
    const ward = read('src/components/WardBedClient.tsx');
    expect(ward).toContain('key={JSON.stringify([r.ks, r.bq])}');
  });
});

describe('dot-1941 giu khoa cu', () => {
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
