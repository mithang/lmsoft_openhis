import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-231: trường số/tiền đúng type number/min/step theo entity gốc .NET. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-231 trường số/tiền', () => {
  it('config số/tiền đã sửa', () => {
    expect(read("src/components/ParityPanel.tsx")).toContain("step={f.type === 'number' ? (f.step ?? 'any') : undefined}");
    expect(read("src/app/duyet-gia/page.tsx")).toContain("{ name: 'pfj', label: 'Giá buôn mới (pfj)', type: 'number', step: 'any', required: true }");
    expect(read("src/components/StockActionPanel.tsx")).toContain("step={f.type === 'number' ? (f.step ?? 'any') : undefined}");
  });
});
