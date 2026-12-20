import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { filterByKeyword } from '@/lib/pds-parity';
import { filterGroups, normalizeGroups } from '@/lib/sys-dictionary';

/** dot-2069 partial-fix30: tìm kiếm String(v) biến mảng ['abc']/bool/Infinity/object-toString thành khớp giả. Chỉ chuỗi thật + số hữu hạn mới tìm được. */
describe('dot-2069 PDS tìm kiếm không ép kiểu rác', () => {
  it('filterByKeyword: mảng/bool/Infinity/object không khớp giả, chuỗi/số thật vẫn khớp', () => {
    const rows = [
      { name: ['paracetamol'] },
      { name: true },
      { name: Infinity },
      { name: { toString: () => 'paracetamol' } },
      { name: 'Paracetamol 500mg' },
      { name: 500 },
    ] as unknown as Record<string, unknown>[];
    expect(filterByKeyword(rows, 'paracetamol', ['name'])).toHaveLength(1);
    expect(filterByKeyword(rows, 'true', ['name'])).toHaveLength(0);
    expect(filterByKeyword(rows, 'infinity', ['name'])).toHaveLength(0);
    expect(filterByKeyword(rows, '500', ['name'])).toHaveLength(2);
  });

  it('filterGroups: code bool/Infinity/mảng không khớp giả', () => {
    const groups = normalizeGroups([
      { type: 'A', items: [{ name: 'x', code: true as unknown as string, zt: '1' }] },
      { type: 'B', items: [{ name: 'y', code: ['001'] as unknown as string, zt: '1' }] },
      { type: 'C', items: [{ name: 'z', code: '001', zt: '1' }] },
    ]);
    expect(filterGroups(groups, 'true')).toHaveLength(0);
    expect(filterGroups(groups, '001').map((g) => g.type)).toEqual(['C']);
  });

  it('ParityPanel lọc client không String(ô ?? "") thô', () => {
    const src = readFileSync('src/components/ParityPanel.tsx', 'utf8');
    expect(src).not.toContain("String((r as Row)[c.key] ?? '')");
  });
});
