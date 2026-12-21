import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractCatalogRows } from '@/lib/drug-dictionary';

/**
 * dot-2174 partial-fix127 (web-base-hosp): extractCatalogRows +
 * DutyDoctors trước đây lọc lặng dòng không-object (dot-2137) ->
 * thiếu giả/rỗng giả. Đối chiếu BFF: catalogOk (danh-muc/*,
 * bac-si-theo-chuc-vu DutyStaffSchema zod passthrough) trả
 * {ok:true,data:[dòng object]}; /api/drug-formulations data mảng
 * object; /api/drug-usage data {rows:[object]}. Dòng null/chuỗi/
 * số/mảng là vi phạm hợp đồng -> fail-closed: extractCatalogRows
 * null (CatalogClient ném 'không phải danh sách'), DutyDoctors ném
 * 'dòng dữ liệu không hợp lệ' -> ErrorState. [] thật giữ nguyên
 * (DutyDoctors vendor luôn rỗng vẫn hiện trạng thái rỗng).
 */
describe('dot-2174 web-base-hosp extractCatalogRows/DutyDoctors fail-closed', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

  it('extractCatalogRows: dòng rác -> null cả 2 dạng, [] thật và dòng object nguyên vẹn', () => {
    expect(extractCatalogRows({ ok: true, data: [{ a: 1 }, { b: 2 }] })).toEqual([{ a: 1 }, { b: 2 }]);
    expect(extractCatalogRows({ ok: true, data: { rows: [{ a: 1 }], total: 1 } })).toEqual([{ a: 1 }]);
    expect(extractCatalogRows({ ok: true, data: [] })).toEqual([]);
    expect(extractCatalogRows({ ok: true, data: { rows: [], total: 0 } })).toEqual([]);
    for (const bad of [null, 'x', 5, true, ['y'], undefined]) {
      expect(extractCatalogRows({ ok: true, data: [{ a: 1 }, bad] })).toBeNull();
      expect(extractCatalogRows({ ok: true, data: { rows: [bad] } })).toBeNull();
    }
    // Toàn rác không thành rỗng giả.
    expect(extractCatalogRows({ ok: true, data: [null, 'x'] })).toBeNull();
    expect(extractCatalogRows({ ok: true, data: 'x' })).toBeNull();
    expect(extractCatalogRows(null)).toBeNull();
  });

  it('DutyDoctors: không lọc lặng, dòng rác ném lỗi tường minh, [] giữ trạng thái rỗng', () => {
    const s = read('src/components/DutyDoctors.tsx');
    expect(s).not.toContain('.filter(');
    expect(s).toContain('body?.ok !== true');
    expect(s).toContain("if (!Array.isArray(body.data)) throw new Error('máy chủ trả dữ liệu không phải danh sách.')");
    expect(s).toContain('.every(');
    expect(s).toContain("throw new Error('máy chủ trả dòng dữ liệu không hợp lệ.')");
    expect(s).toContain('setRows(body.data as Row[])');
    expect(s).toContain('rows.length === 0');
    expect(s).toContain('duty-doctors-empty');
    expect(s).toContain('duty-doctors-error');
  });

  it('CatalogClient: extractCatalogRows null -> lỗi tường minh, không rỗng giả', () => {
    const s = read('src/components/CatalogClient.tsx');
    expect(s).toContain('const rows = extractCatalogRows(body);');
    expect(s).toContain("if (!rows) throw new Error('máy chủ trả dữ liệu không phải danh sách.')");
  });
});
