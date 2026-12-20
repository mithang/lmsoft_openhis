import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { finiteCellText, identityRowKey, numericIdText } from '@/lib/identity-text';

/** dot-2065 (verify60 residual): PharmacyDeptSearch ypId/yjbmjb. */
describe('dot-2065 PDS PharmacyDeptSearch guard', () => {
  it('numericIdText: mã thật giữ, mảng/bool/object/Infinity/thập phân/âm thành rỗng', () => {
    expect(numericIdText(980)).toBe('980');
    expect(numericIdText('0980')).toBe('0980');
    expect(numericIdText(' 980 ')).toBe('980');
    expect(numericIdText(0)).toBe('0');
    for (const v of [['980'], true, { id: 980 }, Infinity, NaN, 'Infinity', 98.5, -1, null, '']) {
      expect(numericIdText(v)).toBe('');
    }
  });

  it('finiteCellText yjbmjb: cấp thật giữ, rác thành —', () => {
    expect(finiteCellText(1)).toBe('1');
    expect(finiteCellText('2')).toBe('2');
    for (const v of [[1], true, { x: 1 }, Infinity, NaN, 'Infinity', null, undefined, ' ']) {
      expect(finiteCellText(v)).toBe('—');
    }
  });

  it('identityRowKey: mã thật + index, rác thành row-index', () => {
    expect(identityRowKey('YF01', 0)).toBe('YF01-0');
    expect(identityRowKey(['YF01'], 3)).toBe('row-3');
    expect(identityRowKey(true, 1)).toBe('row-1');
  });

  it('component không còn String(ypId/yjbmjb/yfbmId) thô', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/PharmacyDeptSearch.tsx'), 'utf8');
    expect(src).not.toContain('String(m.ypId');
    expect(src).not.toContain('String(r.yjbmjb)');
    expect(src).not.toContain('String(r.yfbmId)');
    expect(src).toContain('numericIdText(m.ypId)');
    expect(src).toContain('finiteCellText(r.yjbmjb)');
  });
});
