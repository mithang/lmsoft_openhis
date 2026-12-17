import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-231: trường số/tiền đúng type number/min/step theo entity gốc .NET. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-231 trường số/tiền', () => {
  it('config số/tiền đã sửa', () => {
    expect(read("src/components/BaseCrudClient.tsx")).toContain("step={f.type === 'number' ? (f.step ?? 'any') : undefined}");
    expect(read("src/app/thanh-toan/hang-muc-phi/page.tsx")).toContain("{ name: 'dj', label: 'Đơn giá', type: 'number', step: 'any'");
    expect(read("src/app/thanh-toan/tan-suat-y-lenh/page.tsx")).toContain("{ name: 'zxcs', label: 'Số lần thực hiện', type: 'number', step: '1'");
    expect(read("src/components/BaseDot160Tools.tsx")).toContain("type=\"number\"");
  });
});
