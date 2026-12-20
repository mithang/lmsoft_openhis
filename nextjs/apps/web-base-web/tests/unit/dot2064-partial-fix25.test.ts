import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkSelectorParams } from '@/components/BaseCrudClient';
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

// dot-2064 (verify60, residual verify59): BaseCrudClient payload
// checkSelector còn String(v ?? '') — giá trị rác thành mã giả gửi
// BFF thay vì '' để nhánh chặn thiếu mã bắt.
describe('dot-2064 base-web checkSelectorParams', () => {
  it('chuỗi nguyên văn/số hữu hạn giữ, rác -> rỗng', () => {
    expect(checkSelectorParams({ jxCode: '33', literal: ' a b ', n: 5, zero: 0 })).toEqual({
      jxCode: '33',
      literal: ' a b ',
      n: '5',
      zero: '0',
    });
    expect(
      checkSelectorParams({
        a: ['K1'],
        b: {},
        c: true,
        d: Infinity,
        e: NaN,
        f: null,
        g: undefined,
      }),
    ).toEqual({ a: '', b: '', c: '', d: '', e: '', f: '', g: '' });
  });
  it('runAction dùng checkSelectorParams, hết String payload', () => {
    const src = read('src/components/BaseCrudClient.tsx');
    expect(src).toContain('const params = checkSelectorParams(payload);');
    expect(src).not.toContain("String(v ?? '')");
  });
});
