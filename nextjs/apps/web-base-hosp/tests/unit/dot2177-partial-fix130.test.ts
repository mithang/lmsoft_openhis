import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { empowermentFromRows, normalizeRows } from '@/components/BaseCrudClient';

/**
 * dot-2177 partial-fix130 (web-base-hosp, verify170):
 * BaseCrudClient.normalizeRows trước đây lọc lặng dòng không-object
 * (dot-2053), total/records hỏng lùi số dòng + Math.max tổng giả
 * (dot-2107), data null/scalar/object cây -> rỗng/thiếu giả.
 * Đối chiếu spec: BFF /api/base (base-bff/base-api/base-actions) —
 * 50 listAction 'paged' -> BasePagedSchema {rows:[object],total,
 * page,records nguyên >= rows.length} (backend Paged():
 * records=Pagination.records tổng bản ghi, total=tổng trang;
 * EmptyPaged rows=[]/records=0), 3 listAction 'rows' + empowerment
 * SysMedicine_GetAllYfbm/GetEmpowermentPharmacyDepartment -> mảng
 * object, 'any' duy nhất ReportManagement_GetReportTree ->
 * List<TreeRow> mảng object (BaseController.Sys2). Object cây đơn
 * children/entityJson là shape web .NET gốc, API phẳng hóa TreeRow
 * nên không producer nào trả qua BFF. Lệch spec -> ném lỗi tường
 * minh (load/openEmpowerment/saveEmpowerment đều catch hiện
 * error), [] thật + đúng spec giữ nguyên.
 */
describe('dot-2177 web-base-hosp normalizeRows fail-closed', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

  it('đúng spec giữ nguyên: mảng object, [] thật, paged records>=rows, chuỗi nguyên', () => {
    expect(normalizeRows([{ Id: 1 }, { Id: 2 }])).toEqual({
      rows: [{ Id: 1 }, { Id: 2 }],
      total: 2,
    });
    expect(normalizeRows([])).toEqual({ rows: [], total: 0 });
    expect(normalizeRows({ rows: [], total: 0, page: 1, records: 0 })).toEqual({
      rows: [],
      total: 0,
    });
    expect(
      normalizeRows({ rows: [{ Id: 1 }], total: 3, page: 1, records: 42 }),
    ).toEqual({ rows: [{ Id: 1 }], total: 42 });
    expect(normalizeRows({ rows: [{ Id: 1 }, { Id: 2 }], records: 2 }).total).toBe(2);
    expect(normalizeRows({ rows: [{ Id: 1 }], records: ' 42 ' }).total).toBe(42);
    expect(normalizeRows({ rows: [{ Id: 1 }], total: 1 }).total).toBe(1);
  });

  it('dòng rác -> lỗi cả mảng lẫn {rows}, toàn rác không rỗng giả', () => {
    for (const bad of [null, 'x', 5, true, ['y'], undefined]) {
      expect(() => normalizeRows([{ Id: 1 }, bad])).toThrow('dòng dữ liệu không hợp lệ');
      expect(() => normalizeRows({ rows: [bad], records: 1 })).toThrow(
        'dòng dữ liệu không hợp lệ',
      );
    }
    expect(() => normalizeRows([null, 'x'])).toThrow('dòng dữ liệu không hợp lệ');
  });

  it('data không mảng/{rows} -> lỗi, không rỗng giả (kể cả object cây đơn)', () => {
    for (const bad of [
      null,
      undefined,
      'x',
      5,
      true,
      { Id: 1 },
      { rows: 'x', records: 1 },
      { children: [{ Id: 1, Name: 'a' }], entityJson: '{"Id":0}' },
    ]) {
      expect(() => normalizeRows(bad)).toThrow('không phải danh sách');
    }
  });

  it('records/total hỏng, thiếu hoặc < rows.length -> lỗi, không tổng giả', () => {
    const rows = [{ Id: 1 }, { Id: 2 }];
    for (const bad of [
      {},
      true,
      [],
      'abc',
      '',
      -1,
      2.5,
      1e21,
      Number.POSITIVE_INFINITY,
      Number.NaN,
      '9'.repeat(400),
      0,
      1,
    ]) {
      expect(() => normalizeRows({ rows, records: bad })).toThrow(
        'tổng số bản ghi không hợp lệ',
      );
    }
    expect(() => normalizeRows({ rows })).toThrow('tổng số bản ghi không hợp lệ');
    expect(() => normalizeRows({ rows, records: null, total: null })).toThrow(
      'tổng số bản ghi không hợp lệ',
    );
  });

  it('empowermentFromRows: [] thật qua, dòng rác ném thay selected thiếu giả', () => {
    expect(empowermentFromRows([], [])).toEqual({ depts: [], selected: [] });
    expect(
      empowermentFromRows([{ yfbmCode: 'KD1' }], [{ yfbmCode: 'KD1' }]).selected,
    ).toEqual(['KD1']);
    expect(() => empowermentFromRows([null], [])).toThrow('dòng dữ liệu không hợp lệ');
    expect(() => empowermentFromRows([], ['KD1'])).toThrow('dòng dữ liệu không hợp lệ');
    expect(() => empowermentFromRows(null, [])).toThrow('không phải danh sách');
  });

  it('caller catch hiện lỗi + không còn lọc/Math.max/rỗng giả trong normalizeRows', () => {
    const s = read('src/components/BaseCrudClient.tsx');
    expect(s).toContain('const norm = normalizeRows(data);');
    expect(s).toContain("setError(friendlyErrorMessage(e, 'Không tải được dữ liệu'))");
    expect(s).toContain("setError(friendlyErrorMessage(e, 'Không tải được ủy quyền khoa dược'))");
    expect(s).not.toContain('Math.max(total, rows.length)');
    expect(s).not.toContain('const { children, entityJson, ...rest }');
    expect(s).toContain("throw new Error('máy chủ trả dòng dữ liệu không hợp lệ.')");
    expect(s).toContain("throw new Error('máy chủ trả tổng số bản ghi không hợp lệ.')");
    expect(s).toContain("throw new Error('máy chủ trả dữ liệu không phải danh sách.')");
  });
});
