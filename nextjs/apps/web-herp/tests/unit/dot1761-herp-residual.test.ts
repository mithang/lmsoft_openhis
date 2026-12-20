import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  herpAckNestedSelectValue, herpRefreshedSelectValue,
} from '@/lib/herp-actions';
import { herpFallbackColumnKeys } from '@/lib/herp-grid-fallback';

/**
 * dot-1761 (xếp chồng dot-1758): Start/Cancel/EndInventory xong
 * Next chỉ tải lại lưới với search cũ — phiếu kiểm kê vừa bắt đầu
 * không vào select pdId (không chọn/lưu/kết thúc được nếu chưa
 * tải lại trang/đổi kho), phiếu vừa hủy vẫn đang chọn (hủy/kết
 * thúc lại phiếu ma). Gốc InventoryAction: Start prepend/chọn
 * option inventory.pdId/pdsj rồi trigger change + btn_search,
 * Cancel/End GetPdsj() nạp lại ddlRQ + btn_search. Nay opt-in
 * refreshSearchSelect nạp lại option pdId theo kho đang chọn,
 * chọn phiếu mới từ ack exact (inventory null khi treo phiếu thì
 * giữ phiếu hiện tại), phiếu đã biến mất thì chọn option đầu,
 * lưới tải trang 1 theo phiếu chọn lại. Payload/id giữ exact,
 * không case-fold. Không đụng productCode dot-1310, kho/tra-ve
 * DeliveryOfReturn, Shell nav het-han, HO71.
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
const readRepo = (rel: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', rel), 'utf8');
const views = read('src/components/HerpViews.tsx');
const page = read('src/components/KiemKeClient.tsx');
const kiemPage = read('src/app/kho/kiem-ke/page.tsx');

describe('dot-1761 Herp residual StartInventory refresh pdId', () => {
  it('ack inventory.pdId exact: số/chuỗi nhận, null treo phiếu/biến thể casing không nhận', () => {
    const ack = (inventory: unknown) => ({ result: { message: 'x', inventory } });
    expect(herpAckNestedSelectValue(ack({ pdId: 42, pdsj: '2026-12-20' }), 'inventory', 'pdId'))
      .toBe('42');
    expect(herpAckNestedSelectValue(ack({ pdId: '42' }), 'inventory', 'pdId')).toBe('42');
    expect(herpAckNestedSelectValue(ack({ pdId: 42, pdsj: '2026-12-20' }), 'inventory', 'pdsj'))
      .toBe('2026-12-20');
    // Treo phiếu chưa kết thúc: backend trả inventory null.
    expect(herpAckNestedSelectValue(ack(null), 'inventory', 'pdId')).toBeNull();
    expect(herpAckNestedSelectValue(ack({ pdId: null }), 'inventory', 'pdId')).toBeNull();
    expect(herpAckNestedSelectValue(ack({ pdId: '' }), 'inventory', 'pdId')).toBeNull();
    expect(herpAckNestedSelectValue(ack({ pdId: '  ' }), 'inventory', 'pdId')).toBeNull();
    expect(herpAckNestedSelectValue(ack({ pdId: true }), 'inventory', 'pdId')).toBeNull();
    // Khóa id exact, không case-fold biến thể thành id gửi đi.
    expect(herpAckNestedSelectValue(ack({ PDID: 42 }), 'inventory', 'pdId')).toBeNull();
    expect(herpAckNestedSelectValue({ result: { Inventory: { pdId: 42 } } }, 'inventory', 'pdId'))
      .toBeNull();
    expect(herpAckNestedSelectValue(null, 'inventory', 'pdId')).toBeNull();
    expect(herpAckNestedSelectValue({ result: 'ok' }, 'inventory', 'pdId')).toBeNull();
  });

  it('chọn lại sau nạp option: ack thắng, giữ hiện tại còn tồn tại, mất thì đầu danh sách', () => {
    const options = [
      { value: '9', label: 'mới nhất' },
      { value: '7', label: 'cũ hơn' },
    ];
    // Start: chọn phiếu mới kể cả khi danh sách chưa chứa (prepend gốc).
    expect(herpRefreshedSelectValue('7', options, '9')).toBe('9');
    expect(herpRefreshedSelectValue('7', options, '11')).toBe('11');
    expect(herpRefreshedSelectValue('', [], '11')).toBe('11');
    // Start treo phiếu (ack null) / End: giữ phiếu còn trong danh sách.
    expect(herpRefreshedSelectValue('7', options, null)).toBe('7');
    // Cancel phiếu đang chọn: biến mất -> option đầu còn lại.
    expect(herpRefreshedSelectValue('5', options, null)).toBe('9');
    expect(herpRefreshedSelectValue('', options, null)).toBe('9');
    expect(herpRefreshedSelectValue('5', [], null)).toBe('');
  });

  it('wiring: 3 nút kiem-ke khai refresh, HerpViews nạp lại + tải lưới theo phiếu mới; exact13', () => {
    // Merge 1320 (CONDITIONAL): refresh pdId nay là reloadDates trong
    // KiemKeClient — Start chọn phiếu mới từ ack, Cancel/End nạp lại
    // danh sách phiếu của kho đã chọn (tương đương refreshSearchSelect).
    expect(kiemPage).toContain('<KiemKeClient />');
    expect(page).toContain('reloadDates(newPdId, filters, theoLo, warehouseId)');
    expect(page).toContain("reloadDates('', filters, theoLo, warehouseId)");
    expect(page).toContain("bffGet('InventoryDates', wh ? { warehouseId: wh } : {})");
    expect(page).toContain("bffGet('CurrentUserKfList', {})");
    expect(views).toContain('refreshSearchSelect?: {');
    expect(views).toContain('herpAckNestedSelectValue(data, refresh.ackKey, refresh.ackValueKey)');
    expect(views).toContain('herpRefreshedSelectValue(');
    expect(views).toContain('await load(1, nextSearch);');
    // Không khai refresh: tải lại lưới search cũ như trước.
    expect(views).toContain('await load(page, search);');
    // Gốc: Start prepend/chọn phiếu mới, Cancel/End GetPdsj + search;
    // Herp.API Start trả inventory, treo phiếu thì null.
    const cshtml = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/StorageManage/Views/StockInventory/InventoryAction.cshtml',
    );
    expect(cshtml).toContain('ajaxresp.data.pdId');
    expect(cshtml.match(/GetPdsj\(\);/g)?.length).toBeGreaterThanOrEqual(3);
    const api = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/HerpController.Storage.cs',
    );
    expect(api).toContain('resp.data = new { message = "Thao tác thành công", inventory = result };');
    // Payload/id gửi đi giữ exact như cũ, không case-fold.
    expect(views).toContain("row ? fmt(row[src] ?? '') : ''");
    expect(views).toContain('setEditingId(String(r[idField] ?? \'\'));');
    // dot-1311 literal khóa + dot-1686 exact 13 nguyên.
    expect(views).toContain('visibleWhenEmptyField?: string');
    expect(views).toContain("crkmxId: 'ID chi tiết', fph: 'Số hóa đơn'");
    expect(herpFallbackColumnKeys([{
      name: 'n', a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1, h: 1,
      i: 1, j: 1, fph: 'HD', parentId: 'p',
      OrganizeId: 'o', entityJson: '{}', isLeaf: true,
    }])).toEqual([
      'name', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j',
      'fph', 'parentId',
    ]);
  });
});
