import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildProducerQuery, mapProducerOptions, PRODUCER_SELECTOR_ACTION,
} from '@/lib/herp-producer';
import { HERP_READ_ACTIONS } from '@/lib/herp-actions';

/**
 * dot-1632 (xếp chồng dot-1625): residual supplierId floating
 * GetProducers của Product/Form gốc — trước đây Next dùng select
 * Producers nạp toàn bộ khi mở trang (dot-1589), không lọc theo
 * chữ gõ như gốc. Nay producerSelector: ô hiện supplierName,
 * bấm/gõ mới gọi BFF Producers với keyword = chữ đang gõ nguyên
 * văn, cột gợi ý chỉ name (Id ẩn), chọn dòng ghi form supplierId
 * = Id + supplierName = name, sửa tay xóa Id cũ; payload submit
 * giữ cả supplierId + derived supplierName như postData gốc.
 * productCode dot-1310 BLOCKED không mở lại.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');
const HERP = 'Newtouch.HIS.Herp';

describe('dot-1632 Herp residual supplierId floating GetProducers', () => {
  it('gốc Product/Form: ô supplierName + hidden supplierId + floating keyword', () => {
    const form = readRepo(
      `${HERP}/Newtouch.Herp.Web/Areas/ProductManage/Views/Product/Form.cshtml`,
    );
    for (const text of [
      '<input id="supplierName" name="supplierName" type="text"',
      '<input id="supplierId" name="supplierId" value="" type="hidden" />',
      '$("#supplierName").newtouchBatchFloatingSelector({',
      'clickautotrigger: true,',
      "url: '/SupplierManage/Supplier/GetProducers',",
      'reqData.keyword = $("#supplierName").val();',
      "{ label: 'Nhà sản xuất', name: 'name', width: 350 }",
      "{ label: 'Id', name: 'Id', hidden: true }",
      '$("#supplierName").val($thistr.attr(\'data-name\'));',
      '$("#supplierId").val($thistr.attr(\'data-Id\'));',
      // Prefill sửa + payload submit cả hai trường như gốc.
      '$("#supplierId").val(data.supplierId);',
      '$("#supplierName").val(data.supplierName);',
      'supplierId: $("#supplierId").val(),',
      'supplierName: $("#supplierName").val(),',
    ]) {
      expect(form).toContain(text);
    }
  });

  it('gốc controller/API Producers cùng GetList Producer + Enable, nhận keyword', () => {
    const controller = readRepo(
      `${HERP}/Newtouch.Herp.Web/Areas/SupplierManage/Controllers/SupplierController.cs`,
    );
    expect(controller).toContain('public IActionResult GetProducers(string keyword)');
    expect(controller).toContain(
      '_gysSupplierRepo.GetList(OrganizeId, keyword, (int)EnumSupplierType.Producer, ((int)Enumzt.Enable).ToString())',
    );

    const api = readRepo(`${HERP}/Newtouch.Herp.API/Controllers/HerpController.cs`);
    expect(api).toContain('Route("Producers")');
    expect(api).toContain('FirstNonEmpty(req.keyword, req.keyWord, req.key)');
    expect(api).toContain('(int)EnumSupplierType.Producer, ((int)Enumzt.Enable).ToString()');

    const repo = readRepo(
      `${HERP}/Newtouch.Herp.Infrastructure/Repository/Supplier/GysSupplierRepo.cs`,
    );
    expect(repo).toContain("sup.name LIKE '%'+@keyWord+'%' OR sup.py LIKE '%'+@keyWord+'%'");
    expect(repo).toContain('AND sup.supplierType=@supplierType');

    expect(HERP_READ_ACTIONS.Producers).toBe('rows');
    expect(PRODUCER_SELECTOR_ACTION).toBe('Producers');
  });

  it('buildProducerQuery keyword nguyên văn chữ gõ, không trim/không keyWord', () => {
    expect(buildProducerQuery('abc')).toEqual({ action: 'Producers', keyword: 'abc' });
    expect(buildProducerQuery('')).toEqual({ action: 'Producers', keyword: '' });
    expect(buildProducerQuery(' nhà máy ')).toEqual({
      action: 'Producers', keyword: ' nhà máy ',
    });
    expect(buildProducerQuery('x')).not.toHaveProperty('keyWord');
    expect(buildProducerQuery('x')).not.toHaveProperty('key');
  });

  it('mapProducerOptions name + Id ẩn, bỏ dòng thiếu Id, không bịa', () => {
    expect(mapProducerOptions([
      { Id: 'id-1', name: 'Nhà máy A', py: 'NMA' },
      { Id: 'id-2', name: '' },
      { Id: '', name: 'Thiếu Id' },
      { name: 'Không Id' },
      null,
      'junk',
      { Id: 'id-1', name: 'Nhà máy A trùng' },
    ])).toEqual([
      { id: 'id-1', name: 'Nhà máy A' },
      { id: 'id-2', name: 'id-2' },
      { id: 'id-1', name: 'Nhà máy A trùng' },
    ]);
    expect(mapProducerOptions({ rows: [{ id: 'id-3', name: 'Nhà máy C' }] }))
      .toEqual([{ id: 'id-3', name: 'Nhà máy C' }]);
    expect(mapProducerOptions(null)).toEqual([]);
    expect(mapProducerOptions({})).toEqual([]);
    expect(mapProducerOptions('junk')).toEqual([]);
  });

  it('vat-tu producerSelector thay select nạp toàn bộ, productCode BLOCKED giữ nguyên', () => {
    const vatTu = read('src/app/vat-tu/page.tsx');
    expect(vatTu).toContain(
      "{ name: 'supplierId', label: 'Nhà sản xuất', producerSelector: true, derivedTextField: 'supplierName' }",
    );
    expect(vatTu).not.toContain("optionsAction: 'Producers'");
    expect(vatTu).toContain("{ name: 'productCode', label: 'Mã vật tư', required: true }");
    expect(vatTu).toContain('dot-1310 BLOCKED');
    expect(vatTu).toContain("toolbarActions: [{ label: 'Sinh mã vật tư', action: 'ProductCode' }]");
  });

  it('HerpViews: bấm/gõ mới nạp keyword, chọn ghi Id+name, sửa tay xóa Id, payload derived', () => {
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('producerSelector?: boolean;');
    // Chỉ nạp khi focus/gõ (debounce), keyword = chữ hiện trong ô.
    expect(views).toContain('const { action, ...params } = buildProducerQuery(keyword);');
    expect(views).toContain('mapProducerOptions(await bffGet(action, params))');
    expect(views).toContain('producerTimer.current[f.name] = setTimeout(() => void loadProducers(f.name, next), 300);');
    expect(views).toContain('onFocus={() => void loadProducers(');
    expect(views).toContain('onChange={(e) => onProducerText(f, e.target.value)}');
    // Ô hiện tên derived, không hiện Id trong gợi ý (cột Id ẩn gốc).
    expect(views).toContain('value={f.derivedTextField ? (form[f.derivedTextField] ?? \'\') : \'\'}');
    expect(views).toContain('{o.name}');
    expect(views).not.toContain('>{o.id}<');
    // Sửa tay: ghi tên đang gõ, xóa Id cũ.
    expect(views).toContain("{ ...prev, [f.name]: '', ...(f.derivedTextField ? { [f.derivedTextField]: next } : {}) }");
    // Chọn dòng: supplierId = Id, supplierName = name.
    expect(views).toContain('[f.name]: option.id,');
    expect(views).toContain('[f.derivedTextField]: option.name');
    // Submit giữ payload supplierId + derived supplierName như cũ/gốc.
    expect(views).toContain('if (v) entity[f.name] = f.type === \'number\' ? Number(v) : v;');
    expect(views).toContain('if (derived) entity[f.derivedTextField] = derived;');
    // Prefill sửa: supplierId từ dòng + derived supplierName từ dòng.
    expect(views).toContain('if (fld.derivedTextField) f[fld.derivedTextField] = String(herpFallbackCellValue(r, fld.derivedTextField) ?? \'\');');
    // Đóng/mở form bỏ gợi ý cũ.
    expect(views).toContain('function resetProducerSelector()');
    expect(views).toContain('resetProducerSelector();\n    setForm(null);');
  });
});
