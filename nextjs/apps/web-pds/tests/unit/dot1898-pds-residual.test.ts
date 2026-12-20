import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1898 (stacked dot-1891 f87ed3391, base V2.2 544f734ca) —
 * verify-1891 PASS (xuất hiện trong vòng, kiểm tra lại trước
 * commit), không fix-forward bắt buộc; khóa SQL yếu tùy chọn
 * của verify không gộp để giữ nhóm align coherent. Residual align kiem-ke: colModel gốc
 * InventoryQueryV2 (cùng endpoint SelectInventoryInfoList) align
 * 'left' cả 14 cột số/tiền llsl/sjslstr/pdscy/spje/pqje/ykje/
 * pdlsjcy/pdpfjcy/jj/lsj/llpfje/lllsje/sjpfje/sjlsje, FE trước
 * align 'right' cả 14 — nay bỏ align (mặc định left) đúng gốc;
 * zsm/sfcl/ph center gốc giữ nguyên, thứ tự/nhãn/endpoint/rowKey/
 * footerSums/searchPlaceholder giữ nguyên. Placeholder bao-cao/
 * duoc-khoa/trang chủ/thuoc-qua-han chờ parent chốt view gốc —
 * giữ nguyên, không tự đổi. money2 tổng portal giữ 23.
 * Khóa cũ cập nhật theo: dot1719 + dot1794 + dot1807 (literal
 * align kiem-ke), không nới cơ chế.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

const LEFT_COLS: Array<[string, string]> = [
  ['llsl', 'Số lý thuyết'],
  ['sjslstr', 'Số thực tế'],
  ['pdscy', 'Thừa thiếu số lượng'],
  ['spje', 'Số tiền kiểm kê thực tế'],
  ['pqje', 'Số tiền trước kiểm kê'],
  ['ykje', 'Số tiền thừa thiếu'],
  ['pdlsjcy', 'Chênh lệch giá bán lẻ kiểm kê'],
  ['pdpfjcy', 'Chênh lệch giá nhập kiểm kê'],
  ['jj', 'Giá nhập'],
  ['lsj', 'Giá bán lẻ'],
  ['llpfje', 'Tiền giá nhập(Lý thuyết)'],
  ['lllsje', 'Tiền bán lẻ(Lý thuyết)'],
  ['sjpfje', 'Tiền giá nhập(Thực tế)'],
  ['sjlsje', 'Tiền bán lẻ(Thực tế)'],
];

describe('dot-1898 PDS align kiem-ke đúng gốc InventoryQueryV2', () => {
  it('gốc: 14 cột số/tiền align left, zsm/sfcl/ph center', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/InventoryQueryV2.cshtml',
    );
    for (const [key, label] of LEFT_COLS) {
      expect(view, key).toContain(
        `{ label: '${label}', name: '${key}', width:`,
      );
      expect(view, key).toMatch(
        new RegExp(`name: '${key}', width: \\d+, align: 'left'`),
      );
    }
    expect(view).toContain("name: 'zsm', width: 80, align: 'center',");
    expect(view).toContain("name: 'sfcl', width: 110, align: 'center',");
    expect(view).toContain(
      "{ label: 'Số lô', name: 'ph', width: 100, align: 'center' }",
    );
    expect(view).toContain('url: "/PharmacyDrugStorage/SelectInventoryInfoList"');
  });

  it('FE kiem-ke: 14 cột bỏ align right, center giữ, endpoint/rowKey/footerSums/placeholder giữ', () => {
    const page = readApp('src/app/kiem-ke/page.tsx');
    for (const [key, label] of LEFT_COLS) {
      expect(page, key).toContain(`{ key: '${key}', header: '${label}' }`);
      expect(page, key).not.toContain(`{ key: '${key}', header: '${label}', align:`);
    }
    expect(count(page, "align: 'right'")).toBe(0);
    expect(page).toContain("{ key: 'zsm', header: 'Mã truy xuất', align: 'center' }");
    expect(page).toContain(
      "{ key: 'sfcl', header: 'Có tách lẻ không', align: 'center', labels: { '1': 'Có', '2': 'Không' } }",
    );
    expect(page).toContain("{ key: 'ph', header: 'Số lô', align: 'center' }");
    expect(page).toContain(
      "listEndpoint: '/api/PharmacyDrugStorage/SelectInventoryInfoList', paged: true,",
    );
    expect(page).toContain("rowKey: 'ypCode',");
    expect(page).toContain(
      "footerSums: { label: 'Tổng cộng', keys: ['pdscy', 'spje', 'pqje', 'ykje'] },",
    );
    expect(page).toContain(
      "searchPlaceholder: 'Phiên âm/Tên thuốc', searchParam: 'srm',",
    );
  });

  it('placeholder chờ parent chốt view gốc giữ nguyên (bao-cao/duoc-khoa/trang chủ/thuoc-qua-han)', () => {
    for (const rel of [
      'src/app/bao-cao/page.tsx',
      'src/app/duoc-khoa/page.tsx',
      'src/app/page.tsx',
      'src/app/thuoc-qua-han/page.tsx',
    ]) {
      expect(readApp(rel), rel).toContain("searchPlaceholder: 'Mã/tên thuốc'");
    }
  });

  it('khóa cũ dot1719/dot1794/dot1807 đã cập nhật literal, không stale align right kiem-ke', () => {
    for (const rel of [
      'tests/unit/dot1719-pds-residual.test.ts',
      'tests/unit/dot1794-pds-residual.test.ts',
      'tests/unit/dot1807-pds-residual.test.ts',
    ]) {
      const lock = readApp(rel);
      expect(count(lock, "align: 'right'"), rel).toBe(0);
    }
    expect(readApp('tests/unit/dot1719-pds-residual.test.ts')).toContain(
      "{ key: 'llsl', header: 'Số lý thuyết' }",
    );
    expect(readApp('tests/unit/dot1794-pds-residual.test.ts')).toContain(
      "{ key: 'pdscy', header: 'Thừa thiếu số lượng' }",
    );
    expect(readApp('tests/unit/dot1807-pds-residual.test.ts')).toContain(
      "{ key: 'spje', header: 'Số tiền kiểm kê thực tế' }",
    );
  });

  it('money2 tổng portal giữ 23', () => {
    let money2 = 0;
    const walk = (dir: string) => {
      for (const entry of readdirSync(join(process.cwd(), dir), {
        withFileTypes: true,
      })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(rel);
        else if (entry.name.endsWith('.tsx')) {
          money2 += count(readApp(rel), `format: 'money2'`);
        }
      }
    };
    walk('src/app');
    expect(money2).toBe(23);
  });
});
