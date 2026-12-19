import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1630 (stacked dot-1622): residual chắc chắn web-pds.
 * - tu-dien options yk/yf tách cấp yjbmjb: gốc FypzForm ykCode
 *   GetCodeSelectJson yjbmjb=1 (kho thuốc), yfCode yjbmjb=2 (nhà
 *   thuốc); KsFypzForm yfCode yjbmjb=2, ksCode GetKsCodeSelectJson
 *   yjbmjb=2. Trước đây yk/yf dùng GetYFYKCodeSelectJson không lọc
 *   cấp (SQL GetYFYKCodeName không có yjbmjb) nên chọn lẫn cấp được,
 *   ksCode gửi yjbmjb=0.
 * - cap-phat-khoa mặc định gốc ApplyDelivery: txtStartDate hôm nay-31,
 *   txtEndDate hôm nay (clearable, xóa trắng bỏ lọc), ffzt mặc định
 *   '0' Chưa phát (ToDescSelectList selectedValue None; 'Tất cả' chỉ
 *   là optionLabel). Trước đây ngày trống + ffzt -1.
 * - chuyen-kho filter gốc Transfer/Warehousing: fybm nhà thuốc phát,
 *   startDate/endDate -31..hôm nay clearable (emptyValue 0001-01-01,
 *   backend GetTransferOrders bỏ lọc khi <= MinDateTime), ffzt
 *   Tất cả/0/1 (ToSomeDescSelectList "0,1"); bỏ listParams ngày
 *   hardcode 2020-2030; cột ffzt nhãn nhập kho theo formatter
 *   Warehousing. Backend GetTransferOrders giữ giờ khi format ngày
 *   (cắt yyyy-MM-dd làm endDate hôm nay thành 00:00, mất chứng từ
 *   trong ngày; gốc endDate = DateTime.Now có giờ).
 * Không đụng token #106, Shell, HO71.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1630 PDS residual options yjbmjb / cap-phat mặc định / chuyen-kho filters', () => {
  it('tu-dien yk yjbmjb=1, yf yjbmjb=2, ks yjbmjb=2 qua GetCodeSelectJson', () => {
    const page = readApp('src/app/tu-dien/page.tsx');
    expect(page).toContain(
      "{ name: 'ykCode', label: 'Kho thuốc', required: true, optionsEndpoint: '/api/Dictionaries/GetCodeSelectJson', optionsParams: { yjbmjb: '1' } }",
    );
    expect(
      page.match(
        /\{ name: 'yfCode', label: 'Nhà thuốc', required: true, optionsEndpoint: '\/api\/Dictionaries\/GetCodeSelectJson', optionsParams: \{ yjbmjb: '2' \} \}/g,
      ),
    ).toHaveLength(2);
    expect(page).toContain(
      "{ name: 'ksCode', label: 'Khoa', required: true, optionsEndpoint: '/api/Dictionaries/GetKsCodeSelectJson', optionsParams: { yjbmjb: '2' } }",
    );
    expect(page).not.toContain("optionsEndpoint: '/api/Dictionaries/GetYFYKCodeSelectJson'");
    const allow = readApp('src/lib/pds-parity-allowlist.ts');
    expect(allow).toContain("{ path: '/api/Dictionaries/GetCodeSelectJson' }");
  });

  it('cap-phat-khoa mặc định ngày -31..hôm nay clearable, ffzt 0', () => {
    const page = readApp('src/app/cap-phat-khoa/page.tsx');
    expect(page).toContain('now.getDate() - 31');
    expect(page).toContain(
      "{ name: 'txtStartDate', label: 'Từ ngày', type: 'date', defaultValue: startDate, clearable: true }",
    );
    expect(page).toContain(
      "{ name: 'txtEndDate', label: 'Đến ngày', type: 'date', endOfDay: true, defaultValue: endDate, clearable: true }",
    );
    expect(page).toContain(
      "{ name: 'ffzt', label: 'Trạng thái phát thuốc', defaultValue: '0', options: [",
    );
    expect(page).toContain("{ value: '-1', label: 'Tất cả' }");
  });

  it('chuyen-kho fybm/start/end/ffzt filter thật, bỏ listParams hardcode', () => {
    const page = readApp('src/app/chuyen-kho/page.tsx');
    expect(page).not.toContain("listParams: { startDate:");
    expect(page).toContain(
      "{ name: 'fybm', label: 'Nhà thuốc phát thuốc', ...YFBM_OPTIONS, emptyOptionLabel: 'Tất cả nhà thuốc phát' }",
    );
    expect(page).toContain(
      "{ name: 'startDate', label: 'Từ ngày', type: 'date', defaultValue: startDate, clearable: true, emptyValue: '0001-01-01' }",
    );
    expect(page).toContain(
      "{ name: 'endDate', label: 'Đến ngày', type: 'date', endOfDay: true, defaultValue: endDate, clearable: true, emptyValue: '0001-01-01' }",
    );
    expect(page).toContain(
      "{ name: 'ffzt', label: 'Trạng thái phát thuốc', defaultValue: '', options: [",
    );
    expect(page).toContain("{ value: '', label: 'Tất cả' }");
    expect(page).not.toContain("{ value: '2', label: 'Đã phát hết' }");
    expect(page).toContain(
      "labels: { '0': 'Chưa nhập kho', '1': 'Nhập kho một phần', '2': 'Đã nhập kho', '3': 'Đã kết thúc' }",
    );
  });

  it('ParityPanel clearable date + emptyOptionLabel', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain('clearable?: boolean;');
    expect(panel).toContain('emptyValue?: string | null;');
    expect(panel).toContain('emptyOptionLabel?: string;');
    expect(panel).toContain('f.emptyValue !== undefined');
    expect(panel).toContain("{f.emptyOptionLabel ?? 'Vui lòng chọn'}");
  });

  it('bằng chứng gốc + backend/SQL', () => {
    const fypzForm = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Dictionaries/FypzForm.cshtml',
    );
    expect(fypzForm).toContain('url: "/Dictionaries/GetCodeSelectJson"');
    expect(fypzForm).toContain('param: { yjbmjb: "1" }');
    expect(fypzForm).toContain('param: { yjbmjb: "2" }');
    const ksForm = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/Dictionaries/KsFypzForm.cshtml',
    );
    expect(ksForm).toContain('url: "/Dictionaries/GetKsCodeSelectJson"');
    expect(ksForm.match(/yjbmjb: "2"/g)).toHaveLength(2);
    const repo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysDispensingaConfigRepo.cs',
    );
    expect(repo).toContain('and yjbmjb=@yjbmjb');
    const api = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/DictionariesController.cs',
    );
    expect(api).toContain('GetCodeName(req.OrganizeId, Convert.ToInt32(req.yjbmjb))');

    const apply = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/DrugStorage/ApplyDelivery.cshtml',
    );
    expect(apply).toContain('DateTime.Now.AddDays(-31)');
    expect(apply).toContain(
      'EnumSLDDeliveryStatus.None.ToDescSelectList((int)EnumSLDDeliveryStatus.None)',
    );

    const ware = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/OutOrInStoredManage/Views/Transfer/Warehousing.cshtml',
    );
    expect(ware).toContain('id="fybm"');
    expect(ware).toContain('ToSomeDescSelectList(String.Join(",", ffzt))');
    expect(ware).toContain('return "Chưa nhập kho";');
    expect(ware).toContain('DateTime.Now.AddDays(-31)');
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/DrugStorage/DrugStorageDmnService.cs',
    );
    expect(svc).toContain('rows.Where(t => t.Ckbm == fybm)');
    expect(svc).toContain('endDate.ToString("yyyy-MM-dd HH:mm:ss")');
    expect(svc).not.toContain('endDate.ToString("yyyy-MM-dd")');
  });
});
