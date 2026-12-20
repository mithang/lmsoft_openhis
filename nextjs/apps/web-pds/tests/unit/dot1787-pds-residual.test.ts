import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1787 (stacked dot-1779 13f60ada2) — fix-forward verify dot-1771:
 * tiền chứng từ chưa toFixed(2) như formatter gốc. Gốc ReceiptQueryV2/
 * Approval gắn formatter `val.toFixed(2)` cho pjze/ljze/zje/jxcj (lưới
 * chính) + pjze/ljze/jj/zje/jxcj (chi tiết); FE trước qua
 * formatCellValue chung nên 123.4 hiện '123,4', số nguyên nhỏ hiện thô.
 * Nay ParityColumn opt-in format:'money2' -> formatNumber2 vi-VN
 * (123,40; 1.234,50 — dấu thập phân vi-VN thay dấu chấm gốc, nhất quán
 * locale toàn portal), áp cho 3 trang tra cứu dot-1771 + chung-tu
 * chính/chi tiết cùng endpoint/VO; verify dot-1779 cùng residual
 * jjze/lsze thuoc-qua-han (ExpiredDrugsView parseFloat.toFixed(2),
 * rỗng gốc "0.00") nên gắn money2 luôn, cập nhật guard dot1779.
 * Cột không khai giữ formatCellValue;
 * null/rỗng vẫn '—' không bịa 0,00. Cập nhật literal guard dot1771
 * theo format mới, không nới. Không đụng Shell/HO71/#106/gys/backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

// dot-1908: lưới chính chung-tu (ReceiptApproval) right giữ; 3 trang
// tra cứu (ReceiptQueryV2) pjze/ljze/zje left gốc, jxcj right.
const MAIN_COLS = [
  "{ key: 'pjze', header: 'Tiền giá bán buôn', align: 'right', format: 'money2' }",
  "{ key: 'ljze', header: 'Tiền giá lẻ', align: 'right', format: 'money2' }",
  "{ key: 'zje', header: 'Tổng số tiền giá nhập', align: 'right', format: 'money2' }",
  "{ key: 'jxcj', header: 'Chênh lệch nhập-xuất', align: 'right', format: 'money2' }",
];
const QUERY_COLS = [
  "{ key: 'pjze', header: 'Tiền giá bán buôn', format: 'money2' }",
  "{ key: 'ljze', header: 'Tiền giá lẻ', format: 'money2' }",
  "{ key: 'zje', header: 'Tổng số tiền giá nhập', format: 'money2' }",
  "{ key: 'jxcj', header: 'Chênh lệch nhập-xuất', align: 'right', format: 'money2' }",
];

describe('dot-1787 PDS tiền chứng từ 2 số thập phân như toFixed(2) gốc', () => {
  it('gốc: ReceiptQueryV2/Approval formatter toFixed(2) cột tiền', () => {
    const v2 = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/ReceiptQueryV2.cshtml',
    );
    for (const lit of [
      "name: 'pjze', width: 110, align: 'left', formatter: function (val) { return val.toFixed(2); }",
      "name: 'ljze', width: 80, align: 'left', formatter: function (val) { return val.toFixed(2); }",
      "name: 'zje', width: 130, align: 'left', formatter: function (val) { return val.toFixed(2); }",
      "name: 'jxcj', width: 130, align: 'right', formatter: function (val) { return val.toFixed(2); }",
      "name: 'jj', width: 85, align: 'left', formatter: function (val) { return val.toFixed(2); }",
    ]) expect(v2).toContain(lit);
    const approval = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/BillManage/Views/OutOrInStorageBill/Approval.cshtml',
    );
    for (const k of ['pjze', 'ljze', 'zje', 'jxcj'])
      expect(approval).toContain(
        `name: '${k}', width: ${k === 'pjze' ? 115 : k === 'ljze' ? 100 : k === 'zje' ? 90 : 130}, align: 'right', formatter: function (val) { return val.toFixed(2); }`,
      );
    // formatNumber2 sẵn trong i18n: đúng 2 số thập phân vi-VN.
    const fmt = readApp('../../packages/i18n/src/format.ts');
    expect(fmt).toContain(
      'const numberFmt2 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });',
    );
    expect(fmt).toContain('export function formatNumber2(');
  });

  it('ParityPanel: opt-in money2, null giữ —, cột thường giữ formatCellValue', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    for (const lit of [
      "import { foldSearchText, formatCellValue, formatNumber2, friendlyErrorMessage } from '@his-next/i18n';",
      "format?: 'money2';",
      "if (col.format === 'money2') {",
      'if (Number.isFinite(n)) return formatNumber2(n);',
      'return formatCellValue(v, col.key);',
    ]) expect(panel).toContain(lit);
    // Mirror displayValue nhánh money2 (labels/defaultLabel không khai).
    const fmt2 = new Intl.NumberFormat('vi-VN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    const mirror = (v: unknown): string => {
      if (v === null || v === undefined || v === '') return '—';
      const s = String(v);
      const n =
        typeof v === 'number' ? v : /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : Number.NaN;
      return Number.isFinite(n) ? fmt2.format(n) : s;
    };
    expect(mirror(123.4)).toBe('123,40');
    expect(mirror(1234.5)).toBe('1.234,50');
    expect(mirror(0)).toBe('0,00');
    expect(mirror('-12.3')).toBe('-12,30');
    expect(mirror(null)).toBe('—');
    expect(mirror('')).toBe('—');
    expect(mirror('abc')).toBe('abc');
  });

  it('FE: 3 trang tra cứu + chung-tu chính/chi tiết khai money2, endpoint giữ', () => {
    for (const page of ['nhap-kho', 'tra-kho', 'tra-nha-cung-cap']) {
      const src = readApp(`src/app/${page}/page.tsx`);
      for (const lit of QUERY_COLS) expect(src).toContain(lit);
      expect(src).toContain(
        "listEndpoint: '/api/PharmacyDrugStorage/SelectReceiptMainInfoV2'",
      );
      // Đúng 4 cột money2 mỗi trang tra cứu, không lan cột khác.
      expect(src.split("format: 'money2'")).toHaveLength(5);
    }
    const chungTu = readApp('src/app/chung-tu-nhap-xuat/page.tsx');
    for (const lit of [
      ...MAIN_COLS,
      "{ key: 'pjze', header: 'Số tiền giá bán buôn', format: 'money2' }",
      "{ key: 'ljze', header: 'Số tiền giá lẻ', format: 'money2' }",
      "{ key: 'jj', header: 'Giá nhập', format: 'money2' }",
      "listEndpoint: '/api/PharmacyDrugStorage/SelectReceiptMainInfo'",
      "endpoint: '/api/PharmacyDrugStorage/SelectReceipDetailInfo'",
    ]) expect(chungTu).toContain(lit);
    // 4 chính + 5 chi tiết (zje/jxcj trùng literal hai lưới).
    expect(chungTu.split("format: 'money2'")).toHaveLength(10);
    const expired = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/StorageManage/Views/DrugStockSearch/ExpiredDrugsView.cshtml',
    );
    expect(expired).toContain("label: 'Tổng giá nhập', name: 'jjze', width: 90, align: 'center',");
    expect(expired).toContain("label: 'Tổng giá lẻ', name: 'lsze', width: 80, align: 'center',");
    expect(expired).toContain('return cellvalue ? parseFloat(cellvalue).toFixed(2) : "0.00";');
    const quaHan = readApp('src/app/thuoc-qua-han/page.tsx');
    for (const lit of [
      "{ key: 'jjze', header: 'Tổng giá nhập', align: 'center', format: 'money2' }",
      "{ key: 'lsze', header: 'Tổng giá lẻ', align: 'center', format: 'money2' }",
      "listEndpoint: '/api/DrugStockSearch/ExpiredDrugsQuery'",
    ]) expect(quaHan).toContain(lit);
    expect(quaHan.split("format: 'money2'")).toHaveLength(3);
    // jjdjdw/lsjdjdw chuỗi CONCAT đ/đơn vị không phải số — giữ thường.
    expect(quaHan).toContain("{ key: 'jjdjdw', header: 'Đơn vị giá nhập', align: 'center' }");
    expect(quaHan).toContain("{ key: 'lsjdjdw', header: 'Đơn giá lẻ', align: 'center' }");
    // kl tỷ lệ chiết khấu không phải tiền toFixed gốc — giữ thường.
    expect(chungTu).toContain("{ key: 'kl', header: 'Tỷ lệ chiết khấu' }");
  });
});
