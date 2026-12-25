// dot-1924: BaseHosp residual ma dem trang ngoai placeholder/hide
// dot-1918 (stacked dd84f81a8, base V2.2 544f734ca; verify
// dot-1910 PASS; verify dot-1918 PASS tinh xuat hien truoc
// commit, khong fix-forward (ghi chu dem keywordPlaceholder
// 49 thay vi 48 trong report dot-1918).
// (a) Dropdown ngoai BaseCrudClient ghep ma nguyen van: nhom thu
// phi dlCode (dich buildChargeItemPageQuery trim category), khoa
// nguoi-dung departmentCode (dich /api/nguoi-dung zod trim +
// filterByDepartmentCode trim want), khu benh bqCode (khu trang
// thanh option value '' ma patientsInArea('') truoc day tra TAT CA
// benh nhan = o gia). Dedupe theo ma da trim, bo ma trang, giu
// nhan/thu tu dau, khong gop hoa/thuong.
// (b) Khop ma exact khong trim hai phia trong khi dich da trim:
// findMedicineByCode/findChargeItemByCode/matchesMedicineKeyword
// ypCode, SupplierDetail gysCode (BFF keyword zod trim),
// nguoi-dung/[account] account (da trim+lower phia want),
// filterByOrg (da lower), filterByDepartmentCode (want trim+lower),
// patientsInArea bqCode. Chi trim, khong gop hoa/thuong ma
// thuoc/phi/NCC (quyet dinh rieng), ma trang khong khop dong trang.
// O gia/hide ngoai BaseCrudClient: quet input/select con lai deu co
// dich that (CatalogClient/Orgs/SystemApps loc client trim+lower,
// Medicine jx da trim+dedupe jxCounts, ItemsDataByType trim+dedupe,
// BlockedActionForm chan co chu dich hien BlockedPanel); khong them
// hide moi. 7 trang loai tru parent + ReportUrl/role gate1480/hc
// parity/zxks/AuthToken nguyen; exact yp65/sfxm43 dot-2536, Ma van src=0,
// placeholder/hide dot-1918 giu.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { filterByOrg } from '../../src/lib/catalog';
import { dedupeDropdownOptions } from '../../src/lib/dropdown-options';
import { findChargeItemByCode, findMedicineByCode } from '../../src/lib/manage-api';
import { matchesMedicineKeyword } from '../../src/lib/medicine-jx-filter';
import { filterByDepartmentCode } from '../../src/lib/users';
import { patientsInArea } from '../../src/lib/ward-bed';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';
import { deptOptionsFromRows } from '../../src/app/to-chuc/nguoi-dung/UsersClient';
import { supplierDetailState } from '../../src/components/SupplierDetail';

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

describe('dot-1924 dedupe dropdown ma dem trang', () => {
  it('gop dem/trung, bo trang/vang, giu nhan dau, hoa/thuong tach', () => {
    expect(
      dedupeDropdownOptions([
        { value: '04', label: '04 — Phi kham' },
        { value: ' 04 ', label: 'trung dem' },
        { value: '   ', label: 'trang' },
        { value: null, label: 'vang' },
        { value: undefined, label: 'vang 2' },
        { value: 'ks01', label: 'Khoa 1' },
        { value: 'KS01', label: 'Khoa 1 hoa' },
        { value: 7, label: '7 — So' },
        { value: ' 7 ', label: 'trung so dem' },
      ]),
    ).toEqual([
      { value: '04', label: '04 — Phi kham' },
      { value: 'ks01', label: 'Khoa 1' },
      { value: 'KS01', label: 'Khoa 1 hoa' },
      { value: '7', label: '7 — So' },
    ]);
    expect(dedupeDropdownOptions([])).toEqual([]);
  });

  it('3 dropdown ngoai BaseCrudClient dung helper + dich trim', () => {
    const charge = read('src/components/ChargeItemSearch.tsx');
    expect(charge).toContain('dedupeDropdownOptions(');
    // dot-2124: needle cu 'value: c.dlCode' da bi dot-2106 thay bang
    // guard typeof+trim (dlCode so/object crash .trim/hien tho) roi
    // value: code — khoa hanh vi that, khong quay lai ma nguyen van.
    expect(charge).toContain("const code = typeof c.dlCode === 'string' ? c.dlCode.trim() : '';");
    expect(charge).toContain('return { value: code,');
    expect(charge).not.toContain('value: c.dlCode');
    expect(read('src/lib/manage-api.ts')).toContain('const cat = categoryCode.trim();');
    const users = read('src/app/to-chuc/nguoi-dung/UsersClient.tsx');
    // dot-2051: needle cu (inline trim/seen) da bi dot-2032 thay bang
    // deptOptionsFromRows (dedupe ma dem + hoa/thuong la mot khoa, bo
    // ma trang) — khoa hanh vi that thay needle, UI phai dung helper.
    expect(users).toContain('setDeptOptions(deptOptionsFromRows(collected))');
    expect(
      deptOptionsFromRows([
        { departmentCode: ' KS01 ', departmentName: ' Khoa 1 ' },
        { departmentCode: 'ks01', departmentName: 'Trung hoa/thuong' },
        { departmentCode: '   ', departmentName: 'Trang' },
        { departmentCode: null, departmentName: 'Vang' },
      ]),
    ).toEqual([{ code: 'KS01', name: 'Khoa 1' }]);
    const ward = read('src/components/WardBedClient.tsx');
    expect(ward).toContain('dedupeDropdownOptions(');
    expect(ward).toContain('value: a.bqCode');
    expect(ward).not.toContain("value={a.bqCode ?? ''}");
  });
});

describe('dot-1924 khop ma trim hai phia', () => {
  it('thuoc/hang muc: dem hai phia khop, trang khong khop, hoa/thuong tach', () => {
    const meds = [{ ypCode: ' AB1 ', ypmc: 'Thuoc A' }, { ypCode: '   ', ypmc: 'Trang' }] as never[];
    expect(findMedicineByCode(meds, 'AB1')?.ypmc).toBe('Thuoc A');
    expect(findMedicineByCode(meds, ' AB1 ')?.ypmc).toBe('Thuoc A');
    expect(findMedicineByCode(meds, 'ab1')).toBeNull();
    expect(findMedicineByCode(meds, '   ')).toBeNull();
    const items = [
      { sfxmCode: '20240613 ', sfxmmc: 'A' },
      { sfxmCode: ' 20240613', sfxmmc: 'B' },
      { sfxmCode: '   ', sfxmmc: 'Trang' },
    ] as never[];
    expect(findChargeItemByCode(items, '20240613')?.duplicateCount).toBe(2);
    expect(findChargeItemByCode(items, '   ')).toBeNull();
    expect(matchesMedicineKeyword({ ypCode: ' AB1 ', ypmc: 'X' } as never, 'AB1')).toBe(true);
    expect(matchesMedicineKeyword({ ypCode: 'AB1', ypmc: 'X' } as never, 'ab1')).toBe(false);
  });

  it('org/khoa/khu: trim + case da co, ma khu trang khong phai tat ca', () => {
    const orgRows = [
      { organizeId: ' ORG-1 ', topOrganizeId: null },
      { organizeId: null, topOrganizeId: 'org-2 ' },
      { organizeId: 'org-3', topOrganizeId: null },
      { organizeId: null, topOrganizeId: null },
    ];
    expect(filterByOrg(orgRows, ' org-1 ')).toHaveLength(2);
    expect(filterByOrg(orgRows, '   ')).toHaveLength(4);
    const userRows = [
      { account: 'a', departmentCode: ' KS01 ' },
      { account: 'b', departmentCode: 'ks02' },
      { account: 'c', departmentCode: null },
    ];
    expect(filterByDepartmentCode(userRows, ' ks01 ').map((r) => r.account)).toEqual(['a']);
    const areas = [{ bqCode: ' BQ1 ', bqmc: 'Khu 1' }, { bqCode: '  ', bqmc: 'Khu trang' }] as never[];
    const patients = [{ bqmc: 'Khu 1' }, { bqmc: 'Khu trang' }] as never[];
    expect(patientsInArea(patients, areas, 'BQ1')).toHaveLength(1);
    expect(patientsInArea(patients, areas, ' BQ1 ')).toHaveLength(1);
    expect(patientsInArea(patients, areas, '')).toEqual([]);
    expect(patientsInArea(patients, areas, '   ')).toEqual([]);
    expect(patientsInArea(patients, areas, null)).toHaveLength(2);
  });

  it('NCC/user detail trim phia dong', () => {
    // dot-2140: needle cu (r.gysCode ?? '').trim() da bi dot-2131 thay
    // bang supplierDetailState (typeof guard + trim hai phia, ma trang
    // khong khop dong trang, gysCode so huu han thanh chuoi theo spec
    // BFF) — khoa hanh vi that thay needle cu.
    expect(supplierDetailState([{ gysCode: ' NCC1 ' }], 'NCC1')?.row?.gysCode).toBe(' NCC1 ');
    expect(supplierDetailState([{ gysCode: '   ' }], '   ')?.row).toBeNull();
    expect(supplierDetailState([{ gysCode: 'ncc1' }], 'NCC1')?.row).toBeNull();
    expect(supplierDetailState('khong-phai-mang', 'NCC1')).toBeNull();
    expect(read('src/app/api/nguoi-dung/[account]/route.ts')).toContain(
      'r.account.trim().toLowerCase() === account.toLowerCase()',
    );
  });
});

describe('dot-1924 giu khoa cu', () => {
  it('exact yp65/sfxm43 dot-2536 + hc searchFields zt + placeholder/hide 1918 + Ma van src=0', () => {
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
