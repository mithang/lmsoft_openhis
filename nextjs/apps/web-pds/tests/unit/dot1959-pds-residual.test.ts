import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1959 (stacked dot-1955 dbdbe78ce, base V2.2 544f734ca) —
 * residual nhãn component tra cứu + race/applied/dedupe/required:
 * - PharmacyDeptSearch/StockSearch mzzybz 'Cờ ngoại trú/nội trú' +
 *   yjbmjb 'Cấp khoa dược' đúng formTitle PharmacyDepartment/Form
 *   :67/:49 (trước 'Ngoại trú/nội trú'/'Loại hình'/'Cấp' cụt;
 *   dot-1955 đã sửa kho-duoc, 2 component tra cứu còn sót).
 * - StockSearch ypgg 'Quy cách thuốc'/zxdw 'Đơn vị nhỏ nhất'/
 *   ycmc 'Tên nhà máy dược' đúng formTitle SysMedicineAdd
 *   :110/:246/:92; MedicineDetail/MedicineSearch ycmc cùng nhãn
 *   (trước 'Quy cách'/'Đơn vị'/'Nhà sản xuất (tên gốc)').
 * - 'mã PY' → 'chữ đầu pinyin' (PharmacyDeptSearch placeholder,
 *   StockSearch/DrugUsageDictionary nhãn từ khóa; py là field
 *   lọc thật ở medicines route + drug-usage-dict + filterStockRows).
 * - Race: searchDrug (PharmacyDeptSearch) + onViewDetail
 *   (StockSearch) có seq guard như lookup/load; nộp tìm kiếm
 *   StockSearch vô hiệu hóa dept fetch đang bay.
 * - Applied: phân trang StockSearch dùng snapshot 4 lọc đã nộp,
 *   không trộn kho/lowOnly/ngưỡng sửa dở với từ khóa đã nộp.
 * - Dedupe picks theo ypId + loại ypId null; ypId input required.
 * Không đụng Shell/HO71/#106/gys/UpdateFph/lsze/shzt-ngày/
 * placeholder StockQuery/fpzt/zt parent/DROP1304; money2 = 23.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

describe('dot-1959 PDS residual nhãn tra cứu + race/applied/dedupe', () => {
  it('gốc: PharmacyDepartment/Form + SysMedicineAdd formTitle', () => {
    const dept = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDepartment/Form.cshtml',
    );
    expect(dept).toContain(
      '<th class="formTitle"><span class="required">*</span>Cấp khoa dược:</th>',
    );
    expect(dept).toContain(
      '<th class="formTitle"><span class="required">*</span>Cờ ngoại trú/nội trú:</th>',
    );
    const add = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/SysMedicine/SysMedicineAdd.cshtml',
    );
    for (const lit of ['Tên nhà máy dược:', 'Quy cách thuốc:', 'Đơn vị nhỏ nhất:'])
      expect(add).toContain(lit);
  });

  it('FE nhãn: 2 component tra cứu + MedicineDetail/Search + DrugUsageDictionary', () => {
    const dept = readApp('src/components/PharmacyDeptSearch.tsx');
    for (const lit of [
      "{ key: 'mzzybz', header: 'Cờ ngoại trú/nội trú'",
      "{ key: 'yjbmjb', header: 'Cấp khoa dược', align: 'center'",
      'placeholder="Tên / mã / chữ đầu phiên âm thuốc, ví dụ: Hong hoa"',
    ])
      expect(dept).toContain(lit);
    for (const stale of ["header: 'Cấp',", "header: 'Ngoại trú/nội trú'", 'mã PY'])
      expect(dept).not.toContain(stale);

    const stock = readApp('src/components/StockSearch.tsx');
    for (const lit of [
      "{ key: 'typeLabel', header: 'Cờ ngoại trú/nội trú'",
      "{ key: 'yjbmjb', header: 'Cấp khoa dược', align: 'center'",
      "{ key: 'yfbmmc', header: 'Bộ phận nhà thuốc'",
      "{ key: 'ypgg', header: 'Quy cách thuốc',",
      "{ key: 'zxdw', header: 'Đơn vị nhỏ nhất',",
      '<dt className="font-medium">Tên nhà máy dược</dt>',
      'Từ khóa (tên / mã / chữ đầu phiên âm)',
      'Ngưỡng sắp hết (đơn vị nhỏ nhất)',
    ])
      expect(stock).toContain(lit);
    for (const stale of [
      "header: 'Cấp',",
      "header: 'Loại hình'",
      "header: 'Tên dược'",
      "header: 'Quy cách',",
      "header: 'Đơn vị',",
      'Nhà sản xuất (tên gốc)',
      'mã PY',
      '(đơn vị nhỏ)',
    ])
      expect(stock).not.toContain(stale);

    const detail = readApp('src/components/MedicineDetail.tsx');
    expect(detail).toContain("{field('Tên nhà máy dược', row.ycmc, 'medicine-detail-ycmc')}");
    expect(detail).not.toContain('Nhà sản xuất');
    const search = readApp('src/components/MedicineSearch.tsx');
    expect(search).toContain('>Tên nhà máy dược</th>');
    expect(search).not.toContain('Nhà sản xuất');
    const usage = readApp('src/components/DrugUsageDictionary.tsx');
    expect(usage).toContain('Từ khóa (tên / mã / chữ đầu phiên âm)');
    expect(usage).not.toContain('mã PY');
    for (const f of ['tests/e2e/pds.spec.ts', 'tests/e2e/dot73-stock.spec.ts']) {
      const e2e = readApp(f);
      expect(e2e).toContain("getByLabel('Từ khóa (tên / mã / chữ đầu phiên âm)')");
      expect(e2e).not.toContain('mã PY');
    }
  });

  it('race/applied/dedupe/required: seq guard + snapshot + dedupe ypId', () => {
    const dept = readApp('src/components/PharmacyDeptSearch.tsx');
    for (const lit of [
      'const pickSeqRef = useRef(0);',
      'const seq = ++pickSeqRef.current;',
      'const id = numericIdText(m.ypId);',
      "if (id === '' || seen.has(id)) return false;",
      'inputMode="numeric"\n            required',
    ])
      expect(dept).toContain(lit);
    expect(count(dept, 'if (!isLatest()) return;')).toBeGreaterThanOrEqual(2);

    const stock = readApp('src/components/StockSearch.tsx');
    for (const lit of [
      'const deptSeqRef = useRef(0);',
      'const seq = ++deptSeqRef.current;',
      'deptSeqRef.current += 1;',
      // dot-2101: ngưỡng state chữ qua guard int 0..10000, applied giữ số đã parse.
      'setApplied({ yfbm, keyword, lowOnly, lowThreshold: th });',
      'void load(applied.yfbm, applied.keyword, applied.lowOnly, applied.lowThreshold, p);',
    ])
      expect(stock).toContain(lit);
    expect(stock).not.toContain('appliedKeyword');
    expect(stock).not.toContain('void load(yfbm, applied');
  });

  it('money2 tổng portal giữ 23', () => {
    let money2 = 0;
    const walk = (dir: string) => {
      for (const entry of readdirSync(join(process.cwd(), dir), { withFileTypes: true })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(rel);
        else if (entry.name.endsWith('.tsx')) money2 += count(readApp(rel), `format: 'money2'`);
      }
    };
    walk('src/app');
    expect(money2).toBe(23);
  });
});
