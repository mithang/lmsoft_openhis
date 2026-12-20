import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1702 (stacked dot-1694 41097eb3c; chưa có verify dot-1694 khi
 * mở vòng nên không fix-forward bắt buộc) — residual header lưới
 * chắc chắn từ gốc, chỉ web-pds, tiếp nối dot-1694:
 * (1) cap-phat-khoa (ApplyDelivery): gốc Slbm 'Khoa lĩnh' (mã) +
 *     yfbmmc 'Tên khoa dược' (tên, SQL GetMedicineRequestInfo join
 *     V_S_xt_yfbm theo a.Slbm), ffzt 'Trạng thái phát thuốc',
 *     CreateTime 'Thời gian lĩnh'. FE trước gán yfbmmc='Khoa lĩnh'
 *     và thiếu hẳn cột Slbm dù VO/SQL select a.Slbm thật, ffzt/
 *     CreateTime là 'Trạng thái phát'/'Ngày tạo'.
 * (2) chuyen-kho (Warehousing): Sldh 'Số đơn đăng ký', yfbmmc
 *     'Tên khoa dược', ffzt 'Trạng thái phát thuốc', CreateTime
 *     'Thời gian đăng ký' — trước 'Số đơn lĩnh/chuyển'/'Bộ phận
 *     lĩnh'/'Trạng thái phát'/'Ngày tạo'.
 * (3) linh-thuoc (RequisitionSearchIndex) + don-hang
 *     (ApplyOutStock): header ffzt 'Trạng thái phát thuốc' như gốc.
 * Cột Ckbm thêm ngoài lưới gốc (dữ liệu thật) giữ nguyên như các
 * vòng trước. Không đụng Shell/HO71/token #106/gys/backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1702 PDS header lưới đúng label gốc', () => {
  it('gốc ApplyDelivery/Warehousing/RequisitionSearch/ApplyOutStock', () => {
    const ad = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/ApplyDelivery.cshtml',
    );
    expect(ad).toContain("{ label: 'Khoa lĩnh', name: 'Slbm'");
    expect(ad).toContain("{ label: 'Tên khoa dược', name: 'yfbmmc'");
    expect(ad).toContain("{ label: 'Thời gian lĩnh', name: 'CreateTime'");
    expect(ad).toContain("label: 'Trạng thái phát thuốc', name: 'ffzt'");
    const wh = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Transfer/Warehousing.cshtml',
    );
    expect(wh).toContain('{ label: "Số đơn đăng ký", name: "Sldh"');
    expect(wh).toContain("{ label: 'Tên khoa dược', name: 'yfbmmc'");
    expect(wh).toContain("{ label: 'Thời gian đăng ký', name: 'CreateTime'");
    expect(wh).toContain("label: 'Trạng thái phát thuốc', name: 'ffzt'");
    const rs = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Pharmacy/RequisitionSearchIndex.cshtml',
    );
    expect(rs).toContain("label: 'Trạng thái phát thuốc', name: 'ffzt'");
    const ao = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/BillManage/Views/ApplyBill/ApplyOutStock.cshtml',
    );
    expect(ao).toContain("label: 'Trạng thái phát thuốc', name: 'ffzt'");
  });

  it('SQL/VO: yfbmmc là tên join theo Slbm, Slbm select thật', () => {
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/DrugStorage/DrugStorageDmnService.cs',
    );
    expect(svc).toContain(
      'SELECT DISTINCT a.sldId ,a.Sldh ,a.Slbm ,a.Ckbm ,y.yfbmmc ,a.ffzt,a.CreateTime',
    );
    expect(svc).toContain('yfbmCode = a.Slbm');
    const vo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/ValueObjects/DrugStorage/SysMedicineReInfoVO.cs',
    );
    expect(vo).toContain('public string Slbm { get; set; }');
    expect(vo).toContain('public string yfbmmc { get; set; }');
  });

  it('FE 4 trang header mới, header cũ vắng ở cột lưới', () => {
    const cap = readApp('src/app/cap-phat-khoa/page.tsx');
    expect(cap).toContain("{ key: 'Slbm', header: 'Khoa lĩnh' }");
    expect(cap).toContain("{ key: 'yfbmmc', header: 'Tên khoa dược' }");
    expect(cap).not.toContain("{ key: 'yfbmmc', header: 'Khoa lĩnh' }");
    expect(cap).toContain("{ key: 'CreateTime', header: 'Thời gian lĩnh' }");
    const chuyen = readApp('src/app/chuyen-kho/page.tsx');
    expect(chuyen).toContain("{ key: 'Sldh', header: 'Số đơn đăng ký' }");
    expect(chuyen).toContain("{ key: 'yfbmmc', header: 'Tên khoa dược' }");
    expect(chuyen).not.toContain("header: 'Bộ phận lĩnh'");
    expect(chuyen).toContain(
      "{ key: 'CreateTime', header: 'Thời gian đăng ký' }",
    );
    expect(chuyen).toContain("searchPlaceholder: 'Số đơn đăng ký'");
    for (const page of [cap, chuyen, readApp('src/app/linh-thuoc/page.tsx'), readApp('src/app/don-hang/page.tsx')]) {
      expect(page).toContain("{ key: 'ffzt', header: 'Trạng thái phát thuốc'");
      expect(page).not.toContain("{ key: 'ffzt', header: 'Trạng thái phát',");
      expect(page).not.toContain("{ key: 'CreateTime', header: 'Ngày tạo' }");
    }
  });
});
