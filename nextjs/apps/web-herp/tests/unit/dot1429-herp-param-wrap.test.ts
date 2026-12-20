import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { wrapHerpParamPayload } from '@/lib/herp-actions';

/**
 * dot-1429 (xếp chồng dot-1411): kiem-ke/thong-ke gửi phẳng, backend đòi
 * lồng `param`.
 * - InventoryQueryList: InventoryQueryRequest.param = InventorySearchDTO,
 *   controller param==null||param.pdId<=0 -> rows null. Trang cũ gửi
 *   warehouseId/kssj/jssj phẳng -> lưới luôn rỗng; rowActions gửi
 *   pdId từ row nhưng VInventoryInfoEntity không có pdId -> '' -> 0.
 *   Gốc InventoryQuery/InventoryAction: ddlRQ bindSelect GetPdsj
 *   (id pdId, text pdsj), getSearchPostData {pdsj,pdId,keyWord,wzzt,
 *   lb,kcxs}; Cancel/End gửi pdId của ddlRQ option:selected.
 * - PsiStatistics: PsiStatisticsRequest.param = PsiStatisticsDTO
 *   {ksjzsj,jsjzsj,wzzt,srm,dl,rate,noPSI}; trang cũ kssj/jssj/keyWord
 *   phẳng bị bỏ. Gốc PSIStatistics/Index getSearchPostData gửi
 *   ksjzsj/jsjzsj/wzzt/srm/dl/noPSI.
 * Sửa: searchFields khớp DTO (pdId/keyWord; ksjzsj/jsjzsj/srm), BFF bọc
 * vào param (pdId/kcxs ép số), Cancel/End lấy pdId từ ô tìm kiếm đã
 * chọn (paramsFromSearch, chặn trống). warehouseId giữ phẳng ở
 * HerpRequestBase (residual thô riêng), columns không đổi.
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const readRepo = (p: string) =>
  readFileSync(join(process.cwd(), '..', '..', '..', p), 'utf8');

function propsOf(src: string, cls: string): string[] {
  const block = src.match(new RegExp(`class ${cls}[^{]*\\{([\\s\\S]*?)\\n    \\}`));
  expect(block, cls).not.toBeNull();
  return [...(block as RegExpMatchArray)[1].matchAll(
    /public [\w?<>]+ (\w+) \{ get; set; \}/g,
  )].map((m) => m[1]);
}
function dtoProps(file: string, cls: string): string[] {
  return propsOf(
    readRepo(`Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Domain/DTO/InputDto/${file}`),
    cls,
  );
}
function searchNames(page: string): string[] {
  const line = page.split('\n').find((l) => l.includes('searchFields:')) ?? '';
  return [...line.matchAll(/\{ name: '(\w+)'/g)].map((m) => m[1]);
}

describe('dot-1429 Herp param wrap kiem-ke/thong-ke', () => {
  it('contract backend: param DTO + pdId>0 gate + VO không có pdId', () => {
    expect(dtoProps('InventorySearchDTO.cs', 'InventorySearchDTO')).toEqual([
      'pdId', 'pdsj', 'keyWord', 'wzzt', 'lb', 'kcxs',
    ]);
    expect(dtoProps('PsiStatisticsDTO.cs', 'PsiStatisticsDTO')).toEqual([
      'ksjzsj', 'jsjzsj', 'wzzt', 'srm', 'dl', 'rate', 'noPSI',
    ]);
    const req = readRepo('Newtouch.HIS.Herp/Newtouch.Herp.API/Requests/HerpRequests.cs');
    expect(propsOf(req, 'InventoryQueryRequest')).toEqual(['param']);
    expect(propsOf(req, 'PsiStatisticsRequest')).toEqual(['param']);
    expect(propsOf(req, 'InventoryPdRequest')).toEqual(['pdId', 'autoCarryDown']);
    // warehouseId ở request base, không thuộc DTO -> giữ phẳng.
    expect(propsOf(req, 'HerpRequestBase')).toContain('warehouseId');
    const ctl = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.API/Controllers/HerpController.Storage.cs',
    );
    expect(ctl).toContain('req.param == null || req.param.pdId <= 0');
    expect(ctl).toContain('req.param ?? new PsiStatisticsDTO()');
    const vo = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Domain/Entity/VEntity/V_InventoryInfoEntity.cs',
    );
    expect(vo).not.toContain('public long pdId');
    expect(vo).toContain('pdmxId');
    // Nguồn pdId thật: GetPdsj/InventoryDates trả pdId+pdsj.
    const dates = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Infrastructure/Domain/Entity/VEntity/V_InventoryDateDropDownEntity.cs',
    );
    expect(dates).toContain('public long pdId');
    expect(dates).toContain('public string pdsj');
  });

  it('gốc .NET: pdId từ ddlRQ đã chọn, thong-ke ksjzsj/jsjzsj/srm', () => {
    const query = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/StorageManage/Views/StockInventory/InventoryQuery.cshtml',
    );
    expect(query).toContain('id: "pdId"');
    expect(query).toContain('text: "pdsj"');
    expect(query).toContain(
      'return { pdsj: pdsj, pdId: pdId, keyWord: keyWord, wzzt: wzzt, lb: lb, kcxs: kcxs };',
    );
    const action = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/StorageManage/Views/StockInventory/InventoryAction.cshtml',
    );
    expect(action).toContain('data: { pdId: $("#ddlRQ option:selected").val() }');
    expect(action).toContain(
      'data: { pdId: $("#ddlRQ option:selected").val(), autoCarryDown:',
    );
    const psi = readRepo(
      'Newtouch.HIS.Herp/Newtouch.Herp.Web/Areas/StorageManage/Views/PSIStatistics/Index.cshtml',
    );
    expect(psi).toContain('ksjzsj: $("#ddlKSSJ").val()');
    expect(psi).toContain('jsjzsj: $("#ddlJSSJ").val()');
    expect(psi).toContain('srm: $("#txtSrm").val()');
  });

  it('BFF wrap kiem-ke: pdId số + keyWord vào param, warehouseId/page phẳng', () => {
    // Discriminating: payload phẳng cũ không có param -> backend rows null.
    const oldFlat: Record<string, unknown> = { warehouseId: 'K1', kssj: '2026-12-01', jssj: '2026-12-19', page: 1, rows: 20 };
    expect(oldFlat.param).toBeUndefined();
    const payload: Record<string, unknown> = {
      warehouseId: 'K1', pdId: '42', keyWord: 'gac', page: 1, rows: 20,
    };
    wrapHerpParamPayload('InventoryQueryList', payload);
    expect(payload).toEqual({
      warehouseId: 'K1', page: 1, rows: 20,
      param: { pdId: 42, keyWord: 'gac' },
    });
    // NoPc cùng DTO; kcxs int (kể cả -1/0), wzzt/lb/pdsj chuỗi.
    const nopc: Record<string, unknown> = { pdId: '7', kcxs: '-1', wzzt: '1', lb: 'L1', pdsj: '2026-12-19' };
    wrapHerpParamPayload('InventoryQueryNoPc', nopc);
    expect(nopc).toEqual({ param: { pdId: 7, kcxs: -1, wzzt: '1', lb: 'L1', pdsj: '2026-12-19' } });
    // pdId rác/<=0: bỏ khỏi param, không gửi chuỗi/NaN hỏng binding long.
    for (const bad of ['abc', '0', '-3', '']) {
      const p: Record<string, unknown> = { pdId: bad, keyWord: 'x' };
      wrapHerpParamPayload('InventoryQueryList', p);
      expect(p).toEqual({ param: { keyWord: 'x' } });
    }
    // param có sẵn / action khác: không đụng.
    const ready: Record<string, unknown> = { param: { pdId: 9 }, pdId: '1' };
    wrapHerpParamPayload('InventoryQueryList', ready);
    expect(ready).toEqual({ param: { pdId: 9 }, pdId: '1' });
    const other: Record<string, unknown> = { pdId: '1', srm: 'x' };
    wrapHerpParamPayload('WarehouseStorage', other);
    expect(other).toEqual({ pdId: '1', srm: 'x' });
    // BFF thật gọi helper sau sanitize, ReceiptMain giữ nguyên.
    const bff = read('src/lib/herp-bff.ts');
    expect(bff).toContain('wrapHerpParamPayload(action, payload);');
    expect(bff).toContain("action === 'ReceiptMain'");
  });

  it('BFF wrap thong-ke: ksjzsj/jsjzsj/srm vào param, tên phẳng cũ không qua', () => {
    const payload: Record<string, unknown> = {
      warehouseId: 'K1', ksjzsj: '2026-12-01', jsjzsj: '2026-12-19',
      srm: 'gac', page: 1, rows: 20,
    };
    wrapHerpParamPayload('PsiStatistics', payload);
    expect(payload).toEqual({
      warehouseId: 'K1', page: 1, rows: 20,
      param: { ksjzsj: '2026-12-01', jsjzsj: '2026-12-19', srm: 'gac' },
    });
    // Tên cũ kssj/jssj/keyWord không thuộc DTO: helper không bọc bịa.
    const legacy: Record<string, unknown> = { kssj: '2026-12-01', keyWord: 'gac' };
    wrapHerpParamPayload('PsiStatistics', legacy);
    expect(legacy).toEqual({ kssj: '2026-12-01', keyWord: 'gac' });
  });

  it('searchFields khớp DTO, rowActions pdId từ search, columns giữ nguyên', () => {
    const kiem = read('src/app/kho/kiem-ke/page.tsx');
    // dot-1440: thêm checkbox autoCarryDown (excludeFromSearch).
    expect(searchNames(kiem)).toEqual(['warehouseId', 'pdId', 'keyWord', 'autoCarryDown']);
    expect(kiem).not.toContain("name: 'kssj'");
    expect(kiem).not.toContain("name: 'jssj'");
    expect(kiem).toContain("action: 'InventoryQueryList', columns: INVENTORY_COLUMNS");
    expect(kiem).toContain(
      "{ label: 'Hủy kiểm kê', action: 'CancelInventory', paramsFromSearch: { pdId: 'pdId' }, numberParams: ['pdId']",
    );
    // dot-1440: autoCarryDown từ checkbox gốc mặc định '1', không '=0' cố định.
    expect(kiem).toContain(
      "{ label: 'Kết thúc kiểm kê', action: 'EndInventory', paramsFromSearch: { pdId: 'pdId', autoCarryDown: 'autoCarryDown' }, numberParams: ['pdId']",
    );
    expect(kiem).not.toContain("autoCarryDown: '=0'");
    expect(kiem).not.toContain("params: { pdId: 'pdId' }");
    // dot-1431: nút toolbar 'Ngày kiểm kê' workaround bỏ, InventoryDates
    // thành nguồn select pdId (khóa ở dot1431 test).
    expect(kiem).not.toContain("{ label: 'Ngày kiểm kê', action: 'InventoryDates' }");
    expect(kiem).toContain("optionsAction: 'InventoryDates'");

    const thong = read('src/app/kho/thong-ke/page.tsx');
    expect(searchNames(thong)).toEqual(['warehouseId', 'ksjzsj', 'jsjzsj', 'srm']);
    expect(thong).not.toContain("name: 'kssj'");
    expect(thong).not.toContain("name: 'keyWord'");
    expect(thong).toContain("action: 'PsiStatistics', columns: PSI_STATISTICS_COLUMNS");

    // HerpViews: paramsFromSearch đọc search state, chặn trống, ép số.
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('paramsFromSearch?: Record<string, string>;');
    expect(views).toContain('const raw = (search[src] ?? \'\').trim();');
    expect(views).toContain('payload[param] = a.numberParams?.includes(param) ? Number(raw) : raw;');
    expect(views).toContain('Vui lòng nhập ${label} trước khi thực hiện thao tác này');
  });
});
