// dot-1932: BaseHosp residual dot-1924 (stacked f50d757a3, base
// V2.2 544f734ca; verify dot-1924 PASS tinh xuat hien truoc
// commit + verify dot-1918 PASS, khong fix-forward bat buoc).
// (a) BaseCrudClient liveOptionsFromRows/dutySelectionFromRows/
// authorityTreeFromRows giu id nguyen van: ma dem thanh option/
// checkbox trung gia trong khi submit form trim moi field khong-
// phai-password va PList backend trim tung phan csv dutyList/
// AuthorityList; ma trang thanh option trang, duty id trang da
// chon gui dutyList=' ' ma PListOrClear coi la xoa het vi tri;
// authority parentId '1' khong khop nhom ' 1 ' lam la roi thanh
// "Quyen khac" va csv thieu id nhom; duty trung dong khong dedupe.
// Trim id/parentId/value, bo ma/nhan trang, dedupe giu dong dau,
// khong gop hoa/thuong. Kem dictSelectOptions/preload select/nhan
// cot liveOptions khop ma da trim (payload submit von trim).
// (b) WardBed widget khu map areas nguyen van: khu trung/dem thanh
// widget trung dem lai cung BN, khu ma trang thanh widget gia
// khong chon duoc o dropdown dot-1924. countPatientsByArea dedupe
// theo bqCode da trim giu khu dau, bo ma trang; so khu + empty
// theo areaCounts, khong gop hoa/thuong.
// 7 trang loai tru parent + ReportUrl/role gate1480/hc parity/zxks/
// AuthToken nguyen; exact yp65/sfxm43 dot-2536, Ma van src=0,
// placeholder50/hide3 giu. Residual: knownSelectCellLabel/
// knownFlagCellLabel con khop exact gia tri dem (nhan cot tinh),
// relations khu-theo-khoa con nguyen van.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  authorityListCsv,
  authorityTreeFromRows,
  dictSelectOptions,
  dutyListSubmitValue,
  dutySelectionFromRows,
  liveOptionsFromRows,
} from '../../src/components/BaseCrudClient';
import { countPatientsByArea } from '../../src/lib/ward-bed';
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

describe('dot-1932 BaseCrudClient id dem trang', () => {
  it('liveOptionsFromRows: trim/dedupe/bo trang, hoa-thuong tach, nhan dau', () => {
    expect(
      liveOptionsFromRows([
        { id: ' BA1 ', text: 'Bệnh án 1' },
        { id: 'BA1', text: 'Trùng đệm' },
        { id: '   ', text: 'Trắng' },
        { id: 'BA2', text: '   ' },
        { id: 'ba1', text: 'Thường' },
        { id: 7, text: 'Bảy' },
        { id: ' 7 ', text: 'Trùng số đệm' },
      ]),
    ).toEqual([
      { value: 'BA1', label: 'Bệnh án 1' },
      { value: 'ba1', label: 'Thường' },
      { value: '7', label: 'Bảy' },
    ]);
    expect(
      liveOptionsFromRows([{ dlCode: ' 04 ', dlmc: 'Phí khám' }], 'dlCode', 'dlmc'),
    ).toEqual([{ value: '04', label: 'Phí khám' }]);
    // preload dem khop option da trim, khong them option trung gia;
    // ma ngoai danh sach hien ma da trim; trang khong them.
    expect(dictSelectOptions([{ value: 'BA1', label: 'Bệnh án 1' }], ' BA1 ')).toEqual([
      { value: '', label: '==Vui lòng chọn==' },
      { value: 'BA1', label: 'Bệnh án 1' },
    ]);
    expect(dictSelectOptions([], ' 99 ')).toEqual([
      { value: '', label: '==Vui lòng chọn==' },
      { value: '99', label: '99' },
    ]);
    expect(dictSelectOptions([], '   ')).toEqual([
      { value: '', label: '==Vui lòng chọn==' },
    ]);
    const crud = read('src/components/BaseCrudClient.tsx');
    expect(crud).toContain("o.value === identityText(row[c.key])"); // dot-2053 scalar guard
    expect(crud).toContain("f.type === 'select'");
  });

  it('dutySelectionFromRows: trim/dedupe/bo trang, khong gui dutyList trang xoa het', () => {
    const sel = dutySelectionFromRows([
      { id: ' D1 ', text: 'Bác sĩ', checkstate: 1 },
      { id: 'D1', text: 'Trùng đệm', checkstate: 0 },
      { id: '   ', text: 'Trắng', checkstate: 1 },
      { id: 'D2', text: '  ', checkstate: 1 },
      { id: 'd1', text: 'Thường', checkstate: 0 },
    ]);
    expect(sel).toEqual({
      options: [
        { id: 'D1', text: 'Bác sĩ' },
        { id: 'd1', text: 'Thường' },
      ],
      selected: ['D1'],
    });
    expect(dutyListSubmitValue(true, sel.selected)).toBe('D1');
    expect(dutySelectionFromRows([{ id: ' ', text: 'Trắng', checkstate: 1 }])).toEqual({
      options: [],
      selected: [],
    });
  });

  it('authorityTreeFromRows: parentId dem khop nhom, csv du id nhom, bo trang/trung', () => {
    const { groups, selected } = authorityTreeFromRows([
      { id: ' 1 ', text: 'Thuốc đặc biệt', parentId: null, checkstate: 0 },
      { id: '1', text: 'Nhóm trùng đệm', parentId: null, checkstate: 0 },
      { id: ' qx-a ', text: 'Thuốc gây nghiện', value: ' GN ', parentId: '1', checkstate: 1 },
      { id: 'qx-a', text: 'Trùng', value: 'TR', parentId: ' 1 ', checkstate: 0 },
      { id: '  ', text: 'Trắng', parentId: '1', checkstate: 1 },
      { id: 'qx-b', text: '  ', parentId: '1', checkstate: 1 },
      { id: 'QX-A', text: 'Hoa', value: 'GN2', parentId: ' 1', checkstate: 0 },
    ]);
    expect(groups.map((g) => [g.id, g.text, g.leaves.map((l) => l.id)])).toEqual([
      ['1', 'Thuốc đặc biệt', ['qx-a', 'QX-A']],
    ]);
    expect(groups[0].leaves[0]).toEqual({
      id: 'qx-a',
      text: 'Thuốc gây nghiện',
      value: 'GN',
    });
    expect(selected).toEqual(['qx-a']);
    expect(authorityListCsv(groups, selected)).toBe('1,qx-a');
  });
});

describe('dot-1932 WardBed widget khu', () => {
  it('countPatientsByArea: dedupe dem/trung, bo ma trang, hoa-thuong tach', () => {
    const areas = [
      { bqCode: ' BQ1 ', bqmc: 'Khu 1' },
      { bqCode: 'BQ1', bqmc: 'Khu 1 trùng' },
      { bqCode: '   ', bqmc: 'Khu trắng' },
      { bqCode: null, bqmc: 'Khu vắng' },
      { bqCode: 'bq1', bqmc: 'Khu thường' },
      { bqCode: 'BQ2', bqmc: '  ' },
    ] as never[];
    const patients = [{ bqmc: 'Khu 1' }, { bqmc: ' Khu 1 ' }, { bqmc: 'Khu trắng' }] as never[];
    const counts = countPatientsByArea(patients, areas);
    expect(counts.map((c) => [c.area.bqCode, c.count])).toEqual([
      ['BQ1', 2],
      ['bq1', 0],
      ['BQ2', 0],
    ]);
    const ward = read('src/components/WardBedClient.tsx');
    expect(ward).toContain('{areaCounts.length} khu bệnh');
    expect(ward).toContain('areaCounts.length === 0');
    expect(ward).not.toContain('{areas.length} khu bệnh');
  });
});

describe('dot-1932 giu khoa cu', () => {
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
