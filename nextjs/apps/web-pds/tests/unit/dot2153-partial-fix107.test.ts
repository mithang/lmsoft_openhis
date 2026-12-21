import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stockDeptRows } from '@/components/StockSearch';

/**
 * dot-2153 partial-fix107 (verify147): residual verify146 —
 * StockSearch.stockDeptRows (nhánh Xem chi tiết ->
 * /api/pds/pharmacy-departments) vẫn trả [] khi rows không phải
 * mảng và lọc bỏ phần tử rác, nên ok:true payload lạ hiện "chưa
 * được ủy quyền cho dược nào (rỗng thật)" giả hoặc đếm thiếu.
 * Spec: .NET PDS.API PharmacyDepartment/
 * EmpowermentPharmacyDepartmentQuery SUCCESS kèm
 * data = SelectEmpowermentYfbmByYp (List, rỗng thật khi chưa ủy
 * quyền); BFF pharmacy-departments ok:true luôn trả
 * rows = departments từ typedRows(PharmacyDeptSchema) — mảng
 * object — và total = rows.length. PharmacyDeptSearch cùng
 * endpoint đã fail-closed dot-2150. [] thật giữ nguyên; field
 * trong dòng object vẫn chuẩn hoá như dot-2127 (schema BFF cho
 * phép null/thiếu từng field).
 */
const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const deptRow = {
  yfbmId: 1,
  yfbmmc: 'Nhà thuốc A',
  yfbmCode: 'NT01',
  mzzybz: '1',
  yjbmjb: 1,
  ksCode: null,
  zt: '1',
};

describe('dot-2153 stockDeptRows fail-closed, không rỗng giả', () => {
  it('[] thật giữ nguyên rỗng; dòng đúng-spec giữ nguyên', () => {
    expect(stockDeptRows([])).toEqual([]);
    expect(stockDeptRows([deptRow])).toEqual([deptRow]);
    expect(stockDeptRows([deptRow, { ...deptRow, yfbmId: 2, yfbmCode: 'NT02' }])).toHaveLength(2);
  });

  it('rows không phải mảng -> null, không "chưa được ủy quyền" giả', () => {
    for (const bad of [undefined, null, {}, 'NT01', 0, true]) {
      expect(stockDeptRows(bad), String(bad)).toBeNull();
    }
  });

  it('phần tử không phải object -> null, không lọc bỏ đếm thiếu', () => {
    for (const bad of [[null], ['NT01'], [42], [[deptRow]], [deptRow, null], [null, deptRow]]) {
      expect(stockDeptRows(bad)).toBeNull();
    }
  });

  it('field dòng object vẫn chuẩn hoá dot-2127, không bịa danh tính', () => {
    expect(
      stockDeptRows([
        { yfbmId: '7', yfbmmc: ' Nhà thuốc A ', yfbmCode: 'NT01', mzzybz: '1', yjbmjb: 2, ksCode: { x: 1 }, zt: 1 },
        {},
      ]),
    ).toEqual([
      { yfbmId: 7, yfbmmc: 'Nhà thuốc A', yfbmCode: 'NT01', mzzybz: '1', yjbmjb: 2, ksCode: null, zt: '1' },
      { yfbmId: null, yfbmmc: null, yfbmCode: null, mzzybz: null, yjbmjb: null, ksCode: null, zt: null },
    ]);
  });

  it('spec lock: BFF rows từ typedRows + total=rows.length, .NET List', () => {
    const bff = read('src/app/api/pds/pharmacy-departments/route.ts');
    expect(bff).toContain('rows: departments');
    expect(bff).toContain('total: departments.length');
    const api = read('src/lib/pds-api.ts');
    expect(api).toContain('typedRows(PharmacyDeptSchema)');
    const net = readFileSync(
      join(process.cwd(), '../../../Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyDepartmentController.cs'),
      'utf8',
    );
    expect(net).toContain('resp.data = _sysPharmacyDepartmentDmnService.SelectEmpowermentYfbmByYp(req.ypId, req.organizeId);');
  });

  it('caller fail-closed: null -> deptError, không setDepts trần/rỗng giả', () => {
    const src = read('src/components/StockSearch.tsx');
    expect(src).toContain('const deptRows = json?.ok === true ? stockDeptRows(json.rows) : null;');
    expect(src).toContain('if (!res.ok || !deptRows) setDeptError(');
    expect(src).toContain('else setDepts(deptRows);');
    expect(src).not.toContain('setDepts(stockDeptRows(json.rows))');
    expect(src).not.toContain('if (!Array.isArray(raw)) return [];');
    expect(src).not.toContain('raw.filter(isRecord)');
  });
});
