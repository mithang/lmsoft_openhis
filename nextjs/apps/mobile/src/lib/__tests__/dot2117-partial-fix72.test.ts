import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DrugFormulationUsageRowsSchema, DrugUsageRowsSchema } from '../base-api';

// dot-2117 (partial-fix72) lọc dòng rác lặng; dot-2286
// (partial-fix238) đảo sang strict fail-closed: GetMediUsageList/
// GetDrugFormulationUsageList SUCCESS vô điều kiện, service luôn
// trả List (không nhánh null) — dòng rác/thiếu field bắt buộc là
// lệch spec, không còn bị bỏ lặng.
describe('dot-2117 mobile base-api typed rows guard (partial-fix72)', () => {
  it('DrugUsage: dòng thật giữ guard field cũ, dòng rác/thiếu yfId/yfCode/yfmc fail', () => {
    const rows = DrugUsageRowsSchema.parse([
      { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc', py: {}, px: Infinity },
      { yfId: '3', yfCode: '00003', yfmc: 'Uong', px: -2, yplx: 1 },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ yfId: '1', py: null, px: null });
    expect(rows[1]).toMatchObject({ yfId: '3', px: -2, yplx: '1' });
    const good = { yfId: '1', yfCode: '00001', yfmc: 'Sac truoc' };
    for (const junk of [null, 5, 'x', [1], true, { yfCode: '2', yfmc: 'Thieu id' }, {}]) {
      expect(DrugUsageRowsSchema.safeParse([good, junk]).success).toBe(false);
    }
  });
  it('DrugFormulation: object thật giữ guard nullable cũ, non-object fail', () => {
    expect(DrugFormulationUsageRowsSchema.parse([
      { jxCode: 33, yfCode: '008' }, { jxCode: {}, yfCode: true },
    ])).toEqual([
      expect.objectContaining({ jxCode: '33', yfCode: '008' }),
      expect.objectContaining({ jxCode: null, yfCode: null }),
    ]);
    for (const junk of [null, 'x', 5, [1], true]) {
      expect(DrugFormulationUsageRowsSchema.safeParse([{ jxCode: '1' }, junk]).success).toBe(false);
    }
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
  it('base-api không còn lọc dòng rác lặng (dot-2286)', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/base-api.ts'), 'utf8');
    expect(src).not.toContain('rows.filter(');
    expect(src).not.toContain('flatMap');
    expect(src).toContain('return z.array(rowSchema);');
  });
});
