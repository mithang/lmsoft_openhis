import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1942 (stacked dot-1927 1bdb5dc91, base V2.2 544f734ca) —
 * residual nhãn/placeholder/required còn sót có bằng chứng gốc:
 * - duyet-gia tzwj required đúng formTitle * PriceAdjustmentRequest
 *   + CheckData chặn txtZXWJ trống (residual dot-1927 ghi rõ);
 *   ypfj/ylsj giữ required (FE nhập tay, backend parse chặn trống).
 * - cap-phat-khoa lybm 'Khoa lĩnh thuốc' + placeholder, fydh 'Số
 *   đơn phát thuốc' đúng HandOutMedicineToks; fymx 'Chi tiết phát
 *   thuốc' (dòng lưới ApplyOutStock), slbm placeholder ApplyOutStock.
 * - phat-thuoc-noi-tru fyls 'Chi tiết phát thuốc' (medicineList
 *   DispenseIndex); chuyen-kho curYfbmCode 'Kho hiện tại' đúng
 *   ngữ nghĩa backend GetDrugStock, 'Kho đích' giữ khóa cũ.
 * - kho-duoc placeholder form đúng PharmacyDepartment/Form.
 * Không đụng placeholder StockQuery 4 chỗ/fpzt/zt/#106/gys/
 * UpdateFph/lsze/shzt; money2 = 23. Khóa cũ cập nhật literal
 * siết thêm: dot1927 (tzwj required), dot1765 (placeholder).
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const count = (src: string, lit: string) => src.split(lit).length - 1;

describe('dot-1942 PDS residual nhãn/placeholder/required đúng gốc', () => {
  it('gốc: PriceAdjustmentRequest, HandOutMedicineToks, ApplyOutStock, DispenseIndex, PharmacyDepartment/Form, GetDrugStock', () => {
    const req = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/PriceAdjustmentRequest.cshtml',
    );
    expect(req).toContain(
      'formTitle"><span class="required">*</span>Tệp thực hiện</th>',
    );
    expect(req).toContain('if ($("#txtZXWJ").val() === "") {');
    expect(req).toContain('$.modalAlert("Tệp thực hiện không được để trống!", \'warning\');');
    expect(req).toContain('tzwj: $("#txtZXWJ").val()');

    const toks = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/HandOutMedicineToks.cshtml',
    );
    expect(toks).toContain('formTitle">Số đơn phát thuốc</td>');
    expect(toks).toContain(
      'formTitle"><span class="required">*</span>Khoa lĩnh thuốc</td>',
    );
    expect(toks).toContain('placeholder="Vui lòng chọn khoa lĩnh thuốc"');
    expect(toks).toContain('par["lybm"] = $("#lybm").val();');

    const apply = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/BillManage/Views/ApplyBill/ApplyOutStock.cshtml',
    );
    expect(apply).toContain('formTitle">Khoa lĩnh:</td>');
    expect(apply).toContain('placeholder="Vui lòng nhập bộ phận lĩnh thuốc"');
    expect(apply).toContain(
      'var fymx = $MedicineGridList.jqGrid(\'getRowData_AllLine\');',
    );
    expect(apply).toContain('fymx: fymx');

    const dispense = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/HospitalizationPharmacy/DispenseIndex.cshtml',
    );
    expect(dispense).toContain('var medicineList = [];');
    expect(dispense).toContain('medicineList.push(obj);');
    expect(dispense).toContain('fyls: medicineList');

    const deptForm = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDepartment/Form.cshtml',
    );
    expect(deptForm).toContain('id="yfbmmc" name="yfbmmc" type="text" class="form-control required" placeholder="Vui lòng nhập tên"');
    expect(deptForm).toContain('id="yfbmCode" name="yfbmCode" type="text" class="form-control required" placeholder="Vui lòng nhập mã"');
    expect(deptForm).toContain('id="ksCode" name="ksCode" type="text" class="form-control required" placeholder="Vui lòng nhập mã khoa"');

    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/IDomainServices/DrugStorage/IDrugStorageDmnService.cs',
    );
    expect(svc).toContain('curYfbmCode =');
    expect(svc).toContain('kho nhập (nhà thuốc hiện tại)');
  });

  it('FE: 5 trang nhãn/placeholder/required mới, stale không còn', () => {
    const dg = readApp('src/app/duyet-gia/page.tsx');
    expect(dg).toContain(
      "{ name: 'tzwj', label: 'Tệp thực hiện', required: true }",
    );
    expect(dg).not.toContain("{ name: 'tzwj', label: 'Tệp thực hiện' }");
    // ypfj/ylsj giữ required như cũ.
    expect(dg).toContain("{ name: 'ypfj', label: 'Giá bán buôn gốc', type: 'number', step: 'any', required: true }");
    expect(dg).toContain("{ name: 'ylsj', label: 'Giá lẻ gốc', type: 'number', step: 'any', required: true }");

    const cp = readApp('src/app/cap-phat-khoa/page.tsx');
    for (const lit of [
      "{ name: 'lybm', label: 'Khoa lĩnh thuốc', required: true, placeholder: 'Vui lòng chọn khoa lĩnh thuốc' }",
      "{ name: 'fydh', label: 'Số đơn phát thuốc', required: true }",
      "{ name: 'slbm', label: 'Khoa lĩnh', placeholder: 'Vui lòng nhập bộ phận lĩnh thuốc' }",
      "{ name: 'fymx', label: 'Chi tiết phát thuốc', type: 'json', required: true,",
      "endpoint: '/api/DrugStorage/DispensingMedicineToKs'",
      "endpoint: '/api/Bill/SubmitApplyOutStock'",
    ]) expect(cp).toContain(lit);
    for (const stale of ["label: 'Lĩnh'", "label: 'Số phiếu phát'", "label: 'Tiết xuất'"]) {
      expect(cp).not.toContain(stale);
    }

    const nt = readApp('src/app/phat-thuoc-noi-tru/page.tsx');
    expect(nt).toContain(
      "{ name: 'fyls', label: 'Chi tiết phát thuốc', type: 'json', required: true,",
    );
    expect(nt).not.toContain("label: 'Tiết phát'");

    const ck = readApp('src/app/chuyen-kho/page.tsx');
    expect(ck).toContain(
      "{ name: 'curYfbmCode', label: 'Kho hiện tại', type: 'select', ...YFBM_OPTIONS, defaultFirstOption: true }",
    );
    expect(ck).not.toContain("label: 'Hiện tại'");
    // 'Kho đích' giữ nguyên khóa dot1385/dot1487.
    expect(ck).toContain(
      "{ name: 'yfbmCode', label: 'Kho đích', type: 'select', required: true, ...YFBM_OPTIONS }",
    );

    const kd = readApp('src/app/kho-duoc/page.tsx');
    for (const lit of [
      "{ name: 'yfbmmc', label: 'Tên', required: true, placeholder: 'Vui lòng nhập tên' }",
      "{ name: 'yfbmCode', label: 'Mã', required: true, placeholder: 'Vui lòng nhập mã' }",
      "{ name: 'ksCode', label: 'Mã khoa tương ứng', required: true, placeholder: 'Vui lòng nhập mã khoa' }",
    ]) expect(kd).toContain(lit);
  });

  it('khóa cũ siết literal không stale; money2 tổng portal giữ 23', () => {
    expect(readApp('tests/unit/dot1927-pds-residual.test.ts')).toContain(
      "{ name: 'tzwj', label: 'Tệp thực hiện', required: true }",
    );
    expect(readApp('tests/unit/dot1765-pds-residual.test.ts')).toContain(
      "placeholder: 'Vui lòng nhập mã khoa'",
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
