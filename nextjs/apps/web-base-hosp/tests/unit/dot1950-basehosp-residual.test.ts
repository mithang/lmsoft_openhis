// dot-1950: BaseHosp residual dot-1941 (stacked 1b60ff912, base
// V2.2 544f734ca): race BaseCrudClient seq toan cuc con sot +
// dem/dedupe helper con sot, chung minh than ham cu bang node:
// load khong seq phan hoi cham ghi de moi; openEdit A roi B, A ve
// muon nap form A khi editingId=B; fmt id dem ' 5 '/trang '   ';
// fieldVisible/conditional showWhen ' 1 ' mat field/preload;
// antibiotic value ' 5 | 1 '/ackId dem/isKss dem bo validate;
// dateInput ISO dem trong; zjlx dem khong suy; dictSelect option
// dem/trung them trung gia; authorityGridRows trang dem khong
// thanh —; rowActionVisible ismx dem an nut; dutyList csv
// ' D1 ,,D1'; authorityCsv selected dem mat la; empowerment khoa
// trung/dem/trang checkbox gia. Payload khong doi (trim ma da
// trim o submit/backend, chi bo trung/rong). 7 trang loai tru
// parent + ReportUrl/role gate1480/hc parity/zxks/AuthToken
// nguyen; exact yp65/sfxm43 dot-2536, hc ['zt'], Ma van src=0,
// placeholder50/hide3 giu. Khong noi khoa cu.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  antibioticAckId,
  antibioticFormFromKss,
  antibioticQxjbFromType,
  antibioticRangeError,
  authorityGridRowsFromRows,
  authorityListCsv,
  conditionalPreloadValue,
  dateInputValue,
  dictSelectOptions,
  dutyListSubmitValue,
  empowermentFromRows,
  fieldVisibleInForm,
  rowActionVisible,
  staffIdentityDerive,
  type BaseField,
} from '../../src/components/BaseCrudClient';
import { cellText } from '../../src/components/CatalogClient';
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

describe('dot-1950 race BaseCrudClient seq toan cuc', () => {
  it('load/openEdit/openEmpowerment/save seq + dong panel huy + write guard', () => {
    const src = read('src/components/BaseCrudClient.tsx');
    expect(src).toContain('const loadSeqRef = useRef(0);');
    expect(src).toContain('const seq = ++loadSeqRef.current;');
    expect(src).toContain('if (seq !== loadSeqRef.current) return;');
    expect(src).toContain('if (seq === loadSeqRef.current) setLoading(false);');
    expect(src).toContain('const formReqRef = useRef(0);');
    expect(src).toContain('const req = ++formReqRef.current;');
    expect(src).toContain('if (formReqRef.current !== req) return;');
    expect(src).toContain('++formReqRef.current; // dot-1950: huy preload Sua dang cho');
    expect(src).toContain('const empReqRef = useRef(0);');
    expect(src).toContain('const req = ++empReqRef.current;');
    expect(src).toContain('if (empReqRef.current !== req) return;');
    expect(src).toContain('const req = ++authReqRef.current;');
    expect(src).toContain('const writeBusyRef = useRef(false);');
    expect(src).toContain('if (!config.submitAction || !form || writeBusyRef.current) return;');
    expect(src).toContain('writeBusyRef.current = true;');
    expect(src).toContain('writeBusyRef.current = false;');
  });
});

describe('dot-1950 dem/dedupe helper BaseCrudClient', () => {
  it('showWhen/preload dem trang khop, khong gop hoa/thuong', () => {
    const f = { name: 'kssType1', label: 'x', showWhen: { field: 'isKss', equals: '1' } } as BaseField;
    expect(fieldVisibleInForm(f, { isKss: ' 1 ' })).toBe(true);
    expect(fieldVisibleInForm(f, { isKss: '0' })).toBe(false);
    const pf = { ...f, preloadFrom: 'rel_value' } as BaseField;
    expect(conditionalPreloadValue(pf, { isKss: ' 1 ', rel_value: ' A ' })).toBe('A');
    expect(conditionalPreloadValue(pf, { isKss: '0', rel_value: 'A' })).toBe('');
  });

  it('antibiotic dem: qxjb/form/ackId/range isKss', () => {
    expect(antibioticQxjbFromType('kssType1', ' 5| 1 ')).toBe('1');
    expect(antibioticQxjbFromType('kssType2', ' 6|2 ')).toBe('2');
    expect(antibioticQxjbFromType('kssType1', '   ')).toBe('0');
    const form = antibioticFormFromKss({ kssLevel1TypeId: ' 5 ', qxjb: ' 1 ', kp: ' 0 ' });
    expect(form.kssType1).toBe('5|1');
    expect(form.qxjb).toBe('1');
    expect(antibioticAckId({ result: ' abc ' })).toBe('abc');
    expect(antibioticAckId({ result: { id: ' x1 ' } })).toBe('x1');
    expect(
      antibioticRangeError({ isKss: ' 1 ', jlfwks: '5', jlfwjs: '1', pcfwks: '', pcfwjs: '' }),
    ).toContain('tối thiểu');
  });

  it('date/zjlx/dictSelect/authorityGrid/rowAction dem', () => {
    expect(dateInputValue(' 1990-01-02T00:00:00 ')).toBe('1990-01-02');
    expect(staffIdentityDerive(' 1 ', '001234199001020015')).toEqual({
      Birthday: '1990-01-02',
      Gender: 'true',
    });
    expect(
      dictSelectOptions(
        [
          { value: ' A ', label: '  Alpha  ' },
          { value: 'A', label: 'Trung' },
          { value: '', label: 'Rong trung' },
          { value: 'a', label: 'Thuong' },
        ],
        ' A ',
      ),
    ).toEqual([
      { value: '', label: '==Vui lòng chọn==' },
      { value: 'A', label: 'Alpha' },
      { value: 'a', label: 'Thuong' },
    ]);
    expect(authorityGridRowsFromRows([{ name: '   ', qxCode: ' X1 ', qxmc: ' Ten ' }])).toEqual([
      { name: '', qxCode: 'X1', qxmc: 'Ten' },
    ]);
    const action = { label: 'Bat', action: 'X', showWhen: [{ field: 'ismx', equals: '1' }] };
    expect(rowActionVisible(action, { ismx: ' 1 ' })).toBe(true);
    expect(rowActionVisible(action, { ismx: '0' })).toBe(false);
  });

  it('csv duty/authority trim bo rong dedupe, empowerment dedupe khoa', () => {
    expect(dutyListSubmitValue(true, [' D1 ', '', 'D1', '  ', 'd1'])).toBe('D1,d1');
    expect(dutyListSubmitValue(false, ['D1'])).toBeUndefined();
    expect(
      authorityListCsv(
        [{ id: ' 1 ', text: 'Nhom', leaves: [{ id: ' qx1 ', text: 'a', value: 'X' }, { id: 'qx1', text: 'b', value: 'X' }] }],
        [' qx1 '],
      ),
    ).toBe('1,qx1');
    const emp = empowermentFromRows(
      [{ yfbmCode: ' A ', yfbmmc: 'Khoa A' }, { yfbmCode: 'A', yfbmmc: 'Trung' }, { yfbmCode: '  ' }, { yfbmCode: 'a' }],
      [{ yfbmCode: ' A ' }, { yfbmCode: 'A' }, { yfbmCode: '' }, { yfbmCode: 'OLD' }],
    );
    expect(emp.depts.map((d) => d.yfbmCode)).toEqual(['A', 'a']);
    expect(emp.selected).toEqual(['A', 'OLD']);
  });

  it('cellText count/keys chuoi dem trim (verify dot-1941 residual)', () => {
    expect(cellText(' 5 ', 'count')).toBe('5');
    expect(cellText(' a, b ', 'keys')).toBe('a, b');
  });

  it('fmt/zt/pageIds trim trong render (needle)', () => {
    const src = read('src/components/BaseCrudClient.tsx');
    expect(src).toContain('const s = String(v).trim();');
    // dot-2053: zt/id dòng qua identityText (trim + scalar guard)
    // thay String(...) — mảng ['1'] không còn thành Đang dùng.
    expect(src).toContain("identityText(row[c.key]) === '1'");
    expect(src).toContain('identityText(r[idField])');
  });
});

describe('dot-1950 giu khoa cu', () => {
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
