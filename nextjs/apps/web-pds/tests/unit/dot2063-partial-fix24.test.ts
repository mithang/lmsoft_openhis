import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { toSelectOptions } from '@/lib/yfbm-options';
import { scalarFormText } from '@/lib/identity-text';

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2063 (verify59): mã kho/option + ParityPanel when/deleteWhen/
// whenEmpty/rowKey/ô sửa còn String(object/mảng/bool) thành mã/trạng
// thái/nút ghi giả.
describe('dot-2063 partial fix24 PDS identity rác', () => {
  it('toSelectOptions: mã kho rác bỏ dòng, nhãn rác lùi mã', () => {
    expect(toSelectOptions([
      { yfbmCode: 'KHO-A', yfbmmc: 'Kho A' },
      { yfbmCode: ['KHO-B'], yfbmmc: 'Mảng' },
      { yfbmCode: { v: 'KHO-C' }, yfbmmc: 'Object' },
      { yfbmCode: true, yfbmmc: 'Bool' },
      { yfbmCode: Infinity, yfbmmc: 'Inf' },
      { yfbmCode: ' KHO-D ', yfbmmc: ['Kho D'] },
      { yfbmCode: 5, yfbmmc: null },
    ], 'yfbmCode', 'yfbmmc')).toEqual([
      { value: 'KHO-A', label: 'Kho A' },
      { value: 'KHO-D', label: 'KHO-D' },
      { value: '5', label: '5' },
    ]);
  });

  it('scalarFormText: chuỗi nguyên văn/bool/số hữu hạn giữ, rác thành rỗng', () => {
    expect(scalarFormText(' 001 ')).toBe(' 001 ');
    expect(scalarFormText(true)).toBe('true');
    expect(scalarFormText(0)).toBe('0');
    for (const bad of [{}, [], ['x'], Infinity, NaN, null, undefined]) {
      expect(scalarFormText(bad)).toBe('');
    }
  });

  it('ParityPanel: when/deleteWhen/rowKey qua identityText, whenEmpty chỉ rỗng thật, ô sửa scalarFormText', () => {
    const panel = read('src/components/ParityPanel.tsx');
    expect(panel).toContain('a.when.values.includes(identityText(row[a.when.field]))');
    expect(panel).toContain('config.deleteWhen.values.includes(identityText(row[config.deleteWhen.field]))');
    expect(panel).toContain('getRowKey={(row, i) => identityText(row[config.rowKey]) || String(i)}');
    expect(panel).toContain('getRowKey={(row, i) => identityText(row[config.detail!.rowKey]) || String(i)}');
    expect(panel).toContain('scalarFormText(source[f.name])');
    expect(panel).not.toContain("String(row[a.when.field] ?? '')");
    expect(panel).not.toContain('String(row[a.whenEmpty]).trim()');
    expect(panel).not.toContain('String(source[f.name])');
  });
});
