// dot-1962: BaseHosp residual dot-1950 (stacked eed605d9e, base
// V2.2 544f734ca; verify dot-1950 PASS xuat hien truoc commit,
// fix-forward residual writeBusy saveEmp/saveAuth + seq sau
// validate): applied
// con sot + known-label dem + nhan raw/dedupe-trim ngoai
// BaseCrudClient, chung minh than ham cu bang node: mzzybz
// ' 1 ' hien ma tho, ybbz ' 1 ' hien ma tho, zt chi tiet
// ' 1 ' thanh 'Trang thai  1 ', gotoPage dung draft 'B' thay
// applied 'A', Ybbl tai A sua ma thanh B luu rows A duoi B,
// ItemsData parentId ' p1 ' khong khop id 'p1' nut con thanh
// goc, ten co so/ung dung trang dem truthy hien o trong.
// Payload khong doi (chi trim ma/nhan, loc applied dung loc da
// tim, khong gop hoa/thuong). 7 trang loai tru parent +
// ReportUrl/role gate1480/hc parity nguyen; exact yp65/sfxm43 dot-2536,
// hc ['zt'], Ma van src=0, placeholder50/hide3 giu.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { mzzybzLabelClient } from '../../src/components/ChargeItemSearch';
import { commonLibraryTabConfigs } from '../../src/components/CommonLibraryTabs';
import { itemsTypeNodesFromData, flattenItemsTypeTree } from '../../src/components/ItemsDataByType';
import { ybbzLabelClient } from '../../src/components/MedicineDetail';
import { mzzybzLabel } from '../../src/lib/manage-api';
import { normalizeOrg } from '../../src/lib/orgs';
import { normalizeRegApp } from '../../src/lib/reg-apps';
import { bedCellsForArea, countPatientsByArea } from '../../src/lib/ward-bed';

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

describe('dot-1962 known-label dem trang', () => {
  it('mzzybz client/BFF + ybbz ma dem khop nhan, trang dem fallback', () => {
    expect(mzzybzLabelClient(' 1 ')).toBe('Ngoại trú');
    expect(mzzybzLabelClient(' 0 ')).toBe('Chung');
    expect(mzzybzLabelClient('   ')).toBe('—');
    expect(mzzybzLabel(' 2 ')).toBe('Nội trú');
    expect(mzzybzLabel('   ')).toBe('Chưa có dữ liệu');
    expect(mzzybzLabel(' 9 ')).toBe('Mã 9 (chưa xác minh ý nghĩa)');
    expect(ybbzLabelClient(' 1 ')).toBe('Có');
    expect(ybbzLabelClient(' 0 ')).toBe('Không');
    expect(ybbzLabelClient('   ')).toBe('—');
  });

  it('UserDetail zt/text/dept/org trim nhu UsersClient', () => {
    const src = read('src/app/to-chuc/nguoi-dung/[account]/UserDetailClient.tsx');
    expect(src).toContain("row.zt?.trim() ?"); // dot-1994: guard truoc, zt.trim() trong nhanh
    expect(src).toContain("row.zt.trim() === '1' ? 'Đang dùng'");
    expect(src).toContain('row.departmentName?.trim()');
    expect(src).toContain('row.organizeName?.trim()');
    expect(src).toContain("v.trim() === '' ? '—' : v.trim()"); // dot-2050 guard kiểu, trim giữ
  });
});

describe('dot-1962 applied con sot', () => {
  it('BaseCrudClient appliedKeyword/appliedSearch: trang/tai lai/select', () => {
    const src = read('src/components/BaseCrudClient.tsx');
    expect(src).toContain('const [appliedKeyword, setAppliedKeyword] = useState(\'\');');
    expect(src).toContain('const [appliedSearch, setAppliedSearch]');
    expect(src).toContain('function applySearch() {');
    expect(src).toContain('setAppliedKeyword(keyword);');
    // tai lai sau luu/action/xoa + chuyen trang dung applied
    expect([...src.matchAll(/load\(page, appliedKeyword, appliedSearch\)/g)]).toHaveLength(3);
    expect([...src.matchAll(/load\(p, appliedKeyword, appliedSearch\)/g)]).toHaveLength(2);
    // select loc ap ngay chi khoa cua no, khong keo draft text
    expect(src).toContain('const nextApplied = { ...appliedSearch, [f.name]: e.target.value };');
    expect(src).toContain('void load(1, appliedKeyword, nextApplied);');
    expect(src).not.toContain('load(p, keyword, search)');
    // fix-forward verify dot-1950: ghi cheo panel dung writeBusy
    expect([...src.matchAll(/writeBusyRef\.current = true;/g)]).toHaveLength(6); // dot-2559: +1 panel ghi
    const empAt = src.indexOf('async function saveEmpowerment');
    const empBody = src.slice(empAt, src.indexOf('async function loadAuthorityGrid', empAt));
    expect(empBody.indexOf('empSelected.length === 0')).toBeLessThan(
      empBody.indexOf('const req = ++empReqRef.current;'),
    );
    expect(src).not.toContain('load(page, keyword, search)');
  });

  it('Charge/Supplier/Material gotoPage dung applied, Ybbl luu ma da tai', () => {
    const charge = read('src/components/ChargeItemSearch.tsx');
    expect(charge).toContain('const [appliedKeyword, setAppliedKeyword]');
    expect(charge).toContain('const [appliedCategory, setAppliedCategory]');
    expect(charge).toContain('void load(appliedKeyword, appliedCategory, p);');
    expect(charge).toContain('let cancelled = false;');
    for (const p of ['src/components/SupplierSearch.tsx', 'src/components/MaterialSearch.tsx']) {
      const src = read(p);
      expect(src, p).toContain('const [appliedKeyword, setAppliedKeyword]');
      expect(src, p).toContain('setAppliedKeyword(keyword.trim());');
      expect(src, p).toContain('void load(appliedKeyword, p);');
      expect(src, p).not.toContain('void load(keyword.trim(), p);');
    }
    const ybbl = read('src/components/BaseDot160Tools.tsx');
    expect(ybbl).toContain('const [loadedCode, setLoadedCode]');
    expect(ybbl).toContain('setLoadedCode(xmbm.trim());');
    expect(ybbl).toContain('xmbm: loadedCode,');
    expect(ybbl).toContain('xmmc: loadedName,');
    expect(ybbl).not.toContain('xmbm: xmbm.trim(),');
  });

  it('Medicine loc client huy load server dang cho (race seq)', () => {
    const src = read('src/components/MedicineSearch.tsx');
    const at = src.indexOf('const applyClientFilter');
    const body = src.slice(at, src.indexOf('const load =', at));
    expect(body).toContain('++seqRef.current;');
    expect(body).toContain('setLoading(false);');
  });
});

describe('dot-1962 trim/dedupe/nhan raw ngoai BaseCrudClient', () => {
  it('ItemsData code/parentId dem khop cay', () => {
    const nodes = itemsTypeNodesFromData([
      { id: 'p1', text: ' Cha ', value: ' P ', parentId: ' 0 ' },
      { id: 'c1', text: 'Con', value: ' C ', parentId: ' p1 ' },
    ]);
    expect(nodes).toEqual([
      { id: 'p1', text: 'Cha', code: 'P', parentId: '0' },
      { id: 'c1', text: 'Con', code: 'C', parentId: 'p1' },
    ]);
    expect(flattenItemsTypeTree(nodes).map((n) => [n.node.id, n.depth])).toEqual([
      ['p1', 0],
      ['c1', 1],
    ]);
  });

  it('normalizeOrg/normalizeRegApp trim ten/ma, trang dem thanh rong', () => {
    expect(normalizeOrg({ OrganizeId: ' org1 ', Name: '  Benh vien  ' })).toEqual({
      organizeId: 'org1',
      name: 'Benh vien',
    });
    expect(normalizeOrg({ OrganizeId: '   ', Name: '   ' })).toEqual({ organizeId: '', name: '' });
    const app = normalizeRegApp({
      authId: ' a1 ', appId: ' His.X ', appName: '  Ung dung ', domain: '   ', host: ' h ', authType: 1,
    });
    expect(app).toEqual({ authId: 'a1', appId: 'His.X', appName: 'Ung dung', domain: '', host: 'h', authType: 1 });
  });

  it('WardBed o giuong/widget zyh/xm/bqmc dem trim, trang dem null', () => {
    const patients = [
      { zyh: ' 01000 ', xm: '  Nguyen Van A ', cw: ' 01 ', bqmc: ' Khu 1 ' },
      { zyh: '01001', xm: '   ', cw: '02', bqmc: 'Khu 1' },
    ] as never[];
    const areas = [{ bqCode: ' BQ1 ', bqmc: ' Khu 1 ' }] as never[];
    expect(bedCellsForArea(patients, areas, 'BQ1')).toEqual([
      { zyh: '01000', cw: '01', xm: 'Nguyen Van A', bqmc: 'Khu 1', status: 'occupied' },
      { zyh: '01001', cw: '02', xm: null, bqmc: 'Khu 1', status: 'occupied' },
    ]);
    expect(countPatientsByArea(patients, areas)[0]?.area.bqmc).toBe('Khu 1');
    const client = read('src/components/WardBedClient.tsx');
    expect(client).toContain("(p.zyh ?? '').trim() === (selectedZyh ?? '').trim()");
    expect(client).toContain('displayText(selectedPatient.xm)');
  });

  it('nhan raw con sot: DutyDoctors/SupplierDetail/cell/href/key trim (needle)', () => {
    const duty = read('src/components/DutyDoctors.tsx');
    expect(duty).toContain('render: (r: Row) => cell(r.staffName)');
    expect(duty).toContain('String(r.staffId).trim()'); // dot-2050 key guard scalar, trim giữ
    expect(read('src/components/ChucVuClient.tsx')).toContain(
      "dutyCode={identityText(selected.dutyCode)}", // dot-2059: object/bool khong thanh ma
    );
    for (const p of [
      'src/components/MedicineSearch.tsx',
      'src/components/MedicineDetail.tsx',
      'src/components/ChargeItemDetail.tsx',
      'src/components/ChargeItemSearch.tsx',
    ]) {
      expect(read(p), p).toContain('const s = (formatViDecimalCell(v, key) ?? formatCellValue(v, key)).trim();'); // dot-2544 culture
    }
    expect(read('src/components/SupplierDetail.tsx')).toContain("v.trim() === '' ? '—' : v.trim()"); // dot-2050
    expect(read('src/components/MedicineSearch.tsx')).toContain('identityText(row.ypCode)');
    expect(read('src/components/ChargeItemSearch.tsx')).toContain('identityText(row.sfxmCode)');
    expect(read('src/components/SupplierSearch.tsx')).toContain('identityText(row.gysCode)');
    const catalog = read('src/components/CatalogClient.tsx');
    // dot-2062: rowKey/testid qua identityText (rac khong thanh key)
    expect(catalog).toContain('rowKeyFields.map((f) => identityText(row[f]))');
    expect(catalog).toContain('identityText(r[searchKeys[0] ?? \'\'])');
  });
});

describe('dot-1962 giu khoa cu', () => {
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
