import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { antibioticFormFromKss, conditionalPreloadValue, dateInputValue } from '@/components/BaseCrudClient';
// dot-2052 partial-fix16: preload/init Base HOSP không nạp object/
// bool/không hữu hạn thành '[object Object]'/'Infinity' rồi lưu đè.
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
describe('dot-2052 Base HOSP preload guard', () => {
  it('conditionalPreloadValue object/không hữu hạn -> mặc định, scalar giữ', () => {
    const f = { name: 'ypsxCode', label: 'x', defaultValue: '9', preloadFrom: 'rel_value', showWhen: { field: 'rel_lxcode', equals: '1' } } as never;
    expect(conditionalPreloadValue(f, { rel_lxcode: '1', rel_value: { a: 1 } })).toBe('9');
    expect(conditionalPreloadValue(f, { rel_lxcode: '1', rel_value: Infinity })).toBe('9');
    expect(conditionalPreloadValue(f, { rel_lxcode: { a: 1 }, rel_value: '4' })).toBe('9');
    expect(conditionalPreloadValue(f, { rel_lxcode: ' 1 ', rel_value: ' 4 ' })).toBe('4');
    expect(conditionalPreloadValue(f, { rel_lxcode: 1, rel_value: 4 })).toBe('4');
    expect(conditionalPreloadValue(f, { rel_lxcode: '1', rel_value: false })).toBe('false');
  });
  it('antibiotic/date object/bool -> rỗng/mặc định', () => {
    const k = antibioticFormFromKss({ kssLevel1TypeId: { a: 1 }, qxjb: true, DDDnum: Infinity, xj: ' x ' });
    expect(k.kssType1).toBe(''); expect(k.qxjb).toBe('0'); expect(k.DDDnum).toBe(''); expect(k.xj).toBe('x');
    expect(dateInputValue({ a: 1 })).toBe(''); expect(dateInputValue(true)).toBe('');
    expect(dateInputValue(' 1990-01-02T00:00:00 ')).toBe('1990-01-02');
  });
  it('init/kssId có guard scalar', () => {
    const s = read('src/components/BaseCrudClient.tsx');
    expect(s).toContain('dot-2052: giá trị nạp object/mảng/không hữu hạn');
    expect(s).toContain('preloadScalar(src.kssId)');
  });
});
