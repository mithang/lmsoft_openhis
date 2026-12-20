import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  HERP_READ_ACTIONS, mapHerpSelectOptions, wrapHerpParamPayload,
} from '@/lib/herp-actions';
import { LOSS_PROFIT_COLUMNS, LOSS_SYBZ_LABELS } from '@/lib/kho-grid';

/**
 * dot-1540 (xếp chồng dot-1530): residual chắc chắn web-herp —
 * (1) ack btn_accept đúng câu form gốc 'Nghiệm thu thành công'
 * (Delivery/Bill/BillPayForm modalMsg) thay ack chung;
 * (2) warehouseId nhập GUID tay -> select CurrentUserKfList
 * kfId/kfName như ddlkfbm gốc (endpoint+allowlist có sẵn), tự chọn
 * kho đầu = kho hiện tại gốc, đổi kho nạp lại pdId/mốc kết chuyển
 * phụ thuộc, Start/Cancel/End kiểm kê gửi kho đã chọn;
 * (3) lai-lo: param LossAndProditSearchDTO lồng qua BFF + search/cột
 * đúng QueryProfitAndLoss gốc (trang cũ kssj/jssj phẳng, lưới rỗng,
 * cột tự suy lộ productId + sybz thô). Không fake write mới.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');

const KF_SELECTOR =
  "name: 'warehouseId', label: 'Kho', type: 'select', optionsAction: 'CurrentUserKfList', optionsValueKey: 'kfId', optionsTextKey: 'kfName'";

describe('dot-1540 Herp residual ack/kfList/lai-lo', () => {
  it('ack nghiệm thu đúng form gốc, successMessage opt-in thắng ack backend', () => {
    for (const form of ['DeliveryForm', 'BillForm', 'BillPayForm']) {
      const src = readRepo(
        `Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/PurchaseManage/Views/Purchase/${form}.cshtml`,
      );
      expect(src).toContain("$.modalMsg('Nghiệm thu thành công', 'success')");
    }
    for (const page of ['giao-hang', 'hoa-don', 'thanh-toan']) {
      expect(read(`src/app/mua-hang/${page}/page.tsx`)).toContain(
        "successMessage: 'Nghiệm thu thành công'",
      );
    }
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('successMessage?: string');
    expect(views).toContain('if (successMessage) return successMessage;');
    expect(views).toContain('ackMessage(data, a.successMessage)');
    // Form lưu thường giữ ack cũ (số phiếu toolbar đọc không bị nuốt).
    expect(views).toContain('setNotice(ackMessage(data));');
  });

  it('kfList selector 6 chỗ, endpoint sẵn, map kfId/kfName nguyên văn', () => {
    expect(HERP_READ_ACTIONS.CurrentUserKfList).toBe('rows');
    expect(HERP_READ_ACTIONS.LossReasonList).toBe('rows');
    // Backend: CurrentUserKfList trả Constants.CurrentKf.kfList
    // {kfId,kfName,kfLeve}; warehouseId envelope đặt kho hiện tại,
    // trống -> kho đầu tiên của user.
    const ctl = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/HerpController.Storage.cs',
    );
    expect(ctl).toContain('resp.data = Constants.CurrentKf.kfList');
    const base = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/HerpController.cs',
    );
    expect(base).toContain('kfList.FirstOrDefault()?.kfId');
    const orig = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/ProductManage/Views/PriceAdjustment/PriceAdjustmentProfitAndLossQuery.cshtml',
    );
    expect(orig).toContain('id: "kfId"');
    expect(orig).toContain('text: "kfName"');
    expect(mapHerpSelectOptions(
      [{ kfId: 'K1', kfName: 'Kho dược', kfLeve: 1 }, { kfId: 'K2', kfName: 'Kho VT' }],
      'kfId', 'kfName',
    )).toEqual([
      { value: 'K1', label: 'Kho dược' },
      { value: 'K2', label: 'Kho VT' },
    ]);
    // Merge 1320 (CONDITIONAL): kiem-ke chuyển KiemKeClient (khóa riêng
    // dưới), 5 trang HerpGridView còn lại giữ KF_SELECTOR nguyên văn.
    for (const page of [
      'src/app/kho/het-han/page.tsx',
      'src/app/kho/thong-ke/page.tsx', 'src/app/kho/ton-kho/page.tsx',
      'src/app/lai-lo/page.tsx', 'src/app/page.tsx',
    ]) {
      const src = read(page);
      expect(src, page).toContain(KF_SELECTOR);
      expect(src, page).toContain('optionsAutoSelectFirst: true');
      expect(src, page).not.toContain("{ name: 'warehouseId', label: 'Mã kho' }");
    }
  });

  it('đổi kho nạp lại option phụ thuộc + kiểm kê gửi kho đã chọn', () => {
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('optionsDependsOn?: string');
    expect(views).toContain('reloadDependentOptions');
    // optionsActionByParentValue/optionsDependsParam (dot-1686+):
    // action theo giá trị cha, param cha đổi tên được.
    expect(views).toContain('await bffGet(action, f.optionsActionByParentValue');
    expect(views).toContain(': { [f.optionsDependsParam ?? changedName]: changedValue })');
    expect(views).toContain('paramsFromSearchOptional?:');
    // Merge 1320 (CONDITIONAL): chọn kho port vào KiemKeClient —
    // CurrentUserKfList kfId/kfName, tự chọn kho đầu, đổi kho nạp lại
    // InventoryDates theo warehouseId, Start/Cancel/End gửi warehouseId.
    expect(read('src/app/kho/kiem-ke/page.tsx')).toContain('<KiemKeClient />');
    const kiem = read('src/components/KiemKeClient.tsx');
    expect(kiem).toContain("bffGet('CurrentUserKfList', {})");
    expect(kiem).toContain('kfId: identityText(r.kfId');
    expect(kiem).toContain('kfName: identityText(r.kfName');
    expect(kiem).toContain('kfList[0]?.kfId');
    expect(kiem).toContain("bffGet('InventoryDates', wh ? { warehouseId: wh } : {})");
    expect(kiem).toContain("reloadDates('', filters, theoLo, e.target.value)");
    expect(kiem).toContain("bffPost('StartInventory', warehouseId ? { warehouseId } : {})");
    expect(kiem).toContain('if (warehouseId) payload.warehouseId = warehouseId;');
    const thong = read('src/app/kho/thong-ke/page.tsx');
    expect(thong.match(/optionsDependsOn: 'warehouseId'/g)).toHaveLength(2);
  });

  it('lai-lo BFF bọc param DTO gốc, endTime gồm cả ngày kết thúc', () => {
    const payload: Record<string, unknown> = {
      warehouseId: 'K1', startTime: '2026-12-01', endTime: '2026-12-20',
      syyy: 'YY1', inputCode: 'gac', sybz: '-1', page: 1, rows: 20,
    };
    wrapHerpParamPayload('LossProfitList', payload);
    expect(payload).toEqual({
      warehouseId: 'K1', page: 1, rows: 20,
      param: {
        startTime: '2026-12-01', endTime: '2026-12-20T23:59:59',
        syyy: 'YY1', inputCode: 'gac', sybz: '-1',
      },
    });
    // Tên phẳng cũ không thuộc DTO: không bọc bịa.
    const legacy: Record<string, unknown> = { kssj: '2026-12-01', jssj: '2026-12-20' };
    wrapHerpParamPayload('LossProfitList', legacy);
    expect(legacy).toEqual({ kssj: '2026-12-01', jssj: '2026-12-20' });
    const dto = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Domain/DTO/InputDto/LossAndProditSearchDTO.cs',
    );
    for (const k of ['startTime', 'endTime', 'syyy', 'inputCode', 'sybz']) {
      expect(dto).toContain(`public `);
      expect(dto).toContain(` ${k} `);
    }
  });

  it('lai-lo search/cột đúng QueryProfitAndLoss gốc, không GUID/enum thô', () => {
    const orig = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/StorageManage/Views/ProfitAndLoss/QueryProfitAndLoss.cshtml',
    );
    expect(orig).toContain(
      'return { startTime: startTime, endTime: endTime, syyy: syyy, inputCode: inputCode, sybz: syqk };',
    );
    expect(orig).toContain('cellvalue === "1" ? "Báo thừa" : "Báo hỏng"');
    expect(orig).toContain("{ label: 'productId', name: 'productId', hidden: true }");
    const lai = read('src/app/lai-lo/page.tsx');
    expect(lai).toContain('columns: LOSS_PROFIT_COLUMNS');
    expect(lai).toContain("name: 'sybz'");
    expect(lai).toContain("defaultValue: '-1', optionsNoEmpty: true");
    expect(lai).toContain("name: 'inputCode'");
    expect(lai).toContain("name: 'startTime'");
    expect(lai).toContain("name: 'endTime'");
    expect(lai).toContain(
      "optionsAction: 'LossReasonList', optionsValueKey: 'Id', optionsTextKey: 'syyy'",
    );
    expect(lai).not.toContain("name: 'kssj'");
    expect(LOSS_SYBZ_LABELS).toEqual({ '1': 'Báo thừa', '0': 'Báo hỏng' });
    expect(LOSS_PROFIT_COLUMNS.map((c) => c.key)).toEqual([
      'sybz', 'syyy', 'djh', 'wzmc', 'syslStr', 'jj', 'lsj', 'ljze',
      'Bgsj', 'lb', 'gg', 'cd', 'Ph', 'Yxq', 'Zrr',
    ]);
    expect(LOSS_PROFIT_COLUMNS[0].format).toBe(LOSS_SYBZ_LABELS);
  });
});
