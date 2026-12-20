import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1779 (stacked dot-1771 4c0d5179e) — residual cột lưới
 * thuoc-qua-han đúng gốc ExpiredDrugsView: trước đây chỉ 7 cột,
 * thiếu py/gysmc/pc/djslStr/jjdjdw/jjze/lsjdjdw/lsze và sccj
 * nằm cuối thay vì trước yxq như colModel gốc. SQL
 * SelectExpiredDrugs select đủ + DrugStockInfoVEntity có đủ
 * field nên dữ liệu thật, không sửa backend. Panel cảnh báo
 * trang chủ giữ bộ cột tóm tắt. Không đụng Shell/HO71/#106/gys.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

const KEYS = [
  'ypdm', 'ypmc', 'gg', 'py', 'sccj', 'gysmc', 'yxq', 'ph', 'pc',
  'kcslStr', 'djslStr', 'jjdjdw', 'jjze', 'lsjdjdw', 'lsze',
];

describe('dot-1779 PDS cột lưới thuoc-qua-han đúng gốc ExpiredDrugsView', () => {
  it('gốc: colModel thứ tự/nhãn + SQL/VO đủ field', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/StorageManage/Views/DrugStockSearch/ExpiredDrugsView.cshtml',
    );
    for (const lit of [
      "{ label: 'Pinyin', name: 'py'",
      "{ label: 'Tên nhà cung cấp', name: 'gysmc'",
      "{ label: 'Lô', name: 'pc'",
      "{ label: 'Số lượng đóng băng', name: 'djslStr'",
      "{ label: 'Đơn vị giá nhập', name: 'jjdjdw'",
      "label: 'Tổng giá nhập', name: 'jjze'",
      "{ label: 'Đơn giá lẻ', name: 'lsjdjdw'",
      "label: 'Tổng giá lẻ', name: 'lsze'",
    ]) expect(view).toContain(lit);
    const sql = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/DrugStorage/DrugStoragePartDmnService.cs',
    );
    for (const lit of ['yp.py', 'd.gysmc', 'kcxx.pc', 'djslStr', 'jjdjdw', 'jjze', 'lsjdjdw', 'lsze'])
      expect(sql).toContain(lit);
    const vo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/Entity/V/DrugStockInfoVEntity.cs',
    );
    for (const k of KEYS) expect(vo).toContain(` ${k} { get; set; }`);
  });

  it('FE: đủ 15 cột đúng thứ tự gốc, endpoint/filter giữ nguyên', () => {
    const page = readApp('src/app/thuoc-qua-han/page.tsx');
    for (const lit of [
      "{ key: 'py', header: 'Mã phiên âm' }",
      "{ key: 'gysmc', header: 'Tên nhà cung cấp' }",
      "{ key: 'pc', header: 'Lô', align: 'center' }",
      "{ key: 'djslStr', header: 'Số lượng đóng băng', align: 'center' }",
      "{ key: 'jjdjdw', header: 'Đơn vị giá nhập', align: 'center' }",
      "{ key: 'jjze', header: 'Tổng giá nhập', align: 'center', format: 'money2' }",
      "{ key: 'lsjdjdw', header: 'Đơn giá lẻ', align: 'center' }",
      "{ key: 'lsze', header: 'Tổng giá lẻ', align: 'center', format: 'money2' }",
      "{ key: 'kcslStr', header: 'Số lượng tồn kho', align: 'center' }",
      "listEndpoint: '/api/DrugStockSearch/ExpiredDrugsQuery'",
    ]) expect(page).toContain(lit);
    let prev = -1;
    for (const k of KEYS) {
      const i = page.indexOf(`{ key: '${k}'`);
      expect(i).toBeGreaterThan(prev);
      prev = i;
    }
  });
});
