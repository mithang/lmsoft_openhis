import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1955 (stacked dot-1949 eac30f5ac, base V2.2 544f734ca) —
 * residual nhãn/placeholder còn sót có bằng chứng gốc:
 * - phuong-thuc-xuat-nhap searchPlaceholder 'Tên/Mã' đúng
 *   txt_keyword SysMedicineStorageIOMode/Index + SQL LIKE
 *   crkfsmc/crkfsCode (trước 'Mã/tên phương thức' ngược).
 * - kho-duoc header mzzybz 'Cờ ngoại trú/nội trú' + yjbmjb
 *   'Cấp khoa dược' đúng formTitle PharmacyDepartment/Form
 *   (trước 'Loại phát'/'Cấp' cụt).
 * - bao-cao py 'Mã đầu chữ' đúng colModel
 *   SysMedicineClassification/Index (trước 'Mã vần');
 *   placeholder bao-cao giữ nguyên chờ parent.
 * - trang chủ py 'Pinyin' + yplx 'Loại thuốc' đúng colModel
 *   SysMedicineUsage/Index (trước 'Mã vần'/'Loại');
 *   placeholder trang chủ giữ nguyên chờ parent.
 * - MedicineDetail/MedicineSearch nhãn py/ypgg/jl/jldw/zxdw
 *   đúng formTitle SysMedicineAdd (trước 'Mã vần'/'Quy cách'/
 *   'Hàm lượng'/'Đơn vị hàm lượng'/'Đơn vị nhỏ').
 * Verify dot-1949 PASS (tĩnh), không fix-forward bắt buộc.
 * Không đụng Shell/HO71/#106/gys/UpdateFph/lsze/shzt-ngày/
 * placeholder StockQuery/fpzt/zt parent/DROP1304; money2 = 23.
 * Khóa cũ siết literal: dot1753/dot1765 (mzzybz/yjbmjb header).
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

describe('dot-1955 PDS residual nhãn/placeholder đúng gốc', () => {
  it('gốc: SysMedicineStorageIOMode, PharmacyDepartment/Form, SysMedicineClassification/Usage, SysMedicineAdd', () => {
    const io = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Areas/PharmacyDrugStorage/Views/SysMedicineStorageIOMode/Index.cshtml',
    );
    expect(io).toContain(
      '<input id="txt_keyword" type="text" class="form-control" placeholder="Tên/Mã" style="width: 200px;">',
    );
    const repo = readRepo(
      'Newtouch.HIS.Base/Newtouch.HIS.Base.Infrastructure/Repository/PharmacyDrugStorage/SysMedicineStorageIOModeRepo.cs',
    );
    expect(repo).toContain(
      'sql += " and (crkfsmc like @searchKeyword or crkfsCode like @searchKeyword)";',
    );

    const dept = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDepartment/Form.cshtml',
    );
    expect(dept).toContain(
      '<th class="formTitle"><span class="required">*</span>Cấp khoa dược:</th>',
    );
    expect(dept).toContain(
      '<th class="formTitle"><span class="required">*</span>Cờ ngoại trú/nội trú:</th>',
    );

    const cls = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Areas/PharmacyDrugStorage/Views/SysMedicineClassification/Index.cshtml',
    );
    expect(cls).toContain("{ label: 'Mã đầu chữ', name: 'py', width: 100, align: 'left' }");

    const usage = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Areas/PharmacyDrugStorage/Views/SysMedicineUsage/Index.cshtml',
    );
    expect(usage).toContain('{ label: "Pinyin", name: "py", width: 100, align: "center" }');
    expect(usage).toContain('{ label: "Loại thuốc", name: "yplx", width: 100, align: "center"');

    const add = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/SysMedicine/SysMedicineAdd.cshtml',
    );
    for (const lit of [
      '<span class="required">*</span>Chữ đầu pinyin:',
      '<span class="required">*</span>Quy cách thuốc:',
      '<td class="formTitle"><span class="required">*</span>Đơn vị liều:</td>',
      '<td class="formTitle"><span class="required">*</span>Hệ số chuyển đổi liều:</td>',
      '<span class="required">*</span>Đơn vị nhỏ nhất:',
    ]) expect(add).toContain(lit);
  });

  it('FE: nhãn/placeholder mới, stale vắng', () => {
    const pt = readApp('src/app/phuong-thuc-xuat-nhap/page.tsx');
    expect(pt).toContain("searchPlaceholder: 'Tên/Mã',");
    expect(pt).not.toContain("searchPlaceholder: 'Mã/tên phương thức'"); // dot-1959 fix-forward verify-1955: needle code-literal, comment lịch sử giữ

    const kd = readApp('src/app/kho-duoc/page.tsx');
    expect(kd).toContain("{ key: 'mzzybz', header: 'Cờ ngoại trú/nội trú',");
    expect(kd).toContain("{ key: 'yjbmjb', header: 'Cấp khoa dược', align: 'center' }");
    expect(kd).not.toContain("header: 'Loại phát'");
    expect(kd).not.toContain("header: 'Cấp',");

    const bc = readApp('src/app/bao-cao/page.tsx');
    expect(bc).toContain("{ key: 'py', header: 'Mã đầu chữ' }");
    expect(bc).not.toContain("{ key: 'py', header: 'Mã vần'");

    const home = readApp('src/app/page.tsx');
    expect(home).toContain("{ key: 'py', header: 'Mã phiên âm', render:");
    expect(home).toContain("{ key: 'yplx', header: 'Loại thuốc', render:");
    expect(home).not.toContain("{ key: 'py', header: 'Mã vần'");
    expect(home).not.toContain("{ key: 'yplx', header: 'Loại',");

    const detail = readApp('src/components/MedicineDetail.tsx');
    for (const lit of [
      "{field('Chữ đầu phiên âm', row.py, 'medicine-detail-py')}",
      "{field('Quy cách thuốc', row.ypgg, 'medicine-detail-ypgg')}",
      "{field('Hệ số chuyển đổi liều', row.jl, 'medicine-detail-jl')}",
      "{field('Đơn vị liều', row.jldw, 'medicine-detail-jldw')}",
      "{field('Đơn vị nhỏ nhất', row.zxdw, 'medicine-detail-zxdw')}",
    ]) expect(detail).toContain(lit);
    for (const stale of ["{field('Mã vần',", "{field('Đơn vị hàm lượng',", "{field('Đơn vị nhỏ',", "{field('Hàm lượng',"])
      expect(detail).not.toContain(stale);

    const search = readApp('src/components/MedicineSearch.tsx');
    expect(search).toContain('>Quy cách thuốc</th>');
    expect(search).toContain('>Đơn vị nhỏ nhất</th>');
    expect(search).not.toContain('>Đơn vị nhỏ</th>');
  });

  it('khóa cũ siết literal không stale; money2 tổng portal giữ 23', () => {
    for (const f of [
      'tests/unit/dot1753-pds-residual.test.ts',
      'tests/unit/dot1765-pds-residual.test.ts',
    ]) {
      const old = readApp(f);
      expect(old).toContain("{ key: 'mzzybz', header: 'Cờ ngoại trú/nội trú'");
      expect(old).toContain("{ key: 'yjbmjb', header: 'Cấp khoa dược', align: 'center' }");
      expect(old).not.toContain("header: 'Loại phát'");
      expect(old).not.toContain("header: 'Cấp',");
    }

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
