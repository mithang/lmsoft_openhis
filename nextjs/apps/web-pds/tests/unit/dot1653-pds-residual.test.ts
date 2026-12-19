import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1653 (stacked dot-1648): fix-forward verify dot-1641 FAIL tĩnh.
 * (1) bao-cao searchParam 'keyWork' là param chết: panel
 * GetDrugDeliveryList không paged (API trả List<DrugDeliveryEntity>,
 * không phân trang) mà ParityPanel chỉ gắn searchParam trong nhánh
 * paged, còn lại lọc client trên cột hiển thị (xm/cfh/ypmc/sl/fyrq)
 * nên tìm Số thẻ/Số hóa đơn (SQL LIKE xm/CardNo/Fph, CardNo/Fph
 * không hiển thị) không lọc được. Vá cơ chế thật: searchParam khai
 * tường minh gửi cả khi non-paged + bỏ lọc client lại (server đã
 * lọc, lọc lại loại đúng dòng khớp CardNo/Fph). Panel non-paged
 * không khai searchParam giữ nguyên lọc client, không gửi keyword;
 * panel paged giữ nguyên (mặc định keyword, hideSearch chặn gửi).
 * (2) dot1495 hai assert stale cập nhật ghim literal mới trong chính
 * file đó (kssj/jssj trước ddzt; numeric rỗng null/Number).
 * (3) verify dot-1648 FAIL tĩnh: test dot1648 tự đỏ 2 assert
 * id="ddlDJLX"/id="ddlSHZT" (view gốc DropDownList("ddlDJLX",…)/
 * DropDownList("ddlSHZT",…)) + dot1588 còn 1 assert panel numeric cũ
 * stale — cả ba ghim đúng literal mới/gốc, không nới guard.
 * Không đụng Shell/HO71/token #106.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

function pageFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? pageFiles(join(dir, e.name))
      : e.name === 'page.tsx'
        ? [join(dir, e.name)]
        : [],
  );
}

describe('dot-1653 PDS residual keyWork non-paged + cơ chế ParityPanel', () => {
  it('ParityPanel gửi searchParam tường minh cả non-paged, page/rows chỉ khi paged', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    // Cơ chế gửi nằm NGOÀI nhánh paged (trước đây trong paged nên
    // keyWork non-paged không bao giờ được gửi).
    expect(panel).toContain(
      'if (config.paged) {\n          params.page = p;\n          params.rows = pageSize;\n        }',
    );
    expect(panel).toContain(
      "if (!config.hideSearch && (config.paged || config.searchParam)) params[config.searchParam ?? 'keyword'] = kw;",
    );
    expect(panel.indexOf('params.rows = pageSize;')).toBeLessThan(
      panel.indexOf('config.paged || config.searchParam'),
    );
    // Không gửi keyword mặc định cho non-paged không khai searchParam.
    expect(panel).not.toContain(
      "if (!config.hideSearch) params[config.searchParam ?? 'keyword'] = kw;",
    );
    // Server đã lọc theo searchParam (LIKE cả cột không hiển thị)
    // thì không lọc client lại trên cột hiển thị.
    expect(panel).toContain(
      "const q = config.searchParam ? '' : foldSearchText(kw.trim());",
    );
  });

  it('bao-cao panel phát thuốc non-paged khai keyWork (dot-1800 cột đã có CardNo/fph)', () => {
    const page = readApp('src/app/bao-cao/page.tsx');
    expect(page).toContain("listEndpoint: '/api/ReportManage/GetDrugDeliveryList',\n");
    expect(page).not.toContain(
      "listEndpoint: '/api/ReportManage/GetDrugDeliveryList', paged: true",
    );
    expect(page).toContain(
      "searchPlaceholder: 'Họ tên/Số thẻ/Số hóa đơn', searchParam: 'keyWork'",
    );
    // dot-1800: CardNo/fph nay nằm trong cột hiển thị (đủ 14 cột
    // SQL/entity) nhưng cơ chế gửi keyWork + bỏ lọc client giữ
    // nguyên — server đã lọc LIKE xm/CardNo/Fph, lọc client lại
    // trên chuỗi hiển thị vẫn có thể loại dòng khớp.
    expect(page).toContain("{ key: 'CardNo', header: 'Số thẻ' }");
    expect(page).toContain("{ key: 'fph', header: 'Số hóa đơn' }");
  });

  it('rà soát panel: đúng 1 non-paged có searchParam (bao-cao), 3 non-paged còn lại không khai', () => {
    const chunks: { file: string; seg: string }[] = [];
    for (const file of pageFiles(join(process.cwd(), 'src/app'))) {
      const src = readFileSync(file, 'utf8');
      for (const seg of src.split('<ParityPanel config={{').slice(1)) {
        chunks.push({ file, seg });
      }
    }
    expect(chunks.length).toBe(32);
    const classify = (seg: string) => ({
      endpoint: /listEndpoint: '([^']+)'/.exec(seg)?.[1],
      paged: seg.includes('paged: true'),
      searchParam: /searchParam: '([^']+)'/.exec(seg)?.[1],
    });
    const all = chunks.map((c) => ({ ...c, ...classify(c.seg) }));
    expect(all.filter((c) => c.paged).length).toBe(28);
    // Panel duy nhất được cơ chế mới kích hoạt gửi param.
    expect(
      all
        .filter((c) => !c.paged && c.searchParam)
        .map((c) => `${c.endpoint}:${c.searchParam}`),
    ).toEqual(['/api/ReportManage/GetDrugDeliveryList:keyWork']);
    // 3 panel non-paged không khai searchParam: giữ lọc client cũ,
    // không bị gửi keyword chết.
    expect(
      all
        .filter((c) => !c.paged && !c.searchParam)
        .map((c) => c.endpoint)
        .sort(),
    ).toEqual([
      '/api/AntibioticType/SelectGridList',
      '/api/HospitalizationPharmacy/DispensePatientInfoQuery',
      '/api/MedicineStorageIOMode/MedicineStorageIOModeList',
    ]);
  });

  it('gốc .NET/API/SQL khớp keyWork, allowlist có endpoint', () => {
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Areas/ReportManage/Views/Outpatient/DrugDeliveryStatistics.cshtml',
    );
    expect(view).toContain('id="txtSRM"');
    expect(view).toContain('placeholder="Họ tên/Số thẻ/Số hóa đơn"');
    const api = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/ReportManageController.cs',
    );
    expect(api).toContain('public string keyWork { get; set; }');
    expect(api).toContain('req.keyWork, req.yfbmCode, req.OrganizeId');
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/OutPatientPharmacy/fyDmnService.cs',
    );
    expect(svc).toContain('new SugarParameter("@srm", (keyWork ?? "").Trim())');
    const sql = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/TSQL/TSqlOutpatient.cs',
    );
    expect(sql).toContain(
      "AND (cf.xm LIKE '%'+@srm+'%' OR cf.CardNo LIKE '%'+@srm+'%' OR cf.Fph LIKE '%'+@srm+'%')",
    );
    expect(readApp('src/lib/pds-parity-allowlist.ts')).toContain(
      "{ path: '/api/ReportManage/GetDrugDeliveryList' },",
    );
  });

  it('dot1495 assert stale đã ghim literal mới (kssj/jssj trước ddzt, numeric null/Number)', () => {
    const t = readApp('tests/unit/dot1495-pds-purchaseapproval-ddzt.test.ts');
    expect(t).not.toContain("filters: [{ name: 'ddzt'");
    expect(t).toContain(
      "{ name: 'ddzt', label: 'Trạng thái duyệt', numeric: true, defaultValue: '1', options: [",
    );
    expect(t).not.toContain(
      "config.filters?.find((f) => f.name === k)?.numeric && v !== '' ? Number(v) : v,",
    );
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain(
      "f?.numeric\n                ? value === ''\n                  ? null\n                  : Number(value)",
    );
  });

  it('dot1648 assert ddlDJLX/ddlSHZT ghim DropDownList gốc; dot1588 numeric ghim literal mới', () => {
    const t1648 = readApp('tests/unit/dot1648-pds-residual.test.ts');
    expect(t1648).not.toContain("toContain('id=\"ddlDJLX\"')");
    expect(t1648).not.toContain("toContain('id=\"ddlSHZT\"')");
    const view = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/ReceiptQueryV2.cshtml',
    );
    for (const lit of [
      '@Html.DropDownList("ddlDJLX", EnumDanJuLX.yaopinruku.ToSomeDescSelectList(String.Join(",", djlxItemStrs)), "Tất cả", new { @class = "form-control" })',
      '@Html.DropDownList("ddlSHZT", EnumDjShzt.WaitingApprove.ToDescSelectList(), "Tất cả", new { @class = "form-control" })',
    ]) {
      expect(view, lit).toContain(lit);
      expect(t1648, lit).toContain(lit);
    }
    const t1588 = readApp('tests/unit/dot1588-pds-kiem-ke-pdid.test.ts');
    expect(t1588).not.toContain(
      "config.filters?.find((f) => f.name === k)?.numeric && v !== '' ? Number(v) : v",
    );
    expect(t1588).toContain('? null');
    expect(t1588).toContain(': Number(value)');
  });
});
