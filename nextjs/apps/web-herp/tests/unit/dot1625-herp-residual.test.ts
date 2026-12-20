import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildCheckTreePayload, checkTreesNotReady, flattenCheckTree,
  initialCheckTreeState, type CheckTreeConfig,
} from '@/lib/herp-check-tree';
import { HERP_READ_ACTIONS, HERP_WRITE_ACTIONS } from '@/lib/herp-actions';

/**
 * dot-1625 (xếp chồng dot-1620): residual tab Khoa phòng/
 * Nhân sự Warehouse/Form gốc — trước đây Next sửa kho không
 * gửi departmentIds/staffghs nên API Assemble list rỗng và
 * UpdateWarehouse Delete sạch rel khoa/nhân sự. Nay form
 * kho-hang nạp cây WarehouseDeptTree/WarehouseStaffTree
 * (checkstate theo rel), Lưu gửi CSV như AcceptClick gốc,
 * cây chưa nạp đúng bản ghi thì chặn Lưu.
 * Tab Đơn vị Product đã xong dot-1620; supplierId floating
 * GetProducers còn residual tại dot-1625 (select Producers nạp
 * toàn bộ) — đã sửa dot-1632, assert dưới cập nhật theo;
 * productCode dot-1310 BLOCKED không mở lại.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const HERP = 'Newtouch.HIS.Herp';

const TREES: CheckTreeConfig[] = [
  { name: 'departmentIds', label: 'Khoa phòng', action: 'WarehouseDeptTree' },
  { name: 'staffghs', label: 'Nhân sự', action: 'WarehouseStaffTree' },
];

describe('dot-1625 Herp residual tab Khoa phòng/Nhân sự Warehouse', () => {
  it('gốc Warehouse/Form có tab/cây checkbox + AcceptClick gửi CSV', () => {
    const form = readRepo(
      `${HERP}/Newtouch.Herp.Web/Areas/WarehouseManage/Views/Warehouse/Form.cshtml`,
    );
    for (const text of [
      'Thông tin cơ bản', 'Khoa phòng', 'Nhân sự',
      'id="departmentTree"', 'id="staffTree"',
      'showcheck: true',
      'GetDeptmentSelecotrTree?keyWord=',
      'GetStaffSelecotrTree?keyWord=',
      'postData["departmentIds"] = String($("#departmentTree").getCheckedNodes())',
      'postData["staffghs"] = String($("#staffTree").getCheckedNodes())',
      '/WarehouseManage/Warehouse/SubmitForm?keyWord=',
    ]) {
      expect(form).toContain(text);
    }
  });

  it('gốc controller/API cây checkstate theo rel + submit CSV + domain xóa rel cũ', () => {
    const controller = readRepo(
      `${HERP}/Newtouch.Herp.Web/Areas/WarehouseManage/Controllers/WarehouseController.cs`,
    );
    expect(controller).toContain('checkstate = deptWareRel.Any(q => q.deptId == p.Id) ? 1 : 0');
    expect(controller).toContain('checkstate = staffWareRel.Any(q => q.gh == p.gh) ? 1 : 0');
    expect(controller).toContain('text = p.Name + "(" + p.gh + ")"');
    expect(controller).toContain('staffghs?.Split');
    expect(controller).toContain('departmentIds?.Split');

    const api = readRepo(`${HERP}/Newtouch.Herp.API/Controllers/HerpController.cs`);
    expect(api).toContain('Route("WarehouseDeptTree")');
    expect(api).toContain('Route("WarehouseStaffTree")');
    expect(api).toContain('TokenToStringList(req.staffghs)');
    expect(api).toContain('TokenToStringList(req.departmentIds)');

    const requests = readRepo(`${HERP}/Newtouch.Herp.API/Requests/HerpRequests.cs`);
    expect(requests).toContain('public JToken staffghs');
    expect(requests).toContain('public JToken departmentIds');

    // Bằng chứng residual phá dữ liệu: sửa kho thay toàn bộ rel,
    // list rỗng (không gửi trường) = xóa sạch liên kết cũ.
    const domain = readRepo(
      `${HERP}/Newtouch.Herp.Infrastructure/DomainServices/Warehouse/WarehouseDmnService.cs`,
    );
    expect(domain).toContain('db.Delete<RelWarehouseDeptEntity>');
    expect(domain).toContain('db.Delete<RelWarehouseUserEntity>');
  });

  it('flattenCheckTree: thứ tự gốc, depth parentId, checkstate, trùng/thiếu id, vòng lặp', () => {
    const nodes = flattenCheckTree([
      { id: 'd1', text: 'Khoa A', value: 'd1', parentId: null, checkstate: 1 },
      { id: 'd2', text: 'Khoa A1', value: 'd2', parentId: 'd1', checkstate: 0 },
      { id: 'd3', text: 'Khoa A1a', value: 'd3', parentId: 'd2', checkstate: 1 },
      { id: 'd2', text: 'Trùng', value: 'd2', parentId: 'd1', checkstate: 1 },
      { text: 'Thiếu id', checkstate: 1 },
      { id: 'x1', text: 'Vòng 1', parentId: 'x2', checkstate: 0 },
      { id: 'x2', text: 'Vòng 2', parentId: 'x1', checkstate: 0 },
      { id: 'orphan', text: 'Cha thiếu', parentId: 'khong-co', checkstate: 0 },
    ]);
    expect(nodes.map((n) => [n.id, n.depth, n.checked])).toEqual([
      ['d1', 0, true],
      ['d2', 1, false],
      ['d3', 2, true],
      ['x1', 1, false],
      ['x2', 1, false],
      ['orphan', 0, false],
    ]);
    expect(flattenCheckTree(null)).toEqual([]);
    expect(flattenCheckTree({ rows: [] })).toEqual([]);
  });

  it('payload CSV đúng AcceptClick gốc + guard cây chưa nạp đúng bản ghi', () => {
    const dept = initialCheckTreeState([
      { id: 'd1', text: 'Khoa A', parentId: null, checkstate: 1 },
      { id: 'd2', text: 'Khoa B', parentId: null, checkstate: 0 },
      { id: 'd3', text: 'Khoa C', parentId: null, checkstate: 1 },
    ], 'wh1');
    const staff = initialCheckTreeState([
      { id: 'gh1', text: 'Nguyễn Văn A(gh1)', parentId: null, checkstate: 0 },
    ], 'wh1');
    // Tick thêm d2 (thứ tự tick cuối) — CSV vẫn theo thứ tự cây.
    const ticked = { ...dept, checked: [...dept.checked, 'd2'] };
    expect(buildCheckTreePayload(TREES, { departmentIds: ticked, staffghs: staff }))
      .toEqual({ departmentIds: 'd1,d2,d3', staffghs: '' });
    // Bỏ hết tick: vẫn gửi đủ khóa "" như gốc (xóa rel có chủ đích).
    expect(buildCheckTreePayload(TREES, {
      departmentIds: { ...dept, checked: [] },
      staffghs: { ...staff, checked: [] },
    })).toEqual({ departmentIds: '', staffghs: '' });

    expect(checkTreesNotReady(TREES, { departmentIds: dept, staffghs: staff }, 'wh1'))
      .toEqual([]);
    expect(checkTreesNotReady(TREES, {}, 'wh1')).toEqual(['Khoa phòng', 'Nhân sự']);
    // Cây của kho khác không được gửi cho kho đang sửa.
    expect(checkTreesNotReady(TREES, { departmentIds: dept, staffghs: staff }, 'wh2'))
      .toEqual(['Khoa phòng', 'Nhân sự']);
    expect(checkTreesNotReady(TREES, {
      departmentIds: initialCheckTreeState([], ''),
      staffghs: initialCheckTreeState([], ''),
    }, '')).toEqual([]);
  });

  it('wiring kho-hang/HerpViews/allowlist', () => {
    const page = read('src/app/kho-hang/page.tsx');
    expect(page).toContain(
      "{ name: 'departmentIds', label: 'Khoa phòng', action: 'WarehouseDeptTree' }",
    );
    expect(page).toContain(
      "{ name: 'staffghs', label: 'Nhân sự', action: 'WarehouseStaffTree' }",
    );
    expect(page).not.toContain('chưa\n        // có ở Next (residual');

    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('formCheckTrees?: CheckTreeConfig[]');
    expect(views).toContain('void loadCheckTrees(\'\')');
    expect(views).toContain('void loadCheckTrees(String(r[idField] ?? \'\'))');
    expect(views).toContain('{ keyWord: forEditingId }');
    expect(views).toContain('checkTreesNotReady(config.formCheckTrees, checkTrees, editingId)');
    expect(views).toContain('buildCheckTreePayload(config.formCheckTrees, checkTrees)');

    expect(HERP_READ_ACTIONS.WarehouseDeptTree).toBe('rows');
    expect(HERP_READ_ACTIONS.WarehouseStaffTree).toBe('rows');
    expect(HERP_WRITE_ACTIONS.WarehouseSubmit).toBe('ack');
  });

  it('supplierId floating đã sửa dot-1632 + productCode dot-1310 BLOCKED giữ nguyên', () => {
    const vatTu = read('src/app/vat-tu/page.tsx');
    // Gốc: #supplierName floating GetProducers?keyword= chữ gõ,
    // chọn dòng ghi #supplierId hidden; dot-1632 thay select
    // Producers nạp toàn bộ (dot-1589) bằng producerSelector,
    // derived supplierName giữ nguyên.
    expect(vatTu).not.toContain("optionsAction: 'Producers'");
    expect(vatTu).toContain('producerSelector: true');
    expect(vatTu).toContain("derivedTextField: 'supplierName'");
    expect(vatTu).toContain("{ name: 'productCode', label: 'Mã vật tư', required: true }");
    expect(vatTu).toContain('dot-1310 BLOCKED');
    const form = readRepo(
      `${HERP}/Newtouch.Herp.Web/Areas/ProductManage/Views/Product/Form.cshtml`,
    );
    expect(form).toContain('newtouchBatchFloatingSelector');
    expect(form).toContain("url: '/SupplierManage/Supplier/GetProducers'");
    expect(form).toContain('reqData.keyword = $("#supplierName").val()');
  });
});
