import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1694 (stacked dot-1687 0091720a3, verify PASS tĩnh) — residual
 * chắc chắn từ gốc, chỉ web-pds:
 * (1) khang-sinh lưới cấp 2 gốc lọc theo parentId dòng cấp 1 đã chọn
 *     (AntibioticTypeQuery onSelectRow -> SelectGridList?typelevel=2
 *     + parentId=rowdata.Id); FE trước chỉ gửi typelevel nên SQL
 *     GetValidListByOrg parentId rỗng chỉ trả dòng cấp 2 không cha.
 *     Nay filter + form parentId là dropdown cấp 1 thật từ chính
 *     SelectGridList typelevel=1 (API ListRequest đã có parentId,
 *     SQL rỗng = parentId IS NULL/'' đúng cấp 1 gốc).
 * (2) Header linh-thuoc/don-hang đúng label gốc: ckbmmc 'Khoa phát
 *     thuốc' (RequisitionSearchIndex/ApplyBill Query), slbmmc 'Khoa
 *     lĩnh', Sldh 'Số đơn lĩnh', CreateTime 'Thời gian lĩnh'
 *     (ApplyOutStock) — trước 'Bộ phận xuất/lĩnh', 'Số phiếu lĩnh',
 *     'Ngày tạo'.
 * Không đụng Shell/HO71/token #106/gys/backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1694 PDS khang-sinh parentId + header gốc', () => {
  it('gốc cấp 2 theo parentId + API/SQL nhận parentId', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/AntibioticType/AntibioticTypeQuery.cshtml',
    );
    expect(view).toContain('url: "/AntibioticType/SelectGridList?typelevel=1"');
    expect(view).toContain('url: "/AntibioticType/SelectGridList?typelevel=2"');
    expect(view).toContain('data: { parentId: rowdata.Id }');
    const api = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/AntibioticTypeController.cs',
    );
    expect(api).toContain('public string parentId { get; set; }');
    expect(api).toContain(
      '_svc.GetValidListByOrg(req.OrganizeId, req.typelevel, req.parentId)',
    );
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysMedicineAntibioticTypeDmnService.cs',
    );
    expect(svc).toContain('sql += " and (parentId IS NULL or parentId=\'\' )"');
    expect(svc).toContain('sql += " and parentId = @parentId "');
  });

  it('FE filter + form parentId dropdown cấp 1 thật', () => {
    const page = readApp('src/app/khang-sinh/page.tsx');
    const opt =
      "optionsEndpoint: '/api/AntibioticType/SelectGridList', optionsParams: { typelevel: '1' }, idField: 'Id', textField: 'typeName'";
    // Form (thay nhập mã tay) + filter (selector cha cho cấp 2).
    expect(page).toContain(
      `{ name: 'parentId', label: 'Cấp trên (cho cấp 2)', type: 'select', ${opt} }`,
    );
    expect(page).toContain(
      `{ name: 'parentId', label: 'Cấp trên (cho cấp 2)', ${opt}, emptyOptionLabel: 'Không chọn cấp trên', emptyOptionsLabel: 'Chưa có phân loại cấp 1' }`,
    );
    expect(page).not.toContain("{ name: 'parentId', label: 'Mã cấp trên' }");
    // Mặc định cấp 1 + parent rỗng = lưới trái gốc; note hướng dẫn cấp 2.
    expect(page).toContain("{ name: 'typelevel', label: 'Cấp phân loại', defaultValue: '1'");
    expect(page).toContain('Xem cấp 2: chọn Cấp 2 và cấp trên tương ứng');
  });

  it('header linh-thuoc/don-hang đúng label gốc', () => {
    const reqView = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Pharmacy/RequisitionSearchIndex.cshtml',
    );
    expect(reqView).toContain("{ label: 'Khoa phát thuốc', name: 'ckbmmc'");
    expect(reqView).toContain("{ label: 'Thời gian lĩnh', name: 'CreateTime'");
    const outView = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/BillManage/Views/ApplyBill/ApplyOutStock.cshtml',
    );
    expect(outView).toContain('{ label: "Số đơn lĩnh", name: "Sldh"');
    expect(outView).toContain("{ label: 'Khoa lĩnh', name: 'slbmmc'");
    expect(outView).toContain("{ label: 'Thời gian lĩnh', name: 'CreateTime'");

    const linh = readApp('src/app/linh-thuoc/page.tsx');
    expect(linh).toContain("{ key: 'ckbmmc', header: 'Khoa phát thuốc' }");
    expect(linh).toContain("{ key: 'CreateTime', header: 'Thời gian lĩnh' }");
    expect(linh).not.toContain("{ key: 'ckbmmc', header: 'Bộ phận xuất' }");
    // dot-1740: field tạo đơn fybmCode 'Khoa phát thuốc' đúng formTitle
    // RequisitionForm (trước 'Bộ phận xuất' không có ở view gốc).
    expect(linh).toContain("{ name: 'fybmCode', label: 'Khoa phát thuốc'");

    const don = readApp('src/app/don-hang/page.tsx');
    expect(don).toContain("{ key: 'Sldh', header: 'Số đơn lĩnh' }");
    expect(don).toContain("{ key: 'slbmmc', header: 'Khoa lĩnh' }");
    expect(don).toContain("{ key: 'ckbmmc', header: 'Khoa phát thuốc' }");
    expect(don).toContain("{ key: 'CreateTime', header: 'Thời gian lĩnh' }");
    expect(don).not.toContain("{ key: 'Sldh', header: 'Số phiếu lĩnh' }");
    expect(don).not.toContain("{ key: 'ckbmmc', header: 'Bộ phận xuất' }");
  });
});
