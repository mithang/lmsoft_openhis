import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1331 (W212, phương án A FE-only theo sett-prm-ykc010-scan.md W204,
 * kiểm độc lập): section "Danh mục BHYT đã lưu" (bao-hiem-y-te) gọi
 * HospiterRes_CatalogueData với default catalog 'dic_sfdl' ->
 * ParityService.YbCatalogue nhánh dic_sfdl đọc
 * `select top 50 * from yb_upload_dic_sfdl` (từ điển loại phí tải BHYT).
 * Cột cũ 'prm_ykc010' là mã đăng ký của bảng Gzyb_OutRYBL_21 (nhánh
 * rybl21), không thuộc từ điển loại phí -> cột "Mã" trống với default.
 * Cột đã có bằng chứng của yb_upload_dic_sfdl: 'dlmc' (tên loại phí,
 * scripts/db-translate/upd_NewtouchHIS_Sett.yb_upload_dic_sfdl.dlmc.sql
 * applied live) và 'ybmc' (tên phía BHYT, report discovery DB).
 * Dictionary SQL giữ nguyên case cột lowercase. Giữ nguyên field
 * catalog + default 'dic_sfdl'; trang dang-ky-giu-cho (rybl21) giữ
 * prm_ykc010 đúng nhánh của nó.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-1331 Sett catalog dic_sfdl columns', () => {
  it('bao-hiem-y-te: cột dlmc/ybmc, cấm prm_ykc010, giữ catalog default dic_sfdl', () => {
    const t = read('src/app/bao-hiem-y-te/page.tsx');
    expect(t).toContain(
      "fields: [{ name: 'catalog', label: 'Danh mục', defaultValue: 'dic_sfdl' }]",
    );
    expect(t).toContain(
      "columns: [{ key: 'dlmc', label: 'Loại phí' }, { key: 'ybmc', label: 'Tên BHYT' }]",
    );
    expect(t).not.toContain('prm_ykc010');
  });

  it('dang-ky-giu-cho: prm_ykc010 của nhánh rybl21 giữ nguyên', () => {
    const t = read('src/app/dang-ky-giu-cho/page.tsx');
    expect(t).toContain("{ key: 'prm_ykc010', label: 'Mã đăng ký' }");
    expect(t).toContain("defaultValue: 'rybl21'");
  });
});
