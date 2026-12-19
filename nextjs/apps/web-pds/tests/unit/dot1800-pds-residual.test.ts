import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1800 (stacked dot-1794 7f4169c9a; verify dot-1787 PASS tĩnh
 * money2 23 cột, fix-forward: đối chiếu formatter gốc từng cột
 * trước khi gắn money2) — residual panel thống kê phát thuốc
 * bao-cao: trước chỉ 5 cột (xm/cfh/ypmc/sl/fyrq) trong khi SQL
 * drug_deliver_statistics + DrugDeliveryEntity trả 14 field.
 * Thiếu nl/CardNo/fph/ycmc/jj/jjze/lsj/lsze/bmdw nên không đối
 * chiếu được tiền phát thuốc, tìm số thẻ/hóa đơn ra dòng không
 * thấy mã khớp. Nay đủ 14 cột đúng thứ tự SQL, nhãn theo summary
 * entity; gốc DrugDeliveryStatistics là report iframe, không
 * formatter toFixed nên không gắn money2. Guard dot1653 cập nhật
 * literal CardNo/fph (cơ chế keyWork/bỏ lọc client giữ nguyên).
 * Không đụng Shell/HO71/#106/gys, dot-1304 DROP giữ nguyên.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const KEYS = [
  'xm', 'nl', 'CardNo', 'cfh', 'fph', 'fyrq', 'ypmc', 'ycmc', 'sl',
  'jj', 'jjze', 'lsj', 'lsze', 'bmdw',
];

describe('dot-1800 PDS cột panel phát thuốc bao-cao đủ 14 field gốc', () => {
  it('gốc: SQL drug_deliver_statistics + entity đủ 14 field, view report không toFixed', () => {
    const tsql = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/TSQL/TSqlOutpatient.cs',
    );
    const start = tsql.indexOf('drug_deliver_statistics');
    expect(start).toBeGreaterThan(-1);
    const sql = tsql.slice(start, tsql.indexOf('#endregion', start));
    for (const lit of [
      'SELECT s.xm,s.nl,s.CardNo,s.cfh,s.fph,s.fyrq,s.ypmc,s.ycmc',
      'f_getComplexYpSlandDw(s.zxdwsl,s.zhyz,s.bmdw,s.zxdw) sl',
      'CONVERT(NUMERIC(11,4),s.zxdwjj*s.zhyz) jj',
      'CONVERT(NUMERIC(11,2),s.zxdwjj*s.zxdwsl) jjze',
      'CONVERT(NUMERIC(11,4),s.zxdwlsj*s.zhyz) lsj',
      'CONVERT(NUMERIC(11,2),s.zxdwlsj*s.zxdwsl) lsze',
      ',s.bmdw',
      "cf.xm LIKE '%'+@srm+'%' OR cf.CardNo LIKE '%'+@srm+'%' OR cf.Fph LIKE '%'+@srm+'%'",
    ]) expect(sql).toContain(lit);

    const entity = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Entity/V/DrugDeliveryEntity.cs',
    );
    for (const key of KEYS) expect(entity).toContain(` ${key} { get; set; }`);
    for (const lit of [
      '/// Họ tên', '/// Tuổi', '/// Số thẻ', '/// Số đơn thuốc',
      '/// Số hóa đơn', '/// Ngày phát thuốc', '/// Tên thuốc',
      '/// Tên hãng thuốc', '/// Số lượng kèm đơn vị',
      '/// Tổng giá nhập', '/// Tổng giá bán lẻ', '/// Đơn vị bộ phận',
    ]) expect(entity).toContain(lit);

    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/ReportManage/Views/Outpatient/DrugDeliveryStatistics.cshtml',
    );
    expect(view).toContain('tempCode=1309');
    // Gốc report iframe, không formatter toFixed -> không money2.
    expect(view).not.toContain('toFixed');
  });

  it('FE: 14 cột đúng thứ tự SQL/nhãn entity, không money2, endpoint/keyWork/rowKey giữ nguyên', () => {
    const page = readApp('src/app/bao-cao/page.tsx');
    const panelStart = page.indexOf("listEndpoint: '/api/ReportManage/GetDrugDeliveryList'");
    expect(panelStart).toBeGreaterThan(-1);
    const panel = page.slice(panelStart, page.indexOf('SelectStockTotal', panelStart));
    const keys = [...panel.matchAll(/\{ key: '([^']+)'/g)].map((m) => m[1]);
    expect(keys).toEqual(KEYS);
    for (const lit of [
      "{ key: 'xm', header: 'Họ tên' }",
      "{ key: 'nl', header: 'Tuổi', align: 'right' }",
      "{ key: 'CardNo', header: 'Số thẻ' }",
      "{ key: 'cfh', header: 'Số đơn thuốc' }",
      "{ key: 'fph', header: 'Số hóa đơn' }",
      "{ key: 'fyrq', header: 'Ngày phát thuốc' }",
      "{ key: 'ypmc', header: 'Tên thuốc' }",
      "{ key: 'ycmc', header: 'Tên hãng thuốc' }",
      "{ key: 'sl', header: 'Số lượng kèm đơn vị' }",
      "{ key: 'jj', header: 'Đơn giá nhập', align: 'right' }",
      "{ key: 'jjze', header: 'Tổng giá nhập', align: 'right' }",
      "{ key: 'lsj', header: 'Đơn giá bán lẻ', align: 'right' }",
      "{ key: 'lsze', header: 'Tổng giá bán lẻ', align: 'right' }",
      "{ key: 'bmdw', header: 'Đơn vị bộ phận' }",
      "rowKey: 'cfh'",
      "searchPlaceholder: 'Họ tên/Số thẻ/Số hóa đơn', searchParam: 'keyWork'",
    ]) expect(panel).toContain(lit);
    expect(panel).not.toContain('money2');
    expect(panel).not.toContain("header: 'Bệnh nhân'");
    expect(panel).not.toContain("header: 'Số lượng phát'");
  });
});
