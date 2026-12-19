import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  herpFallbackColumnKeys,
  herpOptionsActionForParentValue,
} from '@/lib/herp-grid-fallback';
import { APPLY_SLBM_OPTIONS_ACTION_BY_TYPE } from '@/lib/kho-grid';

/**
 * dot-1686 (xếp chồng dot-1679): residual chắc chắn —
 * (1) selector Khoa lĩnh slbm cap-phat đổi nguồn theo applyType
 * như ApplyOutStock gốc (BFF đã có WarehouseDeptTree =
 * GetDeptmentSelecotrTree, WarehouseTypeTree =
 * GetPatientTreeSelectJson kho Enable; backend ApplyBillQueryV2
 * lọc rkbmId == slbm);
 * (2) fallback cột HerpViews bỏ slice(0,8) che cột nghiệp vụ
 * thứ 9+ (lưới chính + panel chi tiết chỉ nhìn dòng đầu);
 * (3) steer verify dot-1679: dashboard thêm entry Vật tư quá hạn
 * /kho/ton-kho?ygq=true như widget kho khoa phòng HomeApp gốc.
 * Không đụng kho/tra-ve DeliveryOfReturn, productCode dot-1310,
 * Shell/HO71, backend .NET.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const HERP = 'Newtouch.HIS.Herp/';

describe('dot-1686 Herp residual slbm + fallback cột + link quá hạn', () => {
  it('gốc ApplyOutStock: slbm đổi nguồn theo applyType, gửi slbm', () => {
    const view = readRepo(
      `${HERP}Newtouch.Herp.Web/Areas/StorageManage/Views/Storage/ApplyOutStock.cshtml`,
    );
    expect(view).toContain('<select id="slbm" name="slbm"');
    expect(view).toContain('<option value="">Tất cả</option>');
    expect(view).toContain('url: "/WarehouseManage/Warehouse/GetDeptmentSelecotrTree"');
    expect(view).toContain('url: "/WarehouseManage/Warehouse/GetPatientTreeSelectJson"');
    expect(view).toContain('var slbm = $("#slbm").val();');
    expect(view).toContain('slbm: slbm');
    const ctrl = readRepo(
      `${HERP}Newtouch.Herp.Web/Areas/WarehouseManage/Controllers/WarehouseController.cs`,
    );
    expect(ctrl).toContain('public IActionResult GetDeptmentSelecotrTree(string keyWord)');
    expect(ctrl).toContain('_sysDepartmentRepo.GetList(OrganizeId, ((int)Enumzt.Enable).ToString())');
    expect(ctrl).toContain('public IActionResult GetPatientTreeSelectJson()');
    expect(ctrl).toContain('p.OrganizeId == OrganizeId && p.zt == ((int)Enumzt.Enable).ToString()');
  });

  it('BFF/backend đã có đúng contract: cây khoa/kho id-text + lọc rkbmId', () => {
    const api = readRepo(`${HERP}Newtouch.Herp.API/Controllers/HerpController.cs`);
    expect(api).toContain('[Route("WarehouseDeptTree")]');
    expect(api).toContain('[Route("WarehouseTypeTree")]');
    const storage = readRepo(
      `${HERP}Newtouch.Herp.API/Controllers/HerpController.Storage.cs`,
    );
    expect(storage).toContain('result.ToList().FindAll(p => p.rkbmId == req.slbm)');
    const actions = read('src/lib/herp-actions.ts');
    expect(actions).toContain("WarehouseDeptTree: 'rows'");
    expect(actions).toContain("WarehouseTypeTree: 'rows'");
    expect(APPLY_SLBM_OPTIONS_ACTION_BY_TYPE).toEqual({
      '1': 'WarehouseDeptTree',
      '2': 'WarehouseTypeTree',
    });
  });

  it('helper action theo cha fail-closed: 1/2 nhận, lạ/rỗng loại', () => {
    const map = APPLY_SLBM_OPTIONS_ACTION_BY_TYPE;
    expect(herpOptionsActionForParentValue(map, '1')).toBe('WarehouseDeptTree');
    expect(herpOptionsActionForParentValue(map, '2')).toBe('WarehouseTypeTree');
    for (const bad of ['', '0', '3', ' 1', '01', undefined]) {
      expect(herpOptionsActionForParentValue(map, bad)).toBeNull();
    }
    expect(herpOptionsActionForParentValue(undefined, '1')).toBeNull();
    expect(herpOptionsActionForParentValue({ '1': '  ' }, '1')).toBeNull();
    // Khóa thừa kế prototype không được nhận như khai tường minh.
    expect(herpOptionsActionForParentValue(map, 'toString')).toBeNull();
  });

  it('wiring cap-phat + HerpViews: slbm sau applyType, reset khi đổi loại', () => {
    const page = read('src/app/kho/cap-phat/page.tsx');
    expect(page).toContain(
      "{ name: 'slbm', label: 'Khoa lĩnh', type: 'select', optionsEmptyLabel: 'Tất cả', optionsDependsOn: 'applyType', optionsActionByParentValue: APPLY_SLBM_OPTIONS_ACTION_BY_TYPE, optionsValueKey: 'id', optionsTextKey: 'text' }",
    );
    expect(page.indexOf("name: 'applyType'")).toBeLessThan(page.indexOf("name: 'slbm'"));
    expect(page.indexOf("name: 'slbm'")).toBeLessThan(page.indexOf("name: 'kssj'"));
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('optionsActionByParentValue?: Record<string, string>;');
    expect(views).toContain('herpOptionsActionForParentValue(f.optionsActionByParentValue, changedValue)');
    // Cha ''/lạ: option rỗng, không gọi BFF (action null -> []).
    expect(views).toContain(': [];');
    expect(views).not.toContain('chưa có action BFF');
  });

  it('fallback cột: mọi cột nghiệp vụ, bỏ cấu trúc/organizeId, ưu tiên trước', () => {
    const rows = [
      {
        a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8, i: 9, j: 10,
        OrganizeId: 'org', entityJson: '{}', isLeaf: true, expanded: true,
        checkstate: 0, name: 'Tên',
      },
      // Khóa chỉ có ở dòng sau (panel chi tiết trước chỉ nhìn dòng đầu).
      { a: 1, fph: 'HD1', parentId: 'p1' },
    ];
    const keys = herpFallbackColumnKeys(rows);
    expect(keys[0]).toBe('name');
    expect(keys).toContain('i');
    expect(keys).toContain('j');
    expect(keys).toContain('fph');
    expect(keys).toContain('parentId');
    expect(keys).not.toContain('OrganizeId');
    expect(keys).not.toContain('entityJson');
    expect(keys).not.toContain('isLeaf');
    // dot-1721 fix-forward verify dot-1716: đếm cũ 14 sai (đúng 13
    // ở cả parent lẫn tip dot-1716, simulation code thật) — siết
    // thành mảng exact, không nới kiểm khác.
    expect(keys).toEqual([
      'name', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j',
      'fph', 'parentId',
    ]);
    expect(herpFallbackColumnKeys([])).toEqual([]);
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('herpFallbackColumnKeys(rows)');
    expect(views).toContain('herpFallbackColumnKeys(detail.rows)');
    expect(views).not.toContain('.slice(0, 8)');
  });

  it('dashboard Vật tư quá hạn đúng HomeApp gốc (kho khoa phòng ygq=true)', () => {
    const home = readRepo(
      `${HERP}Newtouch.Herp.Infrastructure/Application/Implementation/HomeApp.cs`,
    );
    expect(home).toContain(
      "menuName='Vật tư quá hạn' menuUrl='/StorageManage/Storage/WarehouseStorageQuery?ygq=true'",
    );
    expect(home).toContain(
      "menuName='Vật tư quá hạn' menuUrl='/StorageManage/Storage/ExpiredStorageQuery'",
    );
    // dot-1708: hai đích nằm trong helper chọn theo cấp kho,
    // dashboard chỉ chèn đúng một entry (không còn cả hai cứng).
    const khoGrid = read('src/lib/kho-grid.ts');
    expect(khoGrid).toContain(
      "{ href: '/kho/ton-kho?ygq=true', name: 'Vật tư quá hạn'",
    );
    expect(khoGrid).toContain("{ href: '/kho/het-han', name: 'Vật tư hết hạn'");
    const dash = read('src/app/page.tsx');
    expect(dash).toContain('herpDashboardExpiredModule(');
    expect(dash).not.toContain("href: '/kho/het-han'");
    expect(dash).not.toContain("href: '/kho/ton-kho?ygq=true'");
    // Đầu nhận dot-1679 giữ nguyên.
    const tonKho = read('src/app/kho/ton-kho/page.tsx');
    expect(tonKho).toContain('herpWarehouseYgqFromQuery');
    // tra-ve giữ nguyên BLOCKED, không form ghi DeliveryOfReturn.
    const traVe = read('src/app/kho/tra-ve/page.tsx');
    expect(traVe).toContain('ReturnedGrid');
    expect(traVe).not.toContain('SaveDeliveryOfReturn');
  });
});
