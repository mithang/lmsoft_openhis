import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { herpNumberFieldErrorKind } from '@/lib/herp-actions';
import { validateDetailForm, type DetailFormConfig } from '@/lib/herp-detail-form';

/**
 * dot-2098 partial-fix53: form chính HerpViews + form chi tiết
 * còn Number() trần — echo 0x10 thành px/zhyz giả, giá decimal
 * 1e29 qua finite xuống bind decimal tràn, nhiều chữ số mất
 * chính xác. Nay herpNumberFieldErrorKind (mẫu PDS dot-2095).
 */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-2098 herp number guard', () => {
  it('integer: hex/lẻ/vượt int32 chặn, nguyên/scientific thật qua', () => {
    expect(herpNumberFieldErrorKind(true, '0x10')).toBe('nonnegative');
    expect(herpNumberFieldErrorKind(true, '1.5')).toBe('integer');
    expect(herpNumberFieldErrorKind(true, '2147483648')).toBe('int32');
    expect(herpNumberFieldErrorKind(true, '-1')).toBe('nonnegative');
    expect(herpNumberFieldErrorKind(true, '1e2')).toBeNull();
    expect(herpNumberFieldErrorKind(true, '')).toBeNull();
  });

  it('decimal: hex/vượt trần/mất chính xác chặn, giá thật qua', () => {
    expect(herpNumberFieldErrorKind(false, '0x10')).toBe('nonnegative');
    expect(herpNumberFieldErrorKind(false, '1e29')).toBe('decimal-max');
    expect(herpNumberFieldErrorKind(false, '123456789.123456789')).toBe('precision');
    expect(herpNumberFieldErrorKind(false, '1500.50')).toBeNull();
    expect(herpNumberFieldErrorKind(undefined, '0.5')).toBeNull();
  });

  it('zhyz chi tiết: hex/vượt int32 chặn câu cũ, âm giữ contract cũ', () => {
    const cfg: DetailFormConfig = {
      title: 'Đơn vị', submitAction: 'x', entityKey: 'rel',
      parentParam: 'keyWord', parentRequiredMessage: 'thiếu cha',
      fields: [{ name: 'zhyz', label: 'Hệ số chuyển đổi', type: 'number', required: true }],
    };
    expect(validateDetailForm(cfg, { zhyz: '0x10' }, 'p1')).toBe('Hệ số chuyển đổi phải là số nguyên');
    expect(validateDetailForm(cfg, { zhyz: '2147483648' }, 'p1')).toBe('Hệ số chuyển đổi phải là số nguyên');
    expect(validateDetailForm(cfg, { zhyz: '1.5' }, 'p1')).toBe('Hệ số chuyển đổi phải là số nguyên');
    expect(validateDetailForm(cfg, { zhyz: '-2' }, 'p1')).toBeNull();
    expect(validateDetailForm(cfg, { zhyz: '10' }, 'p1')).toBeNull();
  });

  it('HerpViews submitForm dùng helper, không còn guard trần', () => {
    const views = read('src/components/HerpViews.tsx');
    expect(views).toContain('herpNumberFieldErrorKind(f.integer, v)');
    expect(views).not.toContain('!Number.isFinite(Number(v)) || Number(v) < 0');
    expect(views).not.toContain('!Number.isSafeInteger(Number(v))');
  });
});
