import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sanitizeParityParams } from '@/lib/pds-parity';
import { findParityEndpoint } from '@/lib/pds-parity-allowlist';
import { toSelectOptions } from '@/lib/yfbm-options';

/**
 * dot-1588: panel danh sách kiem-ke luôn trống vì thiếu pdId (residual
 * dot-1580 ghi riêng). Gốc StockInventory/StockInventoryV2: GetPDSJ()
 * nạp ddlRQ từ GetPDDateDropdownList (option data-pdId, text pdsj),
 * đợt đầu được chọn mặc định rồi Search() gửi
 * { pdsj, pdId, srm, ypzt, yplb, kcxs } (yplb ẩn ở V2, gửi '').
 * API SelectInventoryInfoList: pdId trống -> rows null, không gọi
 * service; kho lấy Constants.CurrentYfbm phía server, không đọc
 * yfbmCode của request. Panel cũ chỉ có filter yfbmCode chết +
 * srm (dot-1580) nên không bao giờ có dòng.
 * Fix: filter pdId động (GetPDDateDropdownList, idField pdId,
 * textField pdsj, defaultFirstOption như ddlRQ) + ypzt/kcxs đúng
 * options/mặc định -1 của gốc (kcxs numeric vì API khai int?);
 * bỏ filter yfbmCode chết của panel danh sách (2 panel Bắt đầu/Kết
 * thúc vẫn giữ field kho). ParityPanel thêm emptyOptionsLabel để
 * đợt kiểm kê rỗng không báo sai 'Chưa có kho được gán'.
 */
const readApp = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '../../../', rel), 'utf8');

describe('dot-1588 PDS kiem-ke gửi pdId/ypzt/kcxs theo gốc', () => {
  it('panel danh sách khai pdId động + ypzt/kcxs, bỏ yfbmCode chết', () => {
    const src = readApp('src/app/kiem-ke/page.tsx');
    const panel = src.slice(
      src.indexOf("listEndpoint: '/api/PharmacyDrugStorage/SelectInventoryInfoList'"),
      src.indexOf('<StockActionPanel'),
    );
    expect(panel).toContain(
      "{ name: 'pdId', label: 'Ngày kiểm kê', optionsEndpoint: '/api/PharmacyDrugStorage/GetPDDateDropdownList', idField: 'pdId', textField: 'pdsj', defaultFirstOption: true, emptyOptionsLabel: 'Chưa có đợt kiểm kê' }",
    );
    expect(panel).toContain("{ name: 'ypzt', label: 'Trạng thái thuốc', defaultValue: '-1'");
    expect(panel).toContain("{ value: '-1', label: 'Tất cả' }, { value: '1', label: 'Bật' }, { value: '0', label: 'Ngừng dùng' }");
    expect(panel).toContain("{ name: 'kcxs', label: 'Hiển thị tồn kho', numeric: true, defaultValue: '-1'");
    for (const opt of [
      "{ value: '0', label: 'Hiển thị tồn kho bằng 0' }",
      "{ value: '1', label: 'Không hiển thị số lượng lý thuyết bằng 0' }",
      "{ value: '2', label: 'Không hiển thị số lượng thực tế bằng 0' }",
      "{ value: '4', label: 'Không hiển thị khi cả hai đều bằng 0' }",
    ]) {
      expect(panel).toContain(opt);
    }
    expect(panel).not.toContain("{ name: 'yfbmCode'");
    expect(panel).toContain("searchPlaceholder: 'Phiên âm/Tên thuốc', searchParam: 'srm'");
    // 2 panel ghi Bắt đầu/Kết thúc vẫn giữ field kho động như cũ.
    expect(src.match(/\.\.\.YFBM_OPTIONS/g)).toHaveLength(2);
  });

  it('bằng chứng gốc: ddlRQ/GetPDDateDropdownList + postData pdId/ypzt/kcxs', () => {
    for (const view of [
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/StockInventory.cshtml',
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/StockInventoryV2.cshtml',
    ]) {
      const src = readRepo(view);
      expect(src, view).toContain('<select id="ddlRQ"');
      expect(src, view).toContain('url: "/PharmacyDrugStorage/GetPDDateDropdownList"');
      expect(src, view).toContain("attr('data-pdId')");
      expect(src, view).toContain('pdId: pdId');
      expect(src, view).toContain('ypzt: ypzt');
      expect(src, view).toContain('kcxs: kcxs');
      expect(src, view).toContain('<option value="-1">Tất cả</option>');
      expect(src, view).toContain('<option value="1">Bật</option>');
      expect(src, view).toContain('<option value="0">Ngừng dùng</option>');
    }
    const v2 = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Web/Views/PharmacyDrugStorage/StockInventoryV2.cshtml',
    );
    expect(v2).toContain('<option value="4">Không hiển thị khi cả hai đều bằng 0</option>');
    // yplb ẩn ở V2 và gửi '' — không thêm filter loại thuốc hiển thị.
    expect(v2).toContain('yplb: ""');
  });

  it('backend: pdId trống -> rows null; đọc req.pdId/ypzt/kcxs; kho CurrentYfbm', () => {
    const api = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyDrugStorageController.cs',
    );
    expect(api).toContain('[HttpPost("GetPDDateDropdownList")]');
    expect(api).toContain('resp.data = _pharmacyDrugStorageApp.GetPdDateDropdownList();');
    expect(api).toContain('string.IsNullOrWhiteSpace(req.pdId)');
    expect(api).toContain(
      'SelectInventoryInfoList(p, req.pdId, req.pdsj, req.srm, req.ypzt, req.yplb, req.kcxs ?? -1)',
    );
    expect(api).toContain('public int? kcxs { get; set; }');
    const svc = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/PharmacyDrugStorage/PharmacyDrugStorageDmnService.cs',
    );
    expect(svc).toContain('WHERE pdxx.pdId=@pdId AND pdxx.OrganizeId=@OrganizeId AND pdxx.yfbmCode=@yfbmCode');
    expect(svc).toContain('new SugarParameter("@yfbmCode", Constants.CurrentYfbm.yfbmCode)');
    const vo = readRepo(
      'Newtouch.HIS.PDS/Newtouch.PDS.Infrastructure/ValueObjects/PharmacyDrugStorage/InventoryDateDropDownVO.cs',
    );
    expect(vo).toContain('public string pdId { get; set; }');
    expect(vo).toContain('public string pdsj { get; set; }');
  });

  it('allowlist đọc + BFF không chặn pdId/ypzt/kcxs; options pdId/pdsj chuẩn hóa', () => {
    expect(findParityEndpoint('/api/PharmacyDrugStorage/GetPDDateDropdownList')).toEqual({
      path: '/api/PharmacyDrugStorage/GetPDDateDropdownList',
    });
    expect(sanitizeParityParams({ pdId: 'PD1', ypzt: '-1', kcxs: -1, srm: 'para' })).toEqual({
      pdId: 'PD1',
      ypzt: '-1',
      kcxs: -1,
      srm: 'para',
    });
    expect(
      toSelectOptions(
        [
          { pdId: 'PD2', pdsj: '2026-12-20 01:00:00=> ' },
          { pdId: 'PD1', pdsj: '2026-12-19 01:00:00=>2026-12-19 02:00:00' },
          { pdId: '', pdsj: 'rỗng' },
        ],
        'pdId',
        'pdsj',
      ),
    ).toEqual([
      { value: 'PD2', label: '2026-12-20 01:00:00=>' },
      { value: 'PD1', label: '2026-12-19 01:00:00=>2026-12-19 02:00:00' },
    ]);
  });

  it('ParityPanel: emptyOptionsLabel riêng, mặc định kho giữ nguyên', () => {
    const panel = readApp('src/components/ParityPanel.tsx');
    expect(panel).toContain('emptyOptionsLabel?: string;');
    expect(panel).toContain("(f.emptyOptionsLabel ?? 'Chưa có kho được gán')");
    // Filter numeric (kcxs) gửi số như ddzt dot-1495. dot-1653: ghim
    // literal numeric mới sau dot-1630/1648 (rỗng gửi null, có giá
    // trị gửi Number; assert chuỗi numeric cũ stale, không nới).
    expect(panel).toContain("f?.numeric\n                ? value === ''\n                  ? null\n                  : Number(value)");
  });
});
