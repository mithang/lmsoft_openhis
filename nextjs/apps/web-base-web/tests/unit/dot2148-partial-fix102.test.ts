import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseChargeCategoryRows } from '@/lib/charge-category-rows';

/**
 * dot-2148 partial-fix102 (verify142): ChargeFeeBrowse từng
 * `Array.isArray(json.data) ? json.data.filter(object) : []` —
 * ok:true mà data lạ thành "Không tìm thấy nhóm thu phí nào" giả,
 * dòng hỏng bị lọc bỏ làm đếm thiếu.
 * Spec đối chiếu: .NET GetChargeCategoryAsync SUCCESS kèm
 * Data=List<SysChargeCategoryVO> (null là FAIL); BFF
 * nhom-thu-phi-manage trả { ok:true, data: rows } với rows từ
 * typedRows(ChargeCategorySchema) — luôn mảng object.
 * Fix: parseChargeCategoryRows fail-closed; [] thật giữ nguyên.
 */
describe('dot-2148 ChargeFeeBrowse data lạ fail-closed, không rỗng giả', () => {
  it('[] thật (không khớp keyword) giữ nguyên rỗng', () => {
    expect(parseChargeCategoryRows([])).toEqual([]);
  });

  it('mảng object hợp lệ giữ nguyên dòng', () => {
    const rows = [
      { dlCode: '04', dlmc: 'Phí xét nghiệm', mzzybz: '0' },
      { dlCode: '05', dlmc: null },
    ];
    expect(parseChargeCategoryRows(rows)).toEqual(rows);
  });

  it('data không phải mảng -> ném lỗi, không [] giả', () => {
    for (const bad of [undefined, null, {}, { rows: [] }, '04', 0, true]) {
      expect(() => parseChargeCategoryRows(bad), String(bad)).toThrow(
        'Dữ liệu nhóm thu phí không hợp lệ',
      );
    }
  });

  it('dòng không phải object -> ném lỗi, không lọc bỏ đếm thiếu', () => {
    for (const bad of [[null], ['04'], [42], [[{ dlCode: '04' }]], [{ dlCode: '04' }, null]]) {
      expect(() => parseChargeCategoryRows(bad)).toThrow('Dữ liệu nhóm thu phí không hợp lệ');
    }
  });

  it('component dùng parser, không còn set trần Array.isArray(json.data)', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/ChargeFeeBrowse.tsx'), 'utf8');
    expect(src).toContain('parseChargeCategoryRows(json.data)');
    expect(src).not.toContain('Array.isArray(json.data)');
    expect(src).toContain('setCategories(rows)');
  });
});
