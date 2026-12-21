import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  HERP_READ_ACTIONS,
  HERP_WRITE_ACTIONS,
  mapHerpSelectOptions,
  sanitizeHerpPayload,
  wrapHerpParamPayload,
} from '@/lib/herp-actions';

/**
 * dot-1440 (xếp chồng dot-1431): ket-chuyen jzsj select + kiem-ke
 * autoCarryDown parity.
 * - ket-chuyen: jzsj ô text nhập tay 'yyyy-MM-dd HH:mm:ss'; gốc
 *   StockCarryOver/Index #lsjz bindSelect GetlsjzDateTime (id value,
 *   text text, value=text=jzsj đủ giây, mới nhất trước, rỗng thì
 *   placeholder ''/'Vui lòng chọn lịch sử kết chuyển'),
 *   getSearchPostData {jzsj, keyWork}; SelectCarryOverDetail lọc
 *   exact-match CONVERT(VARCHAR(19),jz.jzsj,120)=@jzsj (OR ''=@jzsj)
 *   nên nhập tay sai giây không khớp. Backend đã có CarryLsjzDate
 *   (bọc GetlsjzDateTime) + allowlist từ dot-1431 — dùng lại
 *   optionsAction, value datetime nguyên văn, tự chọn mốc đầu.
 * - kiem-ke: gốc InventoryAction checkbox #autoCarryDown checked sẵn
 *   + nhãn 'Tự động kết chuyển:'; F3 checked thì confirm 'Xác nhận tự
 *   động tạo kết chuyển?', gửi EndInventory {pdId: ddlRQ đã chọn,
 *   autoCarryDown: checked ? '1' : '0'}; InventoryPdRequest{pdId
 *   long, autoCarryDown string}, backend chỉ CarryOverProduct khi
 *   '1'.Equals(autoCarryDown). FE cũ cố định '=0' (không bao giờ tự
 *   kết chuyển như mặc định gốc) — thêm checkbox mặc định '1',
 *   excludeFromSearch (không gửi kèm InventoryQueryList), payload từ
 *   paramsFromSearch, confirm động đúng câu gốc khi '1'.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');

describe('dot-1440 Herp ket-chuyen jzsj select + kiem-ke autoCarryDown', () => {
  it('gốc ket-chuyen: #lsjz bindSelect GetlsjzDateTime value/text, exact-match jzsj', () => {
    const view = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/StorageManage/Views/StockCarryOver/Index.cshtml',
    );
    expect(view).toContain('<select id="lsjz" class="form-control"></select>');
    expect(view).toContain('Lịch sử kết chuyển:');
    expect(view).toContain('url: "/StorageManage/StockCarryOver/GetlsjzDateTime"');
    expect(view).toContain('id: "value"');
    expect(view).toContain('text: "text"');
    expect(view).toContain('return { jzsj: jzsj, keyWork: keyWork };');
    expect(view).toContain('placeholder="Tên vật tư/Phiên âm"');

    const dmn = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/DomainServices/StorageManage/KcKcjzDmnService.cs',
    );
    expect(dmn).toContain('AND (CONVERT(VARCHAR(19), jz.jzsj, 120)=@jzsj OR \'\'=@jzsj)');

    const repo = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Repository/StorageManage/KcKcjzRepo.cs',
    );
    expect(repo).toContain('value = q.ToString(Constants.DateTimeFormat)');
    expect(repo).toContain('.OrderByDescending(o => o.value)');
    expect(repo).toContain('text = "Vui lòng chọn lịch sử kết chuyển"');

    const ctl = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/HerpController.Storage.cs',
    );
    expect(ctl).toContain('[Route("CarryLsjzDate")]');
    expect(ctl).toContain('[Route("CarryOverDetail")]');
    expect(ctl).toContain('FirstNonEmpty(req.keyWork, req.keyWord)');
    expect(HERP_READ_ACTIONS.CarryLsjzDate).toBe('rows'); // dot-2124: List<SelectVo> spec, khong 'any' passthrough
    expect(HERP_READ_ACTIONS.CarryOverDetail).toBe('paged');

    const req = readRepo('Newtouch.HIS.Herp/Newtouch.Herp.API/Requests/HerpRequests.cs');
    const carry = req.slice(req.indexOf('class CarryOverDetailRequest'), req.indexOf('class CarryOverDetailRequest') + 300);
    expect(carry).toContain('public string jzsj { get; set; }');
    expect(carry).toContain('public string keyWork { get; set; }');
  });

  it('gốc kiem-ke: checkbox checked mặc định, payload 1/0, confirm khi checked', () => {
    const view = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/StorageManage/Views/StockInventory/InventoryAction.cshtml',
    );
    expect(view).toContain(
      '<input id="autoCarryDown" name="autoCarryDown" type="checkbox" checked="checked">',
    );
    expect(view).toContain('Tự động kết chuyển:');
    expect(view).toContain('if ($("#autoCarryDown").is(":checked")) {');
    expect(view).toContain('$.modalConfirm("Xác nhận tự động tạo kết chuyển?"');
    expect(view).toContain(
      'data: { pdId: $("#ddlRQ option:selected").val(), autoCarryDown: $("#autoCarryDown").is(":checked") ? "1" : "0" }',
    );

    const ctl = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/HerpController.Storage.cs',
    );
    expect(ctl).toContain('[Route("EndInventory")]');
    expect(ctl).toContain('if ("1".Equals(req.autoCarryDown))');
    expect(HERP_WRITE_ACTIONS.EndInventory).toBe('ack');

    const req = readRepo('Newtouch.HIS.Herp/Newtouch.Herp.API/Requests/HerpRequests.cs');
    const body = req.slice(req.indexOf('class InventoryPdRequest'), req.indexOf('class InventoryPdRequest') + 300);
    expect(body).toContain('public long pdId { get; set; }');
    expect(body).toContain('public string autoCarryDown { get; set; }');
  });

  it('map/sanitize: jzsj datetime nguyên văn qua BFF, rỗng bị bỏ, autoCarryDown giữ chuỗi', () => {
    // Mốc kết chuyển đủ giây giữ nguyên văn (không cắt yyyy-mm-dd).
    const opts = mapHerpSelectOptions(
      [
        { value: '2026-11-30 23:59:59', text: '2026-11-30 23:59:59' },
        { value: '2026-10-31 23:59:59', text: '2026-10-31 23:59:59' },
      ],
      'value',
      'text',
    );
    expect(opts[0]).toEqual({ value: '2026-11-30 23:59:59', label: '2026-11-30 23:59:59' });
    expect(opts[0].value).not.toBe('2026-11-30');
    // Chưa kết chuyển: placeholder '' backend giữ lại, không bịa mốc.
    expect(
      mapHerpSelectOptions([{ value: '', text: 'Vui lòng chọn lịch sử kết chuyển' }], 'value', 'text'),
    ).toEqual([{ value: '', label: 'Vui lòng chọn lịch sử kết chuyển' }]);

    // CarryOverDetail phẳng {jzsj,keyWork}: không bọc param, jzsj qua
    // sanitize nguyên văn; jzsj '' bị bỏ (backend null, lưới rỗng thật
    // như placeholder gốc không khớp mốc nào).
    const detail: Record<string, unknown> = { jzsj: opts[0].value, keyWork: 'gac', page: 1, rows: 20 };
    wrapHerpParamPayload('CarryOverDetail', detail);
    expect(sanitizeHerpPayload(detail)).toEqual({
      jzsj: '2026-11-30 23:59:59',
      keyWork: 'gac',
      page: 1,
      rows: 20,
    });
    expect(sanitizeHerpPayload({ jzsj: '', keyWork: '' })).toEqual({ keyWork: '' });

    // Payload EndInventory đúng InventoryPdRequest: pdId số,
    // autoCarryDown chuỗi '1'/'0' (backend "1".Equals, ép số là sai).
    expect(sanitizeHerpPayload({ pdId: 42, autoCarryDown: '1' })).toEqual({
      pdId: 42,
      autoCarryDown: '1',
    });
    expect(sanitizeHerpPayload({ pdId: 42, autoCarryDown: '0' })).toEqual({
      pdId: 42,
      autoCarryDown: '0',
    });
    // Nếu autoCarryDown lọt vào query InventoryQueryList, wrap dot-1429
    // không bọc nó (nằm phẳng thừa) — lý do phải excludeFromSearch.
    const query: Record<string, unknown> = { pdId: '42', autoCarryDown: '1' };
    wrapHerpParamPayload('InventoryQueryList', query);
    expect(query).toEqual({ autoCarryDown: '1', param: { pdId: 42 } });
  });

  it('trang ket-chuyen: select CarryLsjzDate tự chọn đầu, bỏ nhập tay', () => {
    const page = read('src/app/kho/ket-chuyen/page.tsx');
    expect(page).toContain(
      "{ name: 'jzsj', label: 'Lịch sử kết chuyển', type: 'select', optionsAction: 'CarryLsjzDate', optionsValueKey: 'value', optionsTextKey: 'text', optionsEmptyLabel: '— Chọn mốc kết chuyển —', optionsAutoSelectFirst: true }",
    );
    expect(page).toContain(
      "{ name: 'keyWork', label: 'Từ khóa', placeholder: 'Tên vật tư/Phiên âm' }",
    );
    expect(page).not.toContain("placeholder: 'yyyy-MM-dd HH:mm:ss'");
    expect(page).toContain("action: 'CarryOverDetail', columns: CARRY_OVER_COLUMNS");
    expect(page).toContain("{ label: 'Kết chuyển ngay', action: 'CarryOverProduct'");
  });

  it('trang kiem-ke: checkbox mặc định 1, EndInventory từ search, bỏ =0 cố định', () => {
    // Merge 1320 (CONDITIONAL): checkbox autoCarryDown + End/Cancel nay
    // ở KiemKeClient; mặc định checked, chuỗi '1'/'0', confirm khi checked.
    expect(read('src/app/kho/kiem-ke/page.tsx')).toContain('<KiemKeClient />');
    const page = read('src/components/KiemKeClient.tsx');
    expect(page).toContain('const [autoCarryDown, setAutoCarryDown] = useState(true);');
    expect(page).toContain('Tự động kết chuyển khi kết thúc');
    expect(page).toContain("cancelOrEnd('EndInventory')");
    expect(page).toContain("autoCarryDown: autoCarryDown ? '1' : '0'");
    expect(page).toContain('Hệ thống sẽ tự động kết chuyển kho sau khi kết thúc.');
    expect(page).not.toContain("autoCarryDown: '=0'");
    // autoCarryDown giữ chuỗi '1'/'0', không ép số.
    expect(page).not.toContain("numberParams: ['pdId', 'autoCarryDown']");
    expect(page).toContain("cancelOrEnd('CancelInventory')");
    expect(page).toContain("bffGet('InventoryDates', wh ? { warehouseId: wh } : {})");
  });

  it('HerpViews: excludeFromSearch không vào query lưới, confirm động theo search', () => {
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('excludeFromSearch?: boolean;');
    expect(views).toContain(
      '(config.searchFields ?? []).filter((f) => f.excludeFromSearch).map((f) => f.name)',
    );
    expect(views).toContain('if (v.trim() && !excludedFromSearch.has(k)) params[k] = v.trim();');
    expect(views).toContain(
      'confirmFromSearch?: { field: string; value: string; message: string };',
    );
    expect(views).toContain(
      "a.confirmFromSearch && (search[a.confirmFromSearch.field] ?? '').trim() === a.confirmFromSearch.value",
    );
    expect(views).toContain('if (confirmMessage && !window.confirm(confirmMessage)) return false;');
    // Checkbox search: checked khi checkedValue (mặc định '1' dot-1560),
    // bỏ chọn gửi uncheckedValue ('0').
    expect(views).toContain(
      "checked={(search[f.name] ?? f.defaultValue ?? '0') === (f.checkedValue ?? '1')}",
    );
    expect(views).toContain(
      // dot-1560: checkedValue opt-in (mxyx/ygq 'true'), mặc định vẫn '1'.
      "onChange={(e) => setSearch({ ...search, [f.name]: e.target.checked ? (f.checkedValue ?? '1') : (f.uncheckedValue ?? '0') })}",
    );
    // Guard paramsFromSearch dot-1429 giữ nguyên: '0'/'1' đều qua,
    // pdId trống vẫn chặn trước confirm/POST.
    expect(views).toContain('Vui lòng nhập ${label} trước khi thực hiện thao tác này');
  });
});
