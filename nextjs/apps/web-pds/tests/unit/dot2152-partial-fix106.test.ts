import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { stockPageState } from '@/components/StockSearch';

/**
 * dot-2152 partial-fix106 (verify146): StockSearch pharmacies/notes
 * từng `(Array.isArray(...) ? ... : []).filter(...)` — ok:true mà
 * payload lạ thành [] rồi select hiện "Chưa có kho được gán" giả
 * (bảng vẫn có tồn của kho) và ghi chú giới hạn dữ liệu biến mất.
 * Spec: .NET PDS.API PharmacyDrugStorage/PharmacyDepartmentList
 * SUCCESS kèm data = GetUserPharmacyDepartmentList (List); BFF
 * /api/pds/stock ok:true luôn trả pharmacies =
 * toSelectOptions(...).map({code, name}) — mảng object, code chuỗi
 * không rỗng đã khử trùng, name chuỗi không rỗng (label||value),
 * chưa gán kho + không gửi yfbm thì 422 — và notes mảng chuỗi cố
 * định không rỗng. [] pharmacies thật (gửi yfbm tường minh) giữ.
 */
const page = (over: Record<string, unknown> = {}) => ({
  ok: true,
  rows: [],
  total: 0,
  page: 1,
  pageSize: 15,
  totalPages: 1,
  kho: { code: '18', name: 'Kho 18' },
  pharmacies: [
    { code: '18', name: 'Kho 18' },
    { code: '19', name: 'Kho 19' },
  ],
  counts: { medicinesTotal: 300, stockRows: 216, low: 3, zero: 1, frozen: 2 },
  lowThreshold: 10,
  notes: ['Tồn theo đơn vị nhỏ.', 'Không có lô/hạn dùng.'],
  ...over,
});

describe('dot-2152 StockSearch pharmacies/notes fail-closed, không rỗng giả', () => {
  it('payload đúng-spec giữ nguyên; [] pharmacies thật giữ nguyên', () => {
    expect(stockPageState(page(), 1, 10)?.pharmacies).toEqual([
      { code: '18', name: 'Kho 18' },
      { code: '19', name: 'Kho 19' },
    ]);
    expect(stockPageState(page(), 1, 10)?.notes).toEqual([
      'Tồn theo đơn vị nhỏ.',
      'Không có lô/hạn dùng.',
    ]);
    expect(stockPageState(page({ pharmacies: [] }), 1, 10)?.pharmacies).toEqual([]);
  });

  it('pharmacies không phải mảng -> null (lỗi tường minh), không "Chưa có kho" giả', () => {
    for (const bad of [undefined, null, {}, '18', 0, true]) {
      expect(stockPageState(page({ pharmacies: bad }), 1, 10), String(bad)).toBeNull();
    }
  });

  it('phần tử pharmacies rác/thiếu mã/trùng mã/thiếu tên -> null, không lọc bỏ kho thật', () => {
    for (const bad of [
      [null],
      ['18'],
      [[{ code: '18', name: 'Kho 18' }]],
      [{ code: '18', name: 'Kho 18' }, null],
      [{ code: { x: 1 }, name: 'Kho rác' }],
      [{ code: ['18'], name: 'Kho rác' }],
      [{ code: 18, name: 'Kho 18' }],
      [{ code: '  ', name: 'Kho trắng' }],
      [{ code: 'Infinity', name: 'Kho rác' }],
      [{ name: 'Thiếu mã' }],
      [{ code: '18' }],
      [{ code: '18', name: '' }],
      [{ code: '18', name: { x: 1 } }],
      [
        { code: '18', name: 'Kho 18' },
        { code: ' 18 ', name: 'Kho trùng' },
      ],
    ]) {
      expect(stockPageState(page({ pharmacies: bad }), 1, 10), JSON.stringify(bad)).toBeNull();
    }
  });

  it('notes không phải mảng chuỗi không rỗng -> null, không mất ghi chú im lặng', () => {
    for (const bad of [
      undefined,
      null,
      {},
      'ghi chú',
      0,
      [42],
      [null],
      [{ x: 1 }],
      [['ghi chú']],
      [''],
      ['  '],
      ['ghi chú thật', null],
    ]) {
      expect(stockPageState(page({ notes: bad }), 1, 10), JSON.stringify(bad)).toBeNull();
    }
  });

  it('spec lock: BFF stock pharmacies/notes + .NET PharmacyDepartmentList List', () => {
    const route = readFileSync(join(process.cwd(), 'src/app/api/pds/stock/route.ts'), 'utf8');
    expect(route).toContain(").map((o) => ({ code: o.value, name: o.label }));");
    expect(route).toContain('notes: [');
    expect(route).toContain("'Tài khoản chưa được gán kho/nhà thuốc nào'");
    const api = readFileSync(
      join(
        process.cwd(),
        '../../../Newtouch.HIS.PDS/Newtouch.PDS.API/Controllers/PharmacyDrugStorageController.cs',
      ),
      'utf8',
    );
    expect(api).toContain(
      'resp.data = _sysUserDmnService.GetUserPharmacyDepartmentList(req.OrganizeId, userId);',
    );
  });

  it('không còn nuốt pharmacies/notes bằng Array.isArray(...) ? ... : [] (source lock)', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/StockSearch.tsx'), 'utf8');
    expect(src).not.toContain('Array.isArray(raw.pharmacies) ? raw.pharmacies : []');
    expect(src).not.toContain('Array.isArray(raw.notes) ? raw.notes : []');
    expect(src).toContain('if (!Array.isArray(raw.pharmacies) || !Array.isArray(raw.notes)) return null;');
  });
});
