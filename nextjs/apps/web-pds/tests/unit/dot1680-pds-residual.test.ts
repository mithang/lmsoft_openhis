import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1680 (stacked dot-1673 069ce9d53) — PDS residual:
 * (1) linh-thuoc thiếu filter gốc RequisitionSearchIndex: txtStartDate
 *     mặc định hôm nay 00:00, txtEndDate hôm nay, ddlFfzt
 *     EnumSLDDeliveryStatus.None.ToDescSelectList() + optionLabel
 *     'Tất cả' (không selectedValue như ApplyDelivery nên mặc định
 *     Tất cả). API GridRequest startDate/endDate DateTime?/ffzt int?
 *     đã đọc sẵn, SQL CreateTime >= @qsrj AND <= @jsrj + ffzt=@ffzt
 *     khi HasValue — FE trước chỉ gửi yfbmCode/from/sldh nên không
 *     lọc được ngày/trạng thái và hiện mọi kỳ. Nay filter date mặc
 *     định hôm nay (lịch local, endOfDay vì SQL <=, không clearable
 *     vì '' vỡ bind DateTime?) + ffzt numeric mặc định '' (gửi null
 *     bỏ lọc). Nhãn cột ffzt=2 theo formatter lưới gốc 'Đã phát
 *     toàn bộ'; dropdown theo Description enum 'Đã phát hết'.
 * (2) khang-sinh: bỏ option lọc 'Cấp 3' bịa — gốc AntibioticTypeQuery
 *     chỉ 2 lưới typelevel=1/2, formatter/form cấp 1/2, SQL
 *     typelevel=@Level nên cấp 3 luôn rỗng.
 * Backend defect ghi nhận, không sửa vòng này: SQL RequisitionSearch
 * join ckyfbm theo sld.Slbm (không phải Ckbm) nên ckbmmc trùng tên bộ
 * phận lĩnh. Không đụng Shell/HO71/token #106/gys/backend.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');
const PDS = 'Newtouch.HIS.PDS';

describe('dot-1680 PDS residual linh-thuoc filters + khang-sinh cap 3', () => {
  it('gốc RequisitionSearchIndex: ngày hôm nay + ddlFfzt Tất cả không chọn sẵn + formatter toàn bộ', () => {
    const view = readRepo(
      `${PDS}/Newtouch.PDS.Web/Views/Pharmacy/RequisitionSearchIndex.cshtml`,
    );
    expect(view).toContain('value="@DateTime.Now.ToString("dd/MM/yyyy 00:00")"');
    expect(view).toContain('value="@DateTime.Now.ToString("dd/MM/yyyy HH:mm")"');
    expect(view).toContain(
      '@Html.DropDownList("ddlFfzt", EnumSLDDeliveryStatus.None.ToDescSelectList(), "Tất cả"',
    );
    // Khác ApplyDelivery (chọn sẵn None=0): ở đây không selectedValue.
    expect(view).not.toContain('ToDescSelectList((int)EnumSLDDeliveryStatus.None)');
    expect(view).toContain(
      'return { startDate: startDate, endDate: endDate, sldh: sldh, ffzt: ffzt, from: "query" };',
    );
    expect(view).toContain('case 2: return "Đã phát toàn bộ";');
    const enumDb = readRepo(`${PDS}/Newtouch.PDS.Infrastructure/Enum/EnumDB.cs`);
    for (const d of ['Chưa phát', 'Đã phát một phần', 'Đã phát hết', 'Đã kết thúc']) {
      expect(enumDb).toContain(`[Description("${d}")]`);
    }
  });

  it('API/SQL đọc startDate/endDate/ffzt thật (không param chết)', () => {
    const api = readRepo(`${PDS}/Newtouch.PDS.API/Controllers/PharmacyController.cs`);
    expect(api).toContain('public DateTime? startDate { get; set; }');
    expect(api).toContain('public DateTime? endDate { get; set; }');
    expect(api).toContain('public int? ffzt { get; set; }');
    expect(api).toContain(
      'req.startDate, req.endDate, req.sldh, slbm, ckbm, req.ffzt, allUseableFfzt)',
    );
    const svc = readRepo(
      `${PDS}/Newtouch.PDS.Infrastructure/Pharmacy/RequisitionDmnService.cs`,
    );
    expect(svc).toContain('sb.Append(" and sld.CreateTime >= @qsrj");');
    expect(svc).toContain('sb.Append(" and sld.CreateTime <= @jsrj");');
    expect(svc).toContain('sb.Append(" and sld.ffzt = @ffzt");');
    // dot-1990: defect ckyfbm join Slbm đã được sửa ở backend — nay
    // join đúng Ckbm + OrganizeId nên ckbmmc là tên khoa phát thật.
    expect(svc).toContain(
      'left join [NewtouchHIS_Base]..V_S_xt_yfbm(nolock) ckyfbm on ckyfbm.yfbmCode = sld.Ckbm and ckyfbm.OrganizeId = sld.OrganizeId',
    );
    expect(svc).not.toContain('ckyfbm.yfbmCode = sld.Slbm');
  });

  it('FE linh-thuoc: filter ngày hôm nay local + ffzt numeric Tất cả + nhãn cột toàn bộ', () => {
    const page = readApp('src/app/linh-thuoc/page.tsx');
    expect(page).toContain("import { formatLocalDate } from '@/lib/local-date';");
    expect(page).toContain('const today = formatLocalDate(new Date());');
    expect(page).toContain(
      "{ name: 'startDate', label: 'Từ ngày', type: 'date', defaultValue: today, clearable: true, emptyValue: null }",
    );
    expect(page).toContain(
      "{ name: 'endDate', label: 'Đến ngày', type: 'date', endOfDay: true, defaultValue: today, clearable: true, emptyValue: null }",
    );
    // dot-1687: clearable gửi null ('' vỡ bind DateTime?) như gốc
    // WdatePicker xóa trắng bỏ lọc ngày.
    expect(page).toContain('clearable: true, emptyValue: null');
    expect(page).toContain(
      "{ name: 'ffzt', label: 'Trạng thái cấp phát', numeric: true, defaultValue: '', options: [",
    );
    for (const opt of [
      "{ value: '', label: 'Tất cả' }",
      "{ value: '0', label: 'Chưa phát' }",
      "{ value: '1', label: 'Đã phát một phần' }",
      "{ value: '2', label: 'Đã phát hết' }",
      "{ value: '3', label: 'Đã kết thúc' }",
    ]) {
      expect(page).toContain(opt);
    }
    expect(page).toContain(
      "labels: { '0': 'Chưa phát', '1': 'Đã phát một phần', '2': 'Đã phát toàn bộ', '3': 'Đã kết thúc' }",
    );
    expect(page).toContain("listParams: { from: 'query' }");
    expect(page).toContain("searchParam: 'sldh'");
    // Mirror cơ chế ParityPanel: numeric rỗng -> null (bỏ lọc, không
    // vỡ bind int?), endOfDay -> cuối ngày (SQL <= không cắt hôm nay).
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain('f?.numeric');
    expect(panel).toContain('? null');
    expect(panel).toContain('`${value} 23:59:59`');
    const toParam = (numeric: boolean, endOfDay: boolean, v: string) =>
      numeric ? (v === '' ? null : Number(v)) : endOfDay && v !== '' ? `${v} 23:59:59` : v;
    expect(toParam(true, false, '')).toBeNull();
    expect(toParam(true, false, '0')).toBe(0);
    expect(toParam(true, false, '2')).toBe(2);
    expect(toParam(false, true, '2026-12-20')).toBe('2026-12-20 23:59:59');
    expect(toParam(false, false, '2026-12-20')).toBe('2026-12-20');
  });

  it('khang-sinh: gốc chỉ cấp 1/2, FE bỏ option Cấp 3 bịa', () => {
    const view = readRepo(
      `${PDS}/Newtouch.PDS.Web/Views/AntibioticType/AntibioticTypeQuery.cshtml`,
    );
    expect(view).toContain('url: "/AntibioticType/SelectGridList?typelevel=1"');
    expect(view).toContain('url: "/AntibioticType/SelectGridList?typelevel=2"');
    expect(view).not.toContain('typelevel=3');
    expect(view).toContain('return "Phân loại cấp 1";');
    expect(view).toContain('return "Phân loại cấp 2"');
    const svc = readRepo(
      `${PDS}/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/SysMedicineAntibioticTypeDmnService.cs`,
    );
    expect(svc).toContain('and typelevel=@Level');
    const page = readApp('src/app/khang-sinh/page.tsx');
    // dot-1990: dot-1694 thêm filter parentId nên filters xuống dòng.
    expect(page).toContain(
      "filters: [\n          { name: 'typelevel', label: 'Cấp phân loại', defaultValue: '1', options: [",
    );
    expect(page).toContain("{ value: '1', label: 'Cấp 1' }, { value: '2', label: 'Cấp 2' },");
    expect(page).not.toContain("{ value: '3', label: 'Cấp 3' }");
    // Form/cột cấp 1/2 giữ nguyên.
    expect(page).toContain(
      "labels: { '1': 'Phân loại cấp 1', '2': 'Phân loại cấp 2' }",
    );
  });

  it('test dot1385 đã tách nhãn linh-thuoc toàn bộ khỏi don-hang enum', () => {
    const t = readApp('tests/unit/dot1385-pds-columns-sweep.test.ts');
    expect(t).toContain('dot-1680: cột linh-thuoc theo');
    expect(t).toContain("expect(readApp('src/app/linh-thuoc/page.tsx')).toContain(");
    expect(t).toContain('const donHang = readApp(');
  });
});
