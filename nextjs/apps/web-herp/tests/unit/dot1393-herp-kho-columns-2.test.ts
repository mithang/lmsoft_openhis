import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ChungTuColumn } from '@/lib/chung-tu';
import {
  APPLY_BILL_COLUMNS,
  APPLY_BILL_DETAIL_COLUMNS,
  APPLY_PROCESS_LABELS,
  APPLY_TYPE_LABELS,
  CARRY_OVER_COLUMNS,
  EXPIRED_STORAGE_COLUMNS,
  INVENTORY_COLUMNS,
  PSI_STATISTICS_COLUMNS,
  WAREHOUSE_STORAGE_COLUMNS,
  WAREHOUSE_STORAGE_DETAIL_COLUMNS,
} from '@/lib/kho-grid';
import { RETURNED_COLUMNS, RETURNED_DETAIL_COLUMNS } from '@/lib/mua-hang';

/**
 * dot-1393 (xếp chồng dot-1389): cột tường minh kho cap-phat/het-han/
 * ket-chuyen/kiem-ke/thong-ke/ton-kho/tra-ve thay auto-grid tối đa 8
 * cột. Key đối chiếu action -> service/SQL -> VO, thứ tự/nhãn/hidden/
 * formatter theo colModel gốc ApplyBill/Query, ExpiredStorageQuery,
 * StockCarryOver/Index, StockInventory/InventoryQuery (gridKCInfo),
 * PSIStatistics/Index, WarehouseStorageQuery; tra-ve cùng
 * ReturnedGrid/ReturnedDetailById với mua-hang/tra-hang nên tái dùng
 * RETURNED_COLUMNS dot-1370. Không đổi action/filter/idField/payload.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const keys = (cols: ChungTuColumn[]) => cols.map((c) => c.key);

const VO_DIR =
  'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Domain/Entity/VEntity';
function voProps(file: string): string[] {
  const src = readRepo(`${VO_DIR}/${file}`);
  return [...src.matchAll(/public [\w?<>]+ (\w+) \{ get; set; \}/g)].map(
    (m) => m[1],
  );
}

const SETS: [string, ChungTuColumn[], string][] = [
  ['cap-phat', APPLY_BILL_COLUMNS, 'V_ApplyBillInfoEntity.cs'],
  ['cap-phat-detail', APPLY_BILL_DETAIL_COLUMNS, 'V_ApplyBillDetailEntity.cs'],
  ['het-han', EXPIRED_STORAGE_COLUMNS, 'V_ProductStorageDetailEntity.cs'],
  ['ket-chuyen', CARRY_OVER_COLUMNS, 'V_CarryOverDetailEntity.cs'],
  ['kiem-ke', INVENTORY_COLUMNS, 'V_InventoryInfoEntity.cs'],
  ['thong-ke', PSI_STATISTICS_COLUMNS, 'V_PsiStatisticsEntity.cs'],
  ['ton-kho', WAREHOUSE_STORAGE_COLUMNS, 'V_ProductStorageEntity.cs'],
  ['ton-kho-detail', WAREHOUSE_STORAGE_DETAIL_COLUMNS, 'V_ProductStorageDetailEntity.cs'],
];

describe('dot-1393 Herp kho columns tranche 2', () => {
  it('key đúng thứ tự colModel gốc, không trùng, nhãn tiếng Việt', () => {
    expect(keys(APPLY_BILL_COLUMNS)).toEqual([
      'applyProcess', 'applyType', 'sldh', 'ckbmmc', 'rkbmmc', 'rkksmc',
      'CreateTime', 'CreatorName',
    ]);
    expect(keys(APPLY_BILL_DETAIL_COLUMNS)).toEqual([
      'lbmc', 'wzmc', 'slStr', 'yfslStr', 'gg', 'brand', 'sccj',
    ]);
    expect(keys(EXPIRED_STORAGE_COLUMNS)).toEqual([
      'wzmc', 'gg', 'yxq', 'ph', 'pc', 'bmkcslStr', 'bmjjdjdw', 'jjze',
      'lb', 'brand', 'sccj',
    ]);
    expect(keys(CARRY_OVER_COLUMNS)).toEqual([
      'wzmc', 'gg', 'jzsl', 'pc', 'ph', 'lsj', 'bmdwmc', 'lsze',
      'supplierName', 'CreateTime',
    ]);
    expect(keys(INVENTORY_COLUMNS)).toEqual([
      'wzmc', 'gg', 'llsl', 'deptSjsl', 'deptdw', 'minSjsl', 'zxdw',
      'zhyz', 'ph', 'pc', 'yxq', 'lsj', 'lllsje', 'sjlsje', 'py',
    ]);
    expect(keys(PSI_STATISTICS_COLUMNS)).toEqual([
      'lbmc', 'wzmc', 'gg', 'bmdwmc', 'qcsl', 'rksl', 'rklsze', 'cksl',
      'cklsze', 'sysl', 'sylsze', 'qmsl', 'tjsyze',
    ]);
    expect(keys(WAREHOUSE_STORAGE_COLUMNS)).toEqual([
      'wzmc', 'py', 'lb', 'gg', 'slStr', 'jjze', 'brand', 'sccj',
    ]);
    expect(keys(WAREHOUSE_STORAGE_DETAIL_COLUMNS)).toEqual([
      'wzmc', 'ph', 'pc', 'bmkcslStr', 'bmdjslStr', 'jj', 'bmdwmc',
      'jjze', 'yxq',
    ]);
    for (const [, cols] of SETS) {
      // deptdw/zxdw cùng nhãn 'Đơn vị' như gốc nên chỉ khóa key duy nhất.
      expect(new Set(keys(cols)).size).toBe(cols.length);
      for (const c of cols) {
        expect(c.label).not.toBe(c.key);
        expect(c.label.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('mọi key thuộc VO thật; hidden/kỹ thuật không hiện', () => {
    for (const [name, cols, vo] of SETS) {
      const props = voProps(vo);
      for (const k of keys(cols)) expect(props, `${name}:${k}`).toContain(k);
    }
    const all = SETS.flatMap(([, cols]) => keys(cols));
    for (const hidden of [
      'OrganizeId', 'CreatorCode', 'zt', 'Id', 'productId', 'pdmxId',
      'ckbmId', 'rkbmId', 'kcsl', 'qclsze', 'qmlsze', 'yxqStr',
    ]) {
      expect(all).not.toContain(hidden);
    }
    // Discriminating: các key hidden trên thật sự có trong VO/row nên
    // auto-grid cũ có thể lộ, còn yxqStr chỉ có trong VO chứ SQL tồn
    // kho phân trang không chọn (khai sẽ thành cột trống).
    expect(voProps('V_ApplyBillInfoEntity.cs')).toContain('CreatorCode');
    expect(voProps('V_ProductStorageDetailEntity.cs')).toContain('zt');
    expect(voProps('V_InventoryInfoEntity.cs')).toContain('pdmxId');
    const storageSvc = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/DomainServices/StorageManage/StorageManageDmnService.cs',
    );
    const paged = storageSvc.slice(
      storageSvc.indexOf('public IList<VProductStorageEntity> GetProductStorage(Pagination'),
      storageSvc.indexOf('public IList<VProductStorageEntity> GetProductStorage(string'),
    );
    expect(paged).toContain('slStr');
    expect(paged).not.toContain('yxqStr');
  });

  it('formatter applyProcess/applyType đúng [Description] EnumDB gốc', () => {
    const enumDb = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Enum/EnumDB.cs',
    );
    const block = (name: string) => {
      const start = enumDb.indexOf(`public enum ${name}`);
      const body = enumDb.slice(start, enumDb.indexOf('\n    }', start));
      return Object.fromEntries(
        [...body.matchAll(/\[Description\("([^"]+)"\)\]\s*\w+ = (\d+)/g)].map(
          (m) => [m[2], m[1]],
        ),
      );
    };
    expect(APPLY_PROCESS_LABELS).toEqual(block('EnumApplyProcess'));
    expect(APPLY_TYPE_LABELS).toEqual(block('EnumApplyType'));
    expect(APPLY_BILL_COLUMNS[0].format).toBe(APPLY_PROCESS_LABELS);
    expect(APPLY_BILL_COLUMNS[1].format).toBe(APPLY_TYPE_LABELS);
    // Mã lạ/0 (fixedParams applyType=0 là lọc tất cả, không phải giá
    // trị dòng) không có nhãn bịa — formatColumnCell giữ nguyên mã.
    expect(APPLY_PROCESS_LABELS['0']).toBeUndefined();
    expect(APPLY_TYPE_LABELS['0']).toBeUndefined();
    const view = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/BillManage/Views/ApplyBill/Query.cshtml',
    );
    expect(view).toContain('EnumApplyProcess.Waiting.GetDescription()');
    expect(view).toContain('EnumApplyType.DepartmentApply.GetDescription()');
  });

  it('wiring 7 trang; action/filter/idField/payload giữ nguyên', () => {
    const page = (d: string) => read(`src/app/kho/${d}/page.tsx`);
    expect(page('cap-phat')).toContain('columns: APPLY_BILL_COLUMNS, detailColumns: APPLY_BILL_DETAIL_COLUMNS');
    expect(page('cap-phat')).toContain("action: 'ApplyBillQueryV2'");
    expect(page('cap-phat')).toContain("applyProcesses: APPLY_OUT_STOCK_PROCESSES, applyType: '0', applyProcess: '0'"); // dot-1672: 2,4,5 đúng ApplyOutStock gốc
    expect(page('cap-phat')).toContain("detailAction: 'ApplyBillDetailBySldh', detailParam: 'sldId'");
    expect(page('het-han')).toContain('columns: EXPIRED_STORAGE_COLUMNS');
    expect(page('het-han')).toContain("action: 'ExpiredStorage'");
    expect(page('het-han')).toContain("{ name: 'mxyx', label: 'Chỉ tồn hiệu lực', type: 'checkbox', defaultValue: 'true', checkedValue: 'true', uncheckedValue: 'false' }");
    expect(page('ket-chuyen')).toContain('columns: CARRY_OVER_COLUMNS');
    expect(page('ket-chuyen')).toContain("{ label: 'Kết chuyển ngay', action: 'CarryOverProduct'");
    // dot-1314/1320: kiem-ke là KiemKeClient chuyên biệt, không còn
    // HerpGridView/INVENTORY_COLUMNS ở page (cột khóa ở lib kho-grid).
    expect(page('kiem-ke')).toContain('<KiemKeClient />');
    expect(INVENTORY_COLUMNS.length).toBeGreaterThan(0);
    const kiem = read('src/components/KiemKeClient.tsx');
    // pdId lấy từ phiếu đã chọn (gốc ddlRQ), không phải row.
    expect(kiem).toContain("cancelOrEnd('CancelInventory')");
    expect(kiem).toContain('pdId: Number(pdId)');
    // dot-1440: autoCarryDown checkbox mặc định checked, gửi '1'/'0'.
    expect(kiem).toContain("autoCarryDown: autoCarryDown ? '1' : '0'");
    expect(kiem).not.toContain("autoCarryDown: '=0'");
    expect(page('thong-ke')).toContain('columns: PSI_STATISTICS_COLUMNS');
    expect(page('thong-ke')).toContain("action: 'PsiStatistics'");
    expect(page('ton-kho')).toContain('columns: WAREHOUSE_STORAGE_COLUMNS, detailColumns: WAREHOUSE_STORAGE_DETAIL_COLUMNS');
    expect(page('ton-kho')).toContain("detailAction: 'WarehouseStorageDetail', detailParam: 'proId'");
    // tra-ve cùng action/chi tiết/khóa với mua-hang/tra-hang dot-1370.
    expect(page('tra-ve')).toContain('columns: RETURNED_COLUMNS, detailColumns: RETURNED_DETAIL_COLUMNS');
    expect(page('tra-ve')).toContain("action: 'ReturnedGrid'");
    expect(page('tra-ve')).toContain("detailParam: 'thId', idField: 'thId'");
    expect(keys(RETURNED_COLUMNS)).not.toContain('OrganizeId');
    expect(keys(RETURNED_DETAIL_COLUMNS)).not.toContain('CreatorCode');
  });

  it('residual facts: khóa detail/rowAction không có trong VO dòng', () => {
    // Không sửa trong dot cột này (không đổi idField/payload): cap-phat
    // detailParam sldId và ton-kho proId không nằm trong row chính
    // (khóa thật sldh/productId), kiem-ke pdId không nằm trong
    // VInventoryInfoEntity — parent mở dot payload riêng.
    expect(voProps('V_ApplyBillInfoEntity.cs')).not.toContain('sldId');
    expect(voProps('V_ApplyBillInfoEntity.cs')).toContain('sldh');
    expect(voProps('V_ProductStorageEntity.cs')).not.toContain('proId');
    expect(voProps('V_ProductStorageEntity.cs')).toContain('productId');
    expect(voProps('V_InventoryInfoEntity.cs')).not.toContain('pdId');
  });
});
