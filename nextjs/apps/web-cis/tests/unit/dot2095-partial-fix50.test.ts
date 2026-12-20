import { describe, expect, it } from 'vitest';
import { coerceWriteArgs, validateCisWriteArgs, type CisWriteAction } from '@/lib/cis-write';

// dot-2095: field number CIS là mã/thứ tự nguyên — 1.5/>2^53 chặn.
const cfg: CisWriteAction = {
  action: 'X', title: 'X', service: 'S', method: 'M', note: '',
  fields: [{ name: 'lyxh', label: 'Số thứ tự nguồn', type: 'number', required: true }],
};
describe('dot-2095 cis form number guard', () => {
  it('coerce: lẻ/mất chính xác/hex/scientific chặn, nguyên qua', () => {
    for (const bad of ['1.5', '9007199254740993', '0x10', '1e2', '-1']) {
      expect(coerceWriteArgs(cfg, { lyxh: bad })).toHaveProperty('error');
    }
    expect(coerceWriteArgs(cfg, { lyxh: '12' })).toEqual({ args: { lyxh: 12 } });
  });
  it('validate BFF: số lẻ/bool chặn, nguyên qua', () => {
    expect(validateCisWriteArgs(cfg, { lyxh: 1.5 })).not.toBeNull();
    expect(validateCisWriteArgs(cfg, { lyxh: true })).not.toBeNull();
    expect(validateCisWriteArgs(cfg, { lyxh: '1.5' })).not.toBeNull();
    expect(validateCisWriteArgs(cfg, { lyxh: 12 })).toBeNull();
  });
});
