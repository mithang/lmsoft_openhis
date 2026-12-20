import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1807 (stacked dot-1800 0442ca794; ứng viên ghi ở
 * verify dot-1794) — footer tổng kiem-ke gốc InventoryQueryV2:
 * footerrow + completeMethod cộng getCol 'sum' pdscy/spje/pqje/ykje
 * của dòng đang nạp (trang hiện tại), nhãn 'Tổng cộng' ở sjslstr.
 * FE trước đây không có dòng tổng nên không đối chiếu được thừa
 * thiếu/tiền kiểm kê theo trang. Nay ParityPanel có footerSums
 * opt-in (AppTable package dùng chung chưa có tfoot nên hiện dòng
 * tổng dưới bảng, ghi rõ '(trang hiện tại)' như phạm vi getCol,
 * không trình bày như tổng toàn đợt); kiem-ke khai đúng 4 khóa
 * gốc. Null/không phải số bỏ qua như getCol; formatCellValue như
 * ô thường, gốc không formatter toFixed nên không money2 (tổng
 * money2 toàn portal giữ 23 cột dot-1787). Không đụng
 * Shell/HO71/#106/gys/zsm-sfcl inline, dot-1304 DROP giữ nguyên.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const SUM_KEYS = ['pdscy', 'spje', 'pqje', 'ykje'];

describe('dot-1807 PDS footer tổng kiem-ke như gốc InventoryQueryV2', () => {
  it('gốc: footerrow + completeMethod cộng đúng 4 khóa, nhãn Tổng cộng ở sjslstr', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/InventoryQueryV2.cshtml',
    );
    expect(view).toContain('footerrow: true');
    expect(view).toContain('gridComplete:completeMethod');
    for (const key of SUM_KEYS) {
      expect(view).toContain(`getCol('${key}', false, 'sum')`);
    }
    expect(view).toContain(
      `footerData('set', { "sjslstr": 'Tổng cộng', pdscy: sum_pdscy, spje: sum_spje, pqje: sum_pqje, ykje: sum_ykje}, false)`,
    );
    // Gốc không formatter toFixed cho 4 cột tổng -> không money2.
    expect(view).not.toContain('toFixed');

    const vo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/ValueObjects/PharmacyDrugStorage/InventoryInfoVO.cs',
    );
    expect(vo).toContain('public string pdscy { get; set; }');
    for (const key of ['spje', 'pqje', 'ykje']) {
      expect(vo).toContain(`public decimal? ${key} { get; set; }`);
    }
  });

  it('FE: kiem-ke khai footerSums đúng nhãn + 4 khóa gốc, cột tổng vẫn đủ', () => {
    const page = readApp('src/app/kiem-ke/page.tsx');
    expect(page).toContain(
      `footerSums: { label: 'Tổng cộng', keys: ['pdscy', 'spje', 'pqje', 'ykje'] }`,
    );
    for (const lit of [
      `{ key: 'pdscy', header: 'Thừa thiếu số lượng', align: 'right' }`,
      `{ key: 'spje', header: 'Số tiền kiểm kê thực tế', align: 'right' }`,
      `{ key: 'pqje', header: 'Số tiền trước kiểm kê', align: 'right' }`,
      `{ key: 'ykje', header: 'Số tiền thừa thiếu', align: 'right' }`,
    ]) expect(page).toContain(lit);
    expect(page).not.toContain(`format: 'money2'`);
    // Endpoint/filter/rowKey giữ nguyên.
    expect(page).toContain(
      `listEndpoint: '/api/PharmacyDrugStorage/SelectInventoryInfoList', paged: true`,
    );
    expect(page).toContain(`rowKey: 'ypCode'`);
    expect(page).toContain(`searchParam: 'srm'`);
  });

  it('ParityPanel: footerSums opt-in, cộng rows trang hiện tại, ẩn khi trống/loading', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain('footerSums?: { label: string; keys: string[] };');
    expect(panel).toContain('function footerSum(rows: Row[], key: string): number {');
    expect(panel).toContain('if (Number.isFinite(n)) sum += n;');
    expect(panel).toContain(
      'config.footerSums && !loading && rows.length > 0',
    );
    expect(panel).toContain('(trang hiện tại)');
    expect(panel).toContain('formatCellValue(footerSum(rows, key), key)');
    // Không ép money2 cho footer.
    const footerBlock = panel.slice(panel.indexOf('config.footerSums &&'));
    expect(footerBlock.slice(0, 600)).not.toContain('money2');
    expect(footerBlock.slice(0, 600)).not.toContain('formatNumber2');
  });
});
