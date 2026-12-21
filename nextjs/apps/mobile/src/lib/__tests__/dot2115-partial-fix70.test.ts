import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BaseApiMenuRowsSchema, BaseApiRowsSchema } from '../base-api';

// dot-2115 (partial-fix70) lọc dòng rác lặng; dot-2286
// (partial-fix238) đảo sang strict fail-closed theo spec .NET:
// org/depart luôn List (không nhánh null), riêng menu
// Data=null+SUCCESS là rỗng thật -> BaseApiMenuRowsSchema.
describe('dot-2115 mobile base-api rows guard (partial-fix70)', () => {
  it('dòng rác fail-closed, dòng object thật + rỗng thật giữ nguyên', () => {
    expect(BaseApiRowsSchema.parse([{ id: '1' }, { id: '2' }]))
      .toEqual([{ id: '1' }, { id: '2' }]);
    expect(BaseApiRowsSchema.parse([])).toEqual([]);
    for (const junk of [null, 5, 'x', [1], true]) {
      expect(BaseApiRowsSchema.safeParse([{ id: '1' }, junk]).success).toBe(false);
    }
    for (const bad of [null, undefined, {}, 'x', 5]) {
      expect(BaseApiRowsSchema.safeParse(bad).success).toBe(false);
    }
  });
  it('menu null là rỗng thật, dòng rác vẫn fail; strict rows null fail', () => {
    expect(BaseApiMenuRowsSchema.parse(null)).toEqual([]);
    expect(BaseApiMenuRowsSchema.parse([])).toEqual([]);
    // dot-2335: menu typed SysModuleVO — id/name/zt bắt buộc.
    expect(BaseApiMenuRowsSchema.parse([{ id: 'm1', name: 'Menu', zt: '1' }]))
      .toEqual([{ id: 'm1', name: 'Menu', zt: '1' }]);
    expect(
      BaseApiMenuRowsSchema.safeParse([{ id: 'm1', name: 'Menu', zt: '1' }, null]).success,
    ).toBe(false);
    for (const bad of [undefined, {}, 'x', 5]) {
      expect(BaseApiMenuRowsSchema.safeParse(bad).success).toBe(false);
    }
    expect(BaseApiRowsSchema.safeParse(null).success).toBe(false);
  });
  it('base-api không còn mảng object-rỗng passthrough trần', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/base-api.ts'), 'utf8');
    expect(src).not.toContain('z.array(z.object({}).passthrough())');
  });
});
