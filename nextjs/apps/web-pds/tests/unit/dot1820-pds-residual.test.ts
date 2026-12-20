import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1820 (stacked dot-1812 b196329fd; verify-1812 PASS tĩnh, không
 * fix-forward bắt buộc, steer controller đã nhận — footerSum parseFloat
 * pdscy giữ nguyên, khóa lại ở cuối file) — panel DrugAndStockSearchByPage
 * ở ton-kho + chung-tu-nhap-xuat bổ sung 3 cột lưới chính StockQuery gốc
 * còn thiếu: gjybdm 'Mã BHYT quốc gia', py 'Pinyin', lsjdjdw 'Đơn giá lẻ'
 * (align right như gốc). Trước chỉ ypdm/ypmc/gg/dw/kcsl/kykc/slStr/sccj
 * nên không đối chiếu được mã BHYT quốc gia/pinyin/đơn giá lẻ theo dòng
 * tồn. SQL GetDrugAndStock (phân trang) select s.py + lsjdjdw (chuỗi
 * CONCAT giá kèm đơn vị) + gjybdm và DrugStockInfoVEntity đủ field nên
 * không sửa backend. lsze 'Tổng giá lẻ' gốc formatter toFixed(2) chưa
 * thêm: gắn money2 đổi tổng 23 cột dot-1787 (parent cân nhắc như
 * verify-1812 ghi); cột hidden gốc pfj/lsj không thêm. Không đụng
 * Shell/HO71/#106/gys/zsm-sfcl inline, dot-1304 DROP giữ nguyên.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const NEW_COLS: Array<[string, string]> = [
  ['gjybdm', 'Mã BHYT quốc gia'],
  ['py', 'Mã phiên âm'],
  ['lsjdjdw', 'Đơn giá lẻ'],
];
// Thứ tự FE panel chính (ypdm/ypmc giữ quy ước FE, cột mới đúng vị trí
// tương đối gốc: gjybdm sau ypmc, py sau gg, lsjdjdw sau slStr).
const FE_ORDER = [
  "{ key: 'ypdm', header: 'Mã thuốc' }",
  "{ key: 'ypmc', header: 'Tên thuốc' }",
  "{ key: 'gjybdm', header: 'Mã BHYT quốc gia' }",
  "{ key: 'gg', header: 'Quy cách' }",
  "{ key: 'py', header: 'Mã phiên âm' }",
  "{ key: 'dw', header: 'Đơn vị' }",
  "{ key: 'kcsl', header: 'Tồn', align: 'right' }",
  "{ key: 'kykc', header: 'Khả dụng', align: 'right' }",
  "{ key: 'slStr', header: 'Tồn quy đổi', align: 'right' }",
  "{ key: 'lsjdjdw', header: 'Đơn giá lẻ', align: 'right' }",
  "{ key: 'sccj', header: 'Nhà sản xuất' }",
];

describe('dot-1820 PDS cột gjybdm/py/lsjdjdw panel tồn kho gốc StockQuery', () => {
  it('gốc: colModel lưới chính có gjybdm/py/lsjdjdw đúng nhãn, lsze toFixed, pfj/lsj hidden', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/StorageManage/Views/DrugStockSearch/StockQuery.cshtml',
    );
    const main = view.slice(
      view.indexOf('function gridYPZLData()'),
      view.indexOf('//Tính tổng giá bán buôn', view.indexOf('function gridYPZLData()')),
    );
    let at = -1;
    for (const [key, label] of [
      ['ypmc', 'Tên thuốc'],
      ['gjybdm', 'Mã BHYT quốc gia'],
      ['ypdm', 'Mã thuốc'],
      ['gg', 'Quy cách'],
      ['py', 'Pinyin'],
      ['slStr', 'Số lượng tồn kho'],
      ['lsjdjdw', 'Đơn giá lẻ'],
      ['lsze', 'Tổng giá lẻ'],
      ['sccj', 'Nhà sản xuất'],
    ] as Array<[string, string]>) {
      const lit = `label: '${label}', name: '${key}'`;
      const idx = main.indexOf(lit);
      expect(idx, lit).toBeGreaterThan(at);
      at = idx;
    }
    expect(main).toContain(
      "{ label: 'Đơn giá lẻ', name: 'lsjdjdw', width: 120, align: 'right' }",
    );
    // lsze gốc toFixed(2) — chưa gắn money2 (tổng 23 cột dot-1787).
    expect(main).toContain('return cellvalue ? parseFloat(cellvalue).toFixed(2) : "0.00";');
    expect(main).toContain("{ label: 'Giá bán buôn', name: 'pfj', hidden: true }");
    expect(main).toContain("{ label: 'Giá bán lẻ', name: 'lsj', hidden: true }");
  });

  it('SQL/entity: GetDrugAndStock select py/lsjdjdw/gjybdm, entity đủ field', () => {
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/DrugStorage/DrugStoragePartDmnService.cs',
    );
    const start = svc.indexOf('public IList<DrugStockInfoVEntity> GetDrugAndStock(Pagination');
    const sql = svc.slice(start, svc.indexOf('public List<DrugStockInfo> SelectStock', start));
    expect(sql).toContain('s.ypmc,s.ypCode ypdm,s.py,s.ypgg gg,s.bmdw dw');
    expect(sql).toContain(
      ",CONCAT(CONVERT(NUMERIC(11,4),s.zxdwlsj*s.zhyz),'đ/',s.bmdw) lsjdjdw",
    );
    expect(sql).toContain('pfjdjdw,gjybdm');
    expect(sql).toContain('yp.gjybdm');

    const entity = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Entity/V/DrugStockInfoVEntity.cs',
    );
    for (const key of ['py', 'lsjdjdw', 'gjybdm']) {
      expect(entity, key).toContain(`public string ${key} { get; set; }`);
    }
  });

  it('FE: ton-kho + chung-tu đủ 11 cột đúng thứ tự, không lsze/pfj/lsj, money2 giữ nguyên', () => {
    for (const page of ['ton-kho', 'chung-tu-nhap-xuat']) {
      const src = readApp(`src/app/${page}/page.tsx`);
      const panel = src.slice(
        src.indexOf("listEndpoint: '/api/DrugStockSearch/DrugAndStockSearchByPage'"),
      );
      let at = -1;
      for (const lit of FE_ORDER) {
        const idx = panel.indexOf(lit);
        expect(idx, `${page} ${lit}`).toBeGreaterThan(at);
        at = idx;
      }
      for (const key of ['lsze', 'pfj', 'lsj']) {
        expect(panel, `${page} ${key}`).not.toContain(`{ key: '${key}',`);
      }
      expect(panel, page).toContain("rowKey: 'ypdm'");
      expect(panel, page).toContain("searchPlaceholder: 'Tên thuốc'");
    }
    // money2 không đổi: ton-kho 0 cột, chung-tu 9 cột (4 chính + 5 chi
    // tiết, guard dot1787) — tổng portal giữ 23 cột dot-1787.
    expect(readApp('src/app/ton-kho/page.tsx')).not.toContain(`format: 'money2'`);
    expect(
      readApp('src/app/chung-tu-nhap-xuat/page.tsx').split(`format: 'money2'`),
    ).toHaveLength(10);
  });

  it('steer verify-1812: footerSum parseFloat pdscy không revert', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain(
      "const n = typeof v === 'number' ? v : typeof v === 'string' ? parseFloat(v) : Number.NaN;",
    );
    expect(panel).toContain('if (Number.isFinite(n)) sum += n;');
  });
});
