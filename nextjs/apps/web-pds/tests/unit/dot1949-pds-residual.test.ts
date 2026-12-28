import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1949 (stacked dot-1942 4155a4dc1, base V2.2 544f734ca) —
 * residual nhãn/placeholder còn sót có bằng chứng gốc:
 * - danh-muc-he-thong placeholder bzdw/zycldw/mzcldw đúng
 *   SysMedicineAdd (input required cùng id/name).
 * - quay-thuoc placeholder yfckmc đúng PharmacyWindow/Form;
 *   yfckCode gốc placeholder lỗi 'nhập tên' không sao chép.
 * - phuong-thuc-xuat-nhap crkbz 'Cờ xuất/nhập kho' đúng label
 *   colModel SysMedicineStorageIOMode/Index (trước 'Loại').
 * - cap-phat-khoa XT_YP_LS_NBFYMXK 'Chi tiết phát thuốc'
 *   (trước 'Chi tiết phát' cụt; backend chặn trống danh sách
 *   thuốc phát, đồng nhất fymx/fyls dot-1942).
 * Không đụng Shell/HO71/#106/gys/UpdateFph/lsze/shzt-ngày/
 * placeholder StockQuery/fpzt/zt parent/DROP1304; money2 = 23.
 * Khóa cũ siết literal: dot1846 (yfckmc), dot1927 (zycldw/mzcldw).
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

describe('dot-1949 PDS residual nhãn/placeholder đúng gốc', () => {
  it('gốc: SysMedicineAdd, PharmacyWindow/Form, SysMedicineStorageIOMode/Index, DrugStorageController', () => {
    const add = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/SysMedicine/SysMedicineAdd.cshtml',
    );
    expect(add).toContain(
      'id="zycldw" name="zycldw" class="form-control required" placeholder="Đơn vị nội trú"',
    );
    expect(add).toContain(
      'id="mzcldw" name="mzcldw" class="form-control required" placeholder="Đơn vị ngoại trú"',
    );
    expect(add).toContain(
      'id="bzdw" name="bzdw" class="form-control required " placeholder="Đơn vị kho thuốc"',
    );

    const win = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyWindow/Form.cshtml',
    );
    expect(win).toContain(
      'id="yfckmc" name="yfckmc" type="text" class="form-control required" placeholder="Vui lòng nhập tên"',
    );
    // lỗi gốc: mã cửa sổ placeholder 'nhập tên' — FE không sao chép
    expect(win).toContain(
      'id="yfckCode" name="yfckCode" type="text" class="form-control required" placeholder="Vui lòng nhập tên"',
    );

    const io = readRepo(
      'nextjs/apps/web-base-hosp/fixtures/x34-web-snapshot/Areas/PharmacyDrugStorage/Views/SysMedicineStorageIOMode/Index.cshtml',
    );
    expect(io).toContain('label: "Cờ xuất/nhập kho", name: "crkbz"');
    expect(io).toContain('cellvalue == "0" ? "Nhập kho" : "Xuất kho"');

    const ctrl = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/DrugStorageController.cs',
    );
    expect(ctrl).toContain(
      'if (req.XT_YP_LS_NBFYMXK == null || req.XT_YP_LS_NBFYMXK.Count == 0) throw new FailedException("Thông tin thuốc phát không được để trống.");',
    );
    expect(ctrl).toContain(
      '_handOutMedicineDmnService.DispensingMedicineToKs(req.XT_YP_LS_NBFYMXK, req.lybm, req.fydh, req.fyfs, req.type)',
    );
  });

  it('FE: 4 trang nhãn/placeholder mới, stale vắng, yfckCode không placeholder lỗi', () => {
    const dm = readApp('src/app/danh-muc-he-thong/page.tsx');
    for (const lit of [
      "{ name: 'bzdw', label: 'Đơn vị đóng gói', required: true, placeholder: 'Đơn vị kho thuốc' }",
      "{ name: 'zycldw', label: 'Đơn vị lẻ nội trú', required: true, placeholder: 'Đơn vị nội trú' }",
      "{ name: 'mzcldw', label: 'Đơn vị lẻ ngoại trú', required: true, placeholder: 'Đơn vị ngoại trú' }",
    ]) expect(dm).toContain(lit);

    const qt = readApp('src/app/quay-thuoc/page.tsx');
    expect(qt).toContain(
      "{ name: 'yfckmc', label: 'Tên cửa sổ', required: true, placeholder: 'Vui lòng nhập tên' }",
    );
    expect(qt).toContain("{ name: 'yfckCode', label: 'Mã cửa sổ', required: true }");

    const pt = readApp('src/app/phuong-thuc-xuat-nhap/page.tsx');
    expect(pt).toContain(
      "filters: [{ name: 'crkbz', label: 'Cờ xuất/nhập kho', options: [",
    );
    expect(pt).not.toContain("label: 'Loại'");

    const cp = readApp('src/app/cap-phat-khoa/page.tsx');
    expect(cp).toContain(
      "{ name: 'XT_YP_LS_NBFYMXK', label: 'Chi tiết phát thuốc', type: 'json', required: true,",
    );
    expect(cp).not.toContain("label: 'Chi tiết phát',");
  });

  it('khóa cũ siết literal không stale; money2 tổng portal giữ 23', () => {
    expect(readApp('tests/unit/dot1846-pds-residual.test.ts')).toContain(
      "{ name: 'yfckmc', label: 'Tên cửa sổ', required: true, placeholder: 'Vui lòng nhập tên' }",
    );
    const d1927 = readApp('tests/unit/dot1927-pds-residual.test.ts');
    expect(d1927).toContain(
      "{ name: 'zycldw', label: 'Đơn vị lẻ nội trú', required: true, placeholder: 'Đơn vị nội trú' }",
    );
    expect(d1927).toContain(
      "{ name: 'mzcldw', label: 'Đơn vị lẻ ngoại trú', required: true, placeholder: 'Đơn vị ngoại trú' }",
    );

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
