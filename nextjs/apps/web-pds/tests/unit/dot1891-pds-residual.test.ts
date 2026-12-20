import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1891 (stacked dot-1882 376d83b46, base V2.2 544f734ca) —
 * verify-1882 PASS (xuất hiện trong vòng), không fix-forward bắt
 * buộc; residual đủ chứng minh của verify là việc vòng này:
 * kiem-ke placeholder 'Mã/tên thuốc' sai cả hai chiều — gốc
 * InventoryQueryV2 txtSRM 'Pinyin Tên thuốc', SQL
 * SelectInventoryInfoList lọc srm chỉ yp.py/yp.Ypmc, không có mã
 * thuốc. Nay 'Pinyin/Tên thuốc' đúng thứ tự/phạm vi gốc + SQL,
 * searchParam srm/endpoint/rowKey/footerSums giữ nguyên.
 * Placeholder bao-cao/duoc-khoa/trang chủ/thuoc-qua-han chờ parent
 * chốt hướng (gốc 'Tên thuốc' vs phạm vi SQL) — giữ nguyên, khóa
 * dưới đây ghi rõ không tự đổi. money2 tổng portal giữ 23.
 * Khóa cũ cập nhật theo: dot1580 + dot1588 (literal placeholder
 * kiem-ke), không nới cơ chế.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

describe('dot-1891 PDS placeholder kiem-ke Pinyin/Tên thuốc đúng gốc + SQL', () => {
  it('gốc: InventoryQueryV2 txtSRM Pinyin Tên thuốc -> srm SelectInventoryInfoList', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/InventoryQueryV2.cshtml',
    );
    expect(view).toContain(
      '<input id="txtSRM" type="text" class="form-control" placeholder="Pinyin Tên thuốc" />',
    );
    expect(view).toContain('url: "/PharmacyDrugStorage/SelectInventoryInfoList"');
    expect(view).toContain(
      'return { pdsj: pdsj, pdId: pdId, srm: srm, ypzt: ypzt, yplb: "", kcxs: kcxs };',
    );
  });

  it('SQL: srm chỉ LIKE yp.py/yp.Ypmc, không ypCode', () => {
    const sql = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PharmacyDrugStorageDmnService.cs',
    );
    expect(sql).toContain(
      'strSql.AppendLine("AND (yp.py LIKE @srm OR yp.Ypmc LIKE @srm) ");',
    );
    expect(sql).toContain(
      'new SugarParameter("@srm", "%" + (srm ?? "") + "%"),',
    );
    expect(sql).not.toContain('ypCode LIKE @srm');
    expect(sql).not.toContain('Ypdm LIKE @srm OR yp.py');
  });

  it('FE kiem-ke: placeholder mới, endpoint/rowKey/footerSums giữ, không còn cũ', () => {
    const page = readApp('src/app/kiem-ke/page.tsx');
    expect(
      count(page, "searchPlaceholder: 'Phiên âm/Tên thuốc', searchParam: 'srm',"),
    ).toBe(1);
    expect(page).not.toContain("searchPlaceholder: 'Mã/tên thuốc'");
    expect(page).toContain(
      "listEndpoint: '/api/PharmacyDrugStorage/SelectInventoryInfoList', paged: true,",
    );
    expect(page).toContain("rowKey: 'ypCode',");
    expect(page).toContain(
      "footerSums: { label: 'Tổng cộng', keys: ['pdscy', 'spje', 'pqje', 'ykje'] },",
    );
  });

  it('placeholder chờ parent hướng giữ nguyên (bao-cao/duoc-khoa/trang chủ/thuoc-qua-han)', () => {
    for (const rel of [
      'src/app/bao-cao/page.tsx',
      'src/app/duoc-khoa/page.tsx',
      'src/app/page.tsx',
      'src/app/thuoc-qua-han/page.tsx',
    ]) {
      expect(readApp(rel), rel).toContain(
        "searchPlaceholder: 'Mã/tên thuốc'",
      );
    }
  });

  it('khóa cũ dot1580/dot1588 đã cập nhật literal, không stale', () => {
    const lock1580 = readApp(
      'tests/unit/dot1580-pds-search-param-residual.test.ts',
    );
    expect(lock1580).toContain("placeholder: 'Phiên âm/Tên thuốc',");
    expect(lock1580).not.toContain("placeholder: 'Mã/tên thuốc',");
    const lock1588 = readApp('tests/unit/dot1588-pds-kiem-ke-pdid.test.ts');
    expect(lock1588).toContain(
      '"searchPlaceholder: \'Phiên âm/Tên thuốc\', searchParam: \'srm\'"',
    );
    expect(lock1588).not.toContain("searchPlaceholder: 'Mã/tên thuốc'");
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
