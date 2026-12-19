import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1794 (stacked dot-1787 152d1765e; verify dot-1787 PASS tĩnh,
 * money2 23 cột đúng gốc) — residual cột lưới kiem-ke đúng gốc
 * InventoryQueryV2: trước đây chỉ 5 cột (ypCode/ypmc/llsl/sjslstr/pc),
 * thiếu 20 cột hiển thị gốc. SQL SelectInventoryInfoList select đủ +
 * InventoryInfoVO đủ field nên dữ liệu thật, không sửa backend. Cột
 * hidden gốc không thêm; tiền gốc không formatter toFixed nên không
 * gắn money2 (fix-forward verify dot-1787: đối chiếu formatter từng
 * cột, không gắn tràn). zsm/sfcl gốc sửa inline, cổng chỉ đọc.
 * Không đụng Shell/HO71/#106/gys, dot-1304 DROP giữ nguyên.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const KEYS = [
  'ypCode', 'ypmc', 'ypgg', 'llsl', 'sjslstr', 'pdscy', 'zsm', 'sfcl',
  'spje', 'pqje', 'ykje', 'pdlsjcy', 'pdpfjcy', 'ph', 'pc', 'yxq',
  'jj', 'lsj', 'llpfje', 'lllsje', 'sjpfje', 'sjlsje', 'deptdw',
  'ycmc', 'py',
];

describe('dot-1794 PDS cột lưới kiem-ke đúng gốc InventoryQueryV2', () => {
  it('gốc: colModel 25 cột hiển thị + SQL/VO đủ field, tiền không toFixed', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/InventoryQueryV2.cshtml',
    );
    for (const lit of [
      "{ label: 'Quy cách', name: 'ypgg'",
      "{ label: 'Thừa thiếu số lượng', name: 'pdscy'",
      "name: 'zsm'",
      "name: 'sfcl'",
      "{ label: 'Số tiền kiểm kê thực tế', name: 'spje'",
      "{ label: 'Số tiền trước kiểm kê', name: 'pqje'",
      "{ label: 'Số tiền thừa thiếu', name: 'ykje'",
      "{ label: 'Chênh lệch giá bán lẻ kiểm kê', name: 'pdlsjcy'",
      "{ label: 'Chênh lệch giá nhập kiểm kê', name: 'pdpfjcy'",
      "{ label: 'Số lô', name: 'ph'",
      "{ label: 'Hạn sử dụng', name: 'yxq'",
      "{ label: 'Giá nhập', name: 'jj'",
      "{ label: 'Giá bán lẻ', name: 'lsj'",
      "{ label: 'Tiền giá nhập(Lý thuyết)', name: 'llpfje'",
      "{ label: 'Tiền bán lẻ(Lý thuyết)', name: 'lllsje'",
      "{ label: 'Tiền giá nhập(Thực tế)', name: 'sjpfje'",
      "{ label: 'Tiền bán lẻ(Thực tế)', name: 'sjlsje'",
      "{ label: 'Đơn vị', name: 'deptdw'",
      "{ label: 'Xuất xứ', name: 'ycmc'",
      "{ label: 'Pinyin', name: 'py'",
      'url: "/PharmacyDrugStorage/SelectInventoryInfoList"',
    ]) expect(view).toContain(lit);
    // Cột tiền kiem-ke gốc không formatter toFixed -> không money2.
    expect(view).not.toContain('toFixed');
    const dmn = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PharmacyDrugStorageDmnService.cs',
    );
    const start = dmn.indexOf('public IList<InventoryInfoVO> SelectInventoryInfoList');
    const sql = dmn.slice(start, dmn.indexOf('SelectInventoryDetailIndependentUnit', start));
    for (const lit of [
      'pdscy', 'a.zsm', 'a.sfcl', 'spje', 'pqje', 'ykje', 'pdlsjcy',
      'pdpfjcy', 'a.ph', 'yxq', 'jj', 'lsj', 'llpfje', 'lllsje',
      'sjpfje', 'sjlsje', 'deptdw', 'ycmc', 'py', 'ypgg',
    ]) expect(sql).toContain(lit);
    const vo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/ValueObjects/PharmacyDrugStorage/InventoryInfoVO.cs',
    );
    for (const k of KEYS) expect(vo).toContain(` ${k} { get; set; }`);
  });

  it('FE: đủ 25 cột đúng thứ tự gốc, endpoint/filter giữ, không money2/hidden', () => {
    const page = readApp('src/app/kiem-ke/page.tsx');
    for (const lit of [
      "{ key: 'ypgg', header: 'Quy cách' }",
      "{ key: 'pdscy', header: 'Thừa thiếu số lượng', align: 'right' }",
      "{ key: 'zsm', header: 'Mã truy xuất', align: 'center' }",
      "{ key: 'sfcl', header: 'Có tách lẻ không', align: 'center', labels: { '1': 'Có', '2': 'Không' } }",
      "{ key: 'spje', header: 'Số tiền kiểm kê thực tế', align: 'right' }",
      "{ key: 'ykje', header: 'Số tiền thừa thiếu', align: 'right' }",
      "{ key: 'ph', header: 'Số lô', align: 'center' }",
      "{ key: 'yxq', header: 'Hạn sử dụng' }",
      "{ key: 'jj', header: 'Giá nhập', align: 'right' }",
      "{ key: 'llpfje', header: 'Tiền giá nhập(Lý thuyết)', align: 'right' }",
      "{ key: 'sjlsje', header: 'Tiền bán lẻ(Thực tế)', align: 'right' }",
      "{ key: 'deptdw', header: 'Đơn vị' }",
      "{ key: 'ycmc', header: 'Xuất xứ' }",
      "{ key: 'py', header: 'Pinyin' }",
      "listEndpoint: '/api/PharmacyDrugStorage/SelectInventoryInfoList'",
      "searchParam: 'srm'",
    ]) expect(page).toContain(lit);
    let prev = -1;
    for (const k of KEYS) {
      const i = page.indexOf(`{ key: '${k}'`);
      expect(i).toBeGreaterThan(prev);
      prev = i;
    }
    expect(page).not.toContain("format: 'money2'");
    // dot-1800 fix-forward verify-1794: khóa đủ 7 khóa hidden duy nhất.
    for (const hidden of ['deptSjsl', 'llsl_zxbz', 'pdmxId', 'zhyz', 'minSjsl', 'zxdw', 'CreateTime'])
      expect(page).not.toContain(`{ key: '${hidden}'`);
  });
});
