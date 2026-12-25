import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-231: trường số/tiền đúng type number/min/step theo entity gốc .NET. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-231 trường số/tiền', () => {
  it('config số/tiền đã sửa', () => {
    // dot-2544: o so text+inputMode (type=number nuot dau phay vi-VN),
    // step quyet numeric/decimal + guard decimal-precision.
    const client = read("src/components/BaseCrudClient.tsx");
    expect(client).toContain("inputMode={f.type === 'number' ? (f.step === '1' ? 'numeric' : 'decimal') : undefined}");
    expect(client).toContain('baseNumberFieldErrorKind(f.step, v)');
    expect(read("src/app/thanh-toan/hang-muc-phi/page.tsx")).toContain("{ name: 'dj', label: 'Đơn giá', type: 'number', step: 'any'");
    expect(read("src/app/thanh-toan/tan-suat-y-lenh/page.tsx")).toContain("{ name: 'zxcs', label: 'Số lần thực hiện', type: 'number', step: '1'");
    // dot-2544: o so BaseDot160Tools cung text+inputMode decimal.
    expect(read("src/components/BaseDot160Tools.tsx")).toContain('inputMode="decimal"');
  });
});
