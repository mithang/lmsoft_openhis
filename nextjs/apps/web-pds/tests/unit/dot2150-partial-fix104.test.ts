import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseMedicinePickRows, parsePharmacyDeptResult } from '@/lib/pharmacy-dept-result';

/**
 * dot-2150 partial-fix104 (verify144): PharmacyDeptSearch từng
 * `Array.isArray(json.rows) ? json.rows.filter(object) : []` và
 * `Array.isArray(json.notes) ? json.notes : []` — ok:true mà payload
 * lạ thành "Không tìm thấy thuốc"/"chưa được ủy quyền" giả, dòng
 * hỏng bị lọc bỏ đếm thiếu, total trần không đối chiếu rows.
 * Spec: .NET EmpowermentPharmacyDepartmentQuery SUCCESS kèm
 * List<SysPharmacyDepartmentVEntity>; BFF pharmacy-departments
 * rows từ typedRows + total=rows.length + notes mảng chuỗi +
 * drug object|null + ypId chuỗi số; BFF medicines rows từ
 * paginateRows(map) — luôn mảng object. [] thật giữ nguyên.
 */
const dept = (over: Record<string, unknown> = {}) => ({
  ok: true,
  ypId: '980',
  drug: { ypId: 980, ypCode: 'A1', ypmc: 'Thuốc A', ypgg: null, zxdw: null },
  rows: [{ yfbmId: 1, yfbmmc: 'Nhà thuốc', yfbmCode: 'NT', mzzybz: '1', yjbmjb: 1, ksCode: null, zt: '1' }],
  total: 1,
  notes: ['ghi chú'],
  ...over,
});

describe('dot-2150 PharmacyDeptSearch payload lạ fail-closed, không rỗng giả', () => {
  it('[] thật giữ nguyên rỗng (cả picks lẫn dept, drug null)', () => {
    expect(parseMedicinePickRows([])).toEqual([]);
    expect(parsePharmacyDeptResult(dept({ rows: [], total: 0, drug: null }))).toEqual({
      ypId: '980',
      drug: null,
      rows: [],
      total: 0,
      notes: ['ghi chú'],
    });
  });

  it('payload đúng-spec giữ nguyên dòng', () => {
    expect(parseMedicinePickRows([{ ypId: 980, ypCode: 'A1' }, { ypId: null }])).toHaveLength(2);
    expect(parsePharmacyDeptResult(dept()).rows).toHaveLength(1);
  });

  it('rows không phải mảng -> ném lỗi, không [] giả', () => {
    for (const bad of [undefined, null, {}, '980', 0, true]) {
      expect(() => parseMedicinePickRows(bad), String(bad)).toThrow('Dữ liệu danh mục thuốc không hợp lệ');
      expect(() => parsePharmacyDeptResult(dept({ rows: bad, total: 0 }))).toThrow(
        'Dữ liệu bộ phận nhà thuốc không hợp lệ',
      );
    }
  });

  it('dòng không phải object -> ném lỗi, không lọc bỏ đếm thiếu', () => {
    for (const bad of [[null], ['A1'], [42], [[{ ypId: 980 }]], [{ ypId: 980 }, null]]) {
      expect(() => parseMedicinePickRows(bad)).toThrow('Dữ liệu danh mục thuốc không hợp lệ');
    }
    expect(() => parsePharmacyDeptResult(dept({ rows: [{ yfbmId: 1 }, null], total: 2 }))).toThrow(
      'Dữ liệu bộ phận nhà thuốc không hợp lệ',
    );
  });

  it('total/notes/drug/ypId lệch spec -> ném lỗi', () => {
    for (const over of [
      { total: 2 },
      { total: '1' },
      { notes: 'ghi chú' },
      { notes: [42] },
      { notes: undefined },
      { drug: 'Thuốc A' },
      { drug: [] },
      { ypId: 980 },
      { ypId: 'x' },
      { ypId: undefined },
    ]) {
      expect(() => parsePharmacyDeptResult(dept(over)), JSON.stringify(over)).toThrow(
        'Dữ liệu bộ phận nhà thuốc không hợp lệ',
      );
    }
    expect(() => parsePharmacyDeptResult(null)).toThrow('Dữ liệu bộ phận nhà thuốc không hợp lệ');
  });

  it('component dùng parser, không còn set trần Array.isArray(json.rows/notes)', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/PharmacyDeptSearch.tsx'), 'utf8');
    expect(src).toContain('parseMedicinePickRows(json.rows)');
    expect(src).toContain('parsePharmacyDeptResult(json)');
    expect(src).not.toContain('Array.isArray(json.rows)');
    expect(src).not.toContain('Array.isArray(json.notes)');
  });
});
