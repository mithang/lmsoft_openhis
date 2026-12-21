import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DrugFormulationUsageRowsSchema, DrugUsageRowsSchema } from '../base-api';

// dot-2117 (partial-fix72): BaseAPI z.array(XSchema) strict còn trần
// — 1 dòng rác/thiếu field bắt buộc vỡ cả danh sách thuốc. Backend
// HIS.BaseAPI SystemController: List<DrugUsageEntity>/
// List<DrugFormulationUsageVO>.
describe('dot-2117 mobile base-api typed rows guard (partial-fix72)', () => {
  it('DrugUsage: lọc dòng rác/thiếu yfId/yfCode/yfmc, giữ dòng thật + guard field cũ', () => {
    const rows = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: {}, px: Infinity },
      null, 5, 'x', [1], true,
      { yfCode: '2', yfmc: 'Thieu id' },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: 1 },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ yfId: '1', py: null, px: null });
    expect(rows[1]).toMatchObject({ yfId: '3', px: -2, yplx: '1' });
  });
  it('DrugFormulation: lọc non-object, object thật giữ guard nullable cũ', () => {
    expect(DrugFormulationUsageRowsSchema.parse([
      { jxCode: 33, yfCode: '008' }, null, 'x', { jxCode: {}, yfCode: true },
    ])).toEqual([
      expect.objectContaining({ jxCode: '33', yfCode: '008' }),
      expect.objectContaining({ jxCode: null, yfCode: null }),
    ]);
  });
  it('data không phải mảng fail-closed, mảng rỗng giữ rỗng', () => {
    for (const schema of [DrugUsageRowsSchema, DrugFormulationUsageRowsSchema]) {
      expect(schema.parse([])).toEqual([]);
      for (const bad of [null, undefined, {}, 'x', 5]) {
        expect(schema.safeParse(bad).success).toBe(false);
      }
      expect(schema.safeParse([null, 5, 'x']).success).toBe(false);
    }
  });
  it('base-api không còn z.array strict trần của BaseAPI', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/base-api.ts'), 'utf8');
    expect(src).not.toContain('z.array(DrugUsageSchema)');
    expect(src).not.toContain('z.array(DrugFormulationUsageSchema)');
  });
});
