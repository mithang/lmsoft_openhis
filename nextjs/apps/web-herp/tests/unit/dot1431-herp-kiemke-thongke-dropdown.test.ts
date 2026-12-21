import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  HERP_READ_ACTIONS,
  mapHerpSelectOptions,
  wrapHerpParamPayload,
} from '@/lib/herp-actions';

/**
 * dot-1431 (xếp chồng dot-1429): dropdown mốc kiểm kê/kết chuyển thay
 * nhập tay.
 * - kiem-ke residual dot-1429: pdId ô number nhập tay; gốc ddlRQ
 *   bindSelect GetPdsj (id pdId, text pdsj). Backend đã có sẵn
 *   InventoryDates (Herp.API bọc GetPdSj(currentKf, OrganizeId) ->
 *   List<VInventoryDateDropDownEntity>{pdId long,pdsj}, mới nhất
 *   trước) + allowlist đọc — chỉ wire FE/BFF, không sửa backend.
 * - thong-ke residual dot-1429: ksjzsj/jsjzsj ô date yyyy-mm-dd;
 *   gốc ddlKSSJ/ddlJSSJ bindSelect GetlsjzDateTime/GetJzJssjDateTime
 *   (id value, text text), value = jzsj 'yyyy-MM-dd HH:mm:ss'.
 *   GetPsiStatistics qc/qm exact-match CONVERT(VARCHAR(19),jzsj,120)
 *   =@kssj/@jssj nên ngày trần không khớp mốc nào; jsjzsj rỗng
 *   ('Hiện tại' backend chèn đầu CarryJzJssjDate) qm lấy tồn hiện
 *   tại. Backend đã có CarryLsjzDate/CarryJzJssjDate + allowlist.
 * Sửa: HerpField.optionsAction opt-in (nạp BFF GET, map value nguyên
 * văn, tự chọn option đầu như ddl gốc + tải lại lưới, lỗi hiện thông
 * báo tiếng Việt riêng không vỡ trang), guard ksjzsj<jsjzsj như
 * btn_search gốc; giữ contract dot-1429 (wrap param, Cancel/End
 * paramsFromSearch chặn trống).
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');

describe('dot-1431 Herp dropdown mốc kiểm kê/kết chuyển', () => {
  it('backend có sẵn endpoint mốc + allowlist đọc, không cần sửa backend', () => {
    const ctl = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/HerpController.Storage.cs',
    );
    expect(ctl).toContain('[Route("InventoryDates")]');
    expect(ctl).toContain('_stockInventoryDmnService.GetPdSj(');
    expect(ctl).toContain('[Route("CarryLsjzDate")]');
    expect(ctl).toContain('[Route("CarryJzJssjDate")]');
    expect(ctl).toContain('_kcKcjzRepo.GetlsjzDateTime(CurrentKfId(), Org(req))');
    // jsjzsj '' = 'Hiện tại' do backend chèn, FE không tự bịa.
    expect(ctl).toContain('list.Insert(0, new SelectVo { value = "", text = "Hiện tại" });');
    expect(HERP_READ_ACTIONS.InventoryDates).toBe('rows'); // dot-2124: List<VInventoryDateDropDownEntity> spec
    expect(HERP_READ_ACTIONS.CarryLsjzDate).toBe('rows'); // dot-2124: List<SelectVo> spec, khong 'any' passthrough
    expect(HERP_READ_ACTIONS.CarryJzJssjDate).toBe('rows'); // dot-2124

    const repo = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Repository/StorageManage/KcKcjzRepo.cs',
    );
    expect(repo).toContain('value = q.ToString(Constants.DateTimeFormat)');
    expect(repo).toContain('text = q.ToString(Constants.DateTimeFormat)');
    expect(repo).toContain('text = "Vui lòng chọn lịch sử kết chuyển"');
    const constants = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Constants.cs',
    );
    expect(constants).toContain('public const string DateTimeFormat = "yyyy-MM-dd HH:mm:ss";');

    // qc/qm exact-match datetime: ô date yyyy-mm-dd cũ không khớp.
    const psiSvc = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/DomainServices/StorageManage/KcKcjzDmnService.cs',
    );
    expect(psiSvc).toContain('CONVERT(VARCHAR(19),jz.jzsj,120)=@kssj');
    expect(psiSvc).toContain('CONVERT(VARCHAR(19), jz2.jzsj, 120) = @jssj');
    expect(psiSvc).toContain('if (string.IsNullOrWhiteSpace(searchParam.jsjzsj))');
  });

  it('gốc .NET: ddlRQ pdId/pdsj, ddlKSSJ/ddlJSSJ value/text, guard btn_search', () => {
    const query = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/StorageManage/Views/StockInventory/InventoryQuery.cshtml',
    );
    expect(query).toContain('url: "/StorageManage/StockInventory/GetPdsj"');
    expect(query).toContain('id: "pdId"');
    expect(query).toContain('text: "pdsj"');
    const psi = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/StorageManage/Views/PSIStatistics/Index.cshtml',
    );
    expect(psi).toContain('url: "/StorageManage/StockCarryOver/GetlsjzDateTime"');
    expect(psi).toContain('url: "/StorageManage/StockCarryOver/GetJzJssjDateTime"');
    expect(psi).toContain('id: "value"');
    expect(psi).toContain('text: "text"');
    expect(psi).toContain(
      'if ($("#ddlKSSJ").val() >= $("#ddlJSSJ").val() && $("#ddlJSSJ").val() !== "")',
    );
    expect(psi).toContain('Thời gian kết thúc kết chuyển phải lớn hơn kỳ sổ bắt đầu');
  });

  it('map options: value nguyên văn exact, giữ rỗng Hiện tại, dedupe, không bịa', () => {
    // Kiểm kê: pdId long -> chuỗi option, pdsj làm nhãn, thứ tự giữ nguyên.
    expect(
      mapHerpSelectOptions(
        [
          { pdId: 42, pdsj: '2026-12-19 08:00:00=> ' },
          { pdId: 41, pdsj: '2026-12-18 08:00:00=>2026-12-18 17:00:00' },
        ],
        'pdId',
        'pdsj',
      ),
    ).toEqual([
      { value: '42', label: '2026-12-19 08:00:00=> ' },
      { value: '41', label: '2026-12-18 08:00:00=>2026-12-18 17:00:00' },
    ]);
    // Kết chuyển: datetime đủ giây giữ nguyên văn (không cắt yyyy-mm-dd).
    const carry = mapHerpSelectOptions(
      [{ value: '2026-11-30 23:59:59', text: '2026-11-30 23:59:59' }],
      'value',
      'text',
    );
    expect(carry).toEqual([{ value: '2026-11-30 23:59:59', label: '2026-11-30 23:59:59' }]);
    expect(carry[0].value).not.toBe('2026-11-30');
    // CarryJzJssjDate khi chưa kết chuyển: ''/'Hiện tại' chèn trước
    // placeholder '' của repo -> dedupe giữ 'Hiện tại' đầu tiên.
    expect(
      mapHerpSelectOptions(
        [
          { value: '', text: 'Hiện tại' },
          { value: '', text: 'Vui lòng chọn lịch sử kết chuyển' },
        ],
        'value',
        'text',
      ),
    ).toEqual([{ value: '', label: 'Hiện tại' }]);
    // Rác/thiếu khóa/null bị bỏ; không phải mảng -> rỗng thật.
    expect(
      mapHerpSelectOptions(
        [{ pdId: null, pdsj: 'x' }, { pdsj: 'thiếu pdId' }, 'rác', null, { pdId: 7 }],
        'pdId',
        'pdsj',
      ),
    ).toEqual([{ value: '7', label: '7' }]);
    expect(mapHerpSelectOptions(null, 'pdId', 'pdsj')).toEqual([]);
    expect(mapHerpSelectOptions({ rows: [] }, 'value', 'text')).toEqual([]);
  });

  it('value đã chọn qua wrap dot-1429: pdId số, ksjzsj/jsjzsj datetime exact', () => {
    const kiem: Record<string, unknown> = { warehouseId: 'K1', pdId: '42', keyWord: 'gac' };
    wrapHerpParamPayload('InventoryQueryList', kiem);
    expect(kiem).toEqual({
      warehouseId: 'K1',
      param: { pdId: 42, keyWord: 'gac' },
    });
    const thong: Record<string, unknown> = {
      ksjzsj: '2026-10-31 23:59:59',
      jsjzsj: '2026-11-30 23:59:59',
      srm: 'gac',
    };
    wrapHerpParamPayload('PsiStatistics', thong);
    expect(thong).toEqual({
      param: {
        ksjzsj: '2026-10-31 23:59:59',
        jsjzsj: '2026-11-30 23:59:59',
        srm: 'gac',
      },
    });
    // jsjzsj '' ('Hiện tại'): bỏ khỏi param -> DTO null -> qm tồn hiện tại.
    const now: Record<string, unknown> = { ksjzsj: '2026-11-30 23:59:59', jsjzsj: '' };
    wrapHerpParamPayload('PsiStatistics', now);
    expect(now).toEqual({ param: { ksjzsj: '2026-11-30 23:59:59' } });
  });

  it('trang wire select thật, bỏ nhập tay, giữ Cancel/End + guard', () => {
    // Merge 1320 (CONDITIONAL): select pdId/InventoryDates + Cancel/End
    // nay ở KiemKeClient (theirs) + port chọn kho; khóa chuỗi tương đương.
    expect(read('src/app/kho/kiem-ke/page.tsx')).toContain('<KiemKeClient />');
    const kiem = read('src/components/KiemKeClient.tsx');
    expect(kiem).toContain("bffGet('InventoryDates', wh ? { warehouseId: wh } : {})");
    expect(kiem).toContain('Ngày kiểm kê');
    expect(kiem).toContain('String(list[0].pdId)');
    expect(kiem).not.toContain("name: 'pdId', label: 'Mã phiếu kiểm kê', type: 'number'");
    expect(kiem).not.toContain("{ label: 'Ngày kiểm kê', action: 'InventoryDates' }");
    expect(kiem).toContain("cancelOrEnd('CancelInventory')");
    expect(kiem).toContain('pdId: Number(pdId)');
    // dot-1440: autoCarryDown mặc định checked, gửi chuỗi '1'/'0'.
    expect(kiem).toContain("autoCarryDown: autoCarryDown ? '1' : '0'");
    expect(kiem).not.toContain("autoCarryDown: '=0'");

    const thong = read('src/app/kho/thong-ke/page.tsx');
    expect(thong).toContain(
      "{ name: 'ksjzsj', label: 'Thời gian bắt đầu', type: 'select', optionsAction: 'CarryLsjzDate', optionsValueKey: 'value', optionsTextKey: 'text'",
    );
    expect(thong).toContain(
      "{ name: 'jsjzsj', label: 'Thời gian kết thúc', type: 'select', optionsAction: 'CarryJzJssjDate', optionsValueKey: 'value', optionsTextKey: 'text', optionsEmptyLabel: 'Hiện tại', optionsDependsOn: 'warehouseId' }",
    );
    expect(thong).not.toContain("type: 'date'");
    expect(thong).toContain(
      "searchRangeGuard: { startField: 'ksjzsj', endField: 'jsjzsj', message: 'Thời gian kết thúc kết chuyển phải lớn hơn kỳ sổ bắt đầu' }",
    );
  });

  it('HerpViews: nạp BFF, tự chọn đầu, lỗi tiếng Việt, guard, không trùng option rỗng', () => {
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('optionsAction?: string;');
    expect(views).toContain('await bffGet(f.optionsAction as string, {})');
    expect(views).toContain('mapHerpSelectOptions(');
    expect(views).toContain('Promise.allSettled(');
    expect(views).toContain(
      'Không tải được danh sách ${failedLabels.join(\', \')} từ hệ thống gốc, vui lòng thử lại sau',
    );
    expect(views).toContain('{optionsError ? (');
    // Tự chọn option đầu khác rỗng khi ô trống + tải lại lưới đã merge.
    expect(views).toContain("if (first && first.value !== '' && !(searchRef.current[f.name] ?? '').trim())");
    expect(views).toContain('void load(1, merged);');
    // Load đầu hoãn khi có auto-select, tránh load trống ghi đè có mốc.
    expect(views).toContain(
      'if ((config.searchFields ?? []).some((f) => f.optionsAction && f.optionsAutoSelectFirst)) return;',
    );
    // Backend đã có option '' thì không thêm option rỗng thứ hai.
    expect(views).toContain("(dynamicOptions[f.name] ?? f.options ?? []).some((o) => o.value === '')");
    // Guard khoảng mốc như btn_search gốc, qua nút Tìm kiếm + Enter.
    expect(views).toContain("if (end !== '' && start >= end) {");
    expect(views).toContain('onClick={submitSearch}');
    // Chặn trống Cancel/End dot-1429 giữ nguyên.
    expect(views).toContain('Vui lòng nhập ${label} trước khi thực hiện thao tác này');
  });
});
