import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** dot-231: trường số/tiền đúng type number/min/step theo entity gốc .NET. */
const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');

describe('dot-231 trường số/tiền', () => {
  it('config số/tiền đã sửa', () => {
    expect(read("src/app/quan-tri/menu/MenuWriteClient.tsx")).toContain("<input data-testid=\"menu-px\" type=\"number\" min={0} step={1}");
  });
});
