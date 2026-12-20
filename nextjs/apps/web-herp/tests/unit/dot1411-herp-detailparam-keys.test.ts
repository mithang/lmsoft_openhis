import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * dot-1411 (xếp chồng dot-1393): chi tiết cap-phat/ton-kho luôn rỗng.
 * HerpViews.showDetail gửi { [detailParam]: row[idField] ?? row[detailParam] }
 * với idField mặc định 'Id'. Row cap-phat (VApplyBillInfoEntity) không có
 * Id/sldId, khóa thật sldh; row ton-kho (VProductStorageEntity) không có
 * Id/proId, khóa thật productId -> giá trị gửi luôn ''.
 *
 * detailParam là TÊN param trên wire, không phải khóa row: gốc .NET gửi
 * { sldId: row.sldh } (ApplyBill/Query.cshtml) và { proId: row.productId }
 * (Storage/WarehouseStorageQuery.cshtml); backend ApplyBillDetailBySldhRequest
 * chỉ có sldId/id (không có sldh — đổi detailParam thành 'sldh' sẽ bị bỏ),
 * WarehouseStorageDetailRequest có proId/productId. Sửa đúng gốc: giữ
 * detailParam, khai idField = khóa thật của row (tiền lệ crkId/thId/cgdh),
 * wire thành { sldId: row.sldh } / { proId: row.productId }.
 * Không đổi columns/filter/toolbar/payload ghi (2 trang không có form ghi).
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');

const VO_DIR =
  'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Domain/Entity/VEntity';
function voProps(file: string): string[] {
  const src = readRepo(`${VO_DIR}/${file}`);
  return [...src.matchAll(/public [\w?<>]+ (\w+) \{ get; set; \}/g)].map(
    (m) => m[1],
  );
}
function requestProps(cls: string): string[] {
  const src = readRepo(
    'Newtouch.HIS.Herp/Newtouch.Herp.API/Requests/HerpRequests.cs',
  );
  const block = src.match(
    new RegExp(`class ${cls}[^{]*\\{([\\s\\S]*?)\\n    \\}`),
  );
  expect(block, cls).not.toBeNull();
  return [...(block as RegExpMatchArray)[1].matchAll(
    /public [\w?<>]+ (\w+) \{ get; set; \}/g,
  )].map((m) => m[1]);
}

/** Mô phỏng đúng công thức showDetail (khóa bằng assert nguồn ở dưới). */
function detailPayload(
  param: string,
  idField: string,
  row: Record<string, unknown>,
): Record<string, string> {
  return { [param]: String(row[idField] ?? row[param] ?? '') };
}

describe('dot-1411 Herp detailParam keys cap-phat/ton-kho', () => {
  it('showDetail: giá trị lấy từ row[idField], tên param là detailParam', () => {
    const views = read('src/components/HerpViews.tsx');
    // detailParamsFromSearch (dot-16xx) cộng param phụ có điều kiện,
    // khóa chính vẫn [detailParam] = row[idField] ?? row[param].
    expect(views).toContain(
      "const detailParams: Record<string, string> = { [param]: fmt(row[idField] ?? row[param] ?? '') };",
    );
    expect(views).toContain('const data = await bffGet(config.detailAction, detailParams);');
    expect(views).toContain("const idField = config.idField ?? 'Id';");
  });

  it('cap-phat: idField sldh (khóa row thật), detailParam sldId (tên wire gốc/backend)', () => {
    const page = read('src/app/kho/cap-phat/page.tsx');
    expect(page).toContain(
      "detailAction: 'ApplyBillDetailBySldh', detailParam: 'sldId', idField: 'sldh'",
    );
    // Row thật: có sldh, không có Id/sldId -> config cũ gửi sldId=''.
    const props = voProps('V_ApplyBillInfoEntity.cs');
    expect(props).toContain('sldh');
    expect(props).not.toContain('sldId');
    expect(props).not.toContain('Id');
    // Backend chỉ nhận sldId/id, SQL lọc ao.sldh = @sldh.
    expect(requestProps('ApplyBillDetailBySldhRequest')).toEqual([
      'sldId',
      'id',
    ]);
    const svc = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/DomainServices/Bill/KfApplyOrderDmnService.cs',
    );
    expect(svc).toContain('AND ao.sldh =@sldh');
    // Gốc .NET: { sldId: row.sldh }.
    const view = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/BillManage/Views/ApplyBill/Query.cshtml',
    );
    expect(view).toContain(
      "data: { sldId: $(\"#gridDJMainRecords\").jqGrid('getRowData', rowId).sldh }",
    );
    // Discriminating: cũ rỗng, mới đúng số phiếu.
    const row = { sldh: 'SL001', applyType: 1, applyProcess: 2 };
    expect(detailPayload('sldId', 'Id', row)).toEqual({ sldId: '' });
    expect(detailPayload('sldId', 'sldh', row)).toEqual({ sldId: 'SL001' });
  });

  it('ton-kho: idField productId (khóa row thật), detailParam proId (tên wire gốc/backend)', () => {
    const page = read('src/app/kho/ton-kho/page.tsx');
    expect(page).toContain(
      "detailAction: 'WarehouseStorageDetail', detailParam: 'proId', idField: 'productId'",
    );
    const props = voProps('V_ProductStorageEntity.cs');
    expect(props).toContain('productId');
    expect(props).not.toContain('proId');
    expect(props).not.toContain('Id');
    // Backend nhận proId (ưu tiên) / productId, SQL lọc kcxx.productId=@proId.
    expect(requestProps('WarehouseStorageDetailRequest')).toEqual([
      'proId',
      'productId',
      'zt',
    ]);
    const svc = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/DomainServices/StorageManage/StorageManageDmnService.cs',
    );
    expect(svc).toContain('AND kcxx.productId=@proId');
    // Gốc .NET: { proId: row.productId, zt } (zt/mxyx là residual riêng).
    const view = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/StorageManage/Views/Storage/WarehouseStorageQuery.cshtml',
    );
    expect(view).toContain(
      'postData: { proId: $("#gridList").getRowData(rowid).productId, zt: z }',
    );
    expect(view).toContain(
      '{ label: "productId", name: "productId", hidden: true, key: true }',
    );
    const row = { productId: 'WZ001', wzmc: 'Gạc' };
    expect(detailPayload('proId', 'Id', row)).toEqual({ proId: '' });
    expect(detailPayload('proId', 'productId', row)).toEqual({
      proId: 'WZ001',
    });
  });

  it('giữ columns/filter/toolbar 2 trang, không thêm form ghi', () => {
    const cap = read('src/app/kho/cap-phat/page.tsx');
    expect(cap).toContain("action: 'ApplyBillQueryV2'");
    expect(cap).toContain(
      'columns: APPLY_BILL_COLUMNS, detailColumns: APPLY_BILL_DETAIL_COLUMNS',
    );
    expect(cap).toContain(
      "toolbarActions: [{ label: 'Sinh số phiếu lĩnh', action: 'NewKsSldh' }]",
    );
    expect(cap).not.toContain('submitAction');
    const ton = read('src/app/kho/ton-kho/page.tsx');
    expect(ton).toContain("action: 'WarehouseStorage'");
    expect(ton).toContain(
      'columns: WAREHOUSE_STORAGE_COLUMNS, detailColumns: WAREHOUSE_STORAGE_DETAIL_COLUMNS',
    );
    // dot-1540: warehouseId chọn từ CurrentUserKfList thay nhập tay.
    expect(ton).toContain("optionsAction: 'CurrentUserKfList', optionsValueKey: 'kfId', optionsTextKey: 'kfName'");
    expect(ton).not.toContain('submitAction');
  });

  it('rà toàn web-herp: 16 detailAction, chỉ 2 trang trên từng thiếu khóa row', () => {
    // Audit dot-1411: các trang còn lại hoặc idField=detailParam
    // (crkId/thId/cgdh/cgId), hoặc row có detailParam và không có Id
    // (nhap/xuat crkId, don-hang orderNo), hoặc row.Id là chính khóa
    // backend nhận (kho-hang warehouseId, vat-tu productId, nha-cung-cap id).
    const appDir = join(process.cwd(), 'src/app');
    const pages: string[] = [];
    const walk = (d: string) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const p = join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name === 'page.tsx') pages.push(readFileSync(p, 'utf8'));
      }
    };
    walk(appDir);
    const detailPages = pages.filter((s) => s.includes('detailAction:'));
    expect(detailPages).toHaveLength(16);
    const joined = detailPages.join('\n');
    expect(joined.match(/detailParam: 'sldId'/g)).toHaveLength(1);
    expect(joined.match(/detailParam: 'proId'/g)).toHaveLength(1);
    expect(joined).toContain("idField: 'sldh'");
    expect(joined).toContain("idField: 'productId'");
  });
});
